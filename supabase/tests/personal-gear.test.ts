// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createTestDb } from './helpers'

// Vlastnú techniku človeka vie firma zmazať len zo seba; človeku ostane v Mojej technike.
let t: Awaited<ReturnType<typeof createTestDb>>
let a: string
let b: string
let card: string

const kept = (user = 'jano') => t.as(user, 'select id, item, source_id, company_name, name, quantity from public.personal_gear order by name')
const own = async (company: string, name: string, quantity = 1) =>
  (await t.as('jano', `select public.create_own_equipment($1, $2, 'audio', $3, 'Behringer', 'X32') as id`, [company, name, quantity]))[0].id
const ownCase = async (company: string, name: string) => (await t.as('jano', 'select public.create_own_case($1, $2) as id', [company, name]))[0].id
const place = async (id: string, company: string, user = 'jano') => (await t.as(user, 'select public.place_own_gear($1, $2) as id', [id, company]))[0].id
const inCompany = (id: string) => t.rows('select company_id, name, deleted_at, owner_staff_id, shared_from, quantity, manufacturer, model from public.equipment where id = $1', [id])
const join = (company: string, user: string, role: string) =>
  t.rows('insert into public.company_members (company_id, user_id, role) values ($1, $2, $3) on conflict do nothing', [company, t.users[user], role])

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['boss', 'jano', 'eva', 'outsider']) await t.signUp(name, `${name}@example.com`)
  a = (await t.as('boss', `select public.create_company('Prvá') as id`))[0].id
  b = (await t.as('boss', `select public.create_company('Druhá') as id`))[0].id
  await join(a, 'eva', 'ceo')
})

beforeEach(async () => {
  // Príprava beží pod účtom, ktorý existuje (predošlý test mohol svoj účet zmazať).
  await t.as('boss', 'select 1')
  await t.rows('delete from public.equipment')
  await t.rows('delete from public.cases')
  await t.rows('delete from public.personal_gear')
  await join(a, 'jano', 'technik')
  await join(b, 'jano', 'technik')
  await t.as('jano', 'select public.my_staff_card($1)', [a])
  card = (await t.rows('select id from public.staff where company_id = $1 and member_id = $2', [a, t.users.jano]))[0].id
})

describe('own gear survives the company', () => {
  it('stays with its owner when the CEO deletes it, and only the owner sees it', async () => {
    const id = await own(a, 'Janov pult', 2)
    await t.as('eva', 'select public.trash_equipment($1)', [id])
    expect(await t.as('jano', 'select id from public.equipment where id = $1', [id])).toEqual([])
    expect(await kept()).toEqual([expect.objectContaining({ item: 'equipment', source_id: id, company_name: 'Prvá', name: 'Janov pult', quantity: 2 })])
    for (const user of ['eva', 'boss', 'outsider']) expect(await kept(user)).toEqual([])
    // Vyprázdnenie koša vo firme na tom nič nezmení.
    await t.as('boss', `select * from public.purge_bin($1, 'all')`, [a])
    expect(await inCompany(id)).toEqual([])
    expect(await kept()).toHaveLength(1)
  })

  it('keeps an own case the same way', async () => {
    const id = await ownCase(a, 'Janov rack')
    await t.rows(`update public.cases set kind = 'rack', rack_units = 12, wheels = 'bottom', weight_kg = 34.5 where id = $1`, [id])
    await t.as('eva', 'select public.trash_case($1)', [id])
    const [row] = await kept()
    expect(row).toMatchObject({ item: 'case', source_id: id, name: 'Janov rack' })
    const back = await place(row.id, b)
    expect(await t.rows('select company_id, kind, rack_units, wheels, weight_kg::float as weight from public.cases where id = $1', [back])).toEqual([
      { company_id: b, kind: 'rack', rack_units: 12, wheels: 'bottom', weight: 34.5 },
    ])
    expect(await kept()).toEqual([])
  })

  it('needs no copy while the same item is in another company of the owner', async () => {
    const original = await own(a, 'Janov pult')
    const copy = (await t.as('jano', 'select public.share_own_equipment($1, $2) as id', [original, b]))[0].id
    await t.as('eva', 'select public.trash_equipment($1)', [original])
    expect(await kept()).toEqual([])
    // Keď ju zmaže aj druhá firma, ostane vlastníkovi.
    await t.as('boss', 'select public.trash_equipment($1)', [copy])
    expect(await kept()).toEqual([expect.objectContaining({ source_id: copy, company_name: 'Druhá' })])
  })

  it.each([
    ['a direct delete', async (id: string) => void (await t.as('boss', 'delete from public.equipment where id = $1', [id]))],
    ['a change of owner', async (id: string) => void (await t.as('boss', 'update public.equipment set owner_staff_id = null where id = $1', [id]))],
    ['deleting the staff card', async () => void (await t.as('boss', 'delete from public.staff where id = $1', [card]))],
    ['removing the person from the company', async () => void (await t.as('boss', 'delete from public.company_members where company_id = $1 and user_id = $2', [a, t.users.jano]))],
  ])('survives %s', async (_how, remove) => {
    const id = await own(a, 'Janov pult')
    await remove(id)
    expect(await kept()).toEqual([expect.objectContaining({ source_id: id, name: 'Janov pult' })])
  })

  it('survives deleting the whole company', async () => {
    const c = (await t.as('eva', `select public.create_company('Tretia') as id`))[0].id
    await join(c, 'jano', 'technik')
    const id = await own(c, 'Janov pult')
    await ownCase(c, 'Janov rack')
    await t.as('eva', `select public.delete_company($1, 'Tretia')`, [c])
    expect(await inCompany(id)).toEqual([])
    expect((await kept()).map((row) => [row.item, row.company_name, row.name])).toEqual([
      ['equipment', 'Tretia', 'Janov pult'],
      ['case', 'Tretia', 'Janov rack'],
    ])
  })

  it('is not kept when nothing was lost', async () => {
    // Spojenie rozdelenej techniky, úprava, firemná technika a vlastník, ktorý vec dal firme sám.
    const parts = [await own(a, 'Kábel XLR', 8), await own(a, 'Kábel XLR', 2)]
    await t.as('boss', 'select public.merge_equipment($1, $2)', parts)
    await t.as('boss', `update public.equipment set name = 'Kábel XLR 5 m' where id = $1`, [parts[1]])
    const [firm] = await t.as('boss', `insert into public.equipment (company_id, name, quantity) values ($1, 'Firemný pult', 1) returning id`, [a])
    await t.as('eva', 'select public.trash_equipment($1)', [firm.id])
    expect(await kept()).toEqual([])
    await t.rows(`update public.company_members set role = 'skladnik' where company_id = $1 and user_id = $2`, [a, t.users.jano])
    await t.as('jano', 'update public.equipment set owner_staff_id = null where id = $1', [parts[1]])
    expect(await kept()).toEqual([])
    await t.rows(`update public.company_members set role = 'technik' where company_id = $1 and user_id = $2`, [a, t.users.jano])
  })

  it('leaves the demo company and a deleted account alone', async () => {
    const demo = (await t.as('jano', 'select public.create_demo_company() as id'))[0].id
    const id = await own(demo, 'Skúšobný pult')
    await t.as('jano', 'select public.trash_equipment($1)', [id])
    await t.as('jano', 'select public.delete_demo_company()')
    expect(await kept()).toEqual([])

    await t.signUp('leaver', 'leaver@example.com')
    await join(a, 'leaver', 'technik')
    await t.as('leaver', `select public.create_own_equipment($1, 'Mikrofón', 'audio', 1)`, [a])
    await t.as('leaver', `select public.delete_my_account('leaver@example.com')`)
    expect(await t.rows('select id from public.personal_gear where user_id = $1', [t.users.leaver])).toEqual([])
  })
})

describe('placing own gear back', () => {
  it('returns the same record from the bin of the same company', async () => {
    const id = await own(a, 'Janov pult')
    await t.as('eva', 'select public.trash_equipment($1)', [id])
    expect(await place((await kept())[0].id, a)).toBe(id)
    expect(await inCompany(id)).toEqual([expect.objectContaining({ company_id: a, deleted_at: null, owner_staff_id: card })])
    expect(await kept()).toEqual([])
  })

  it('creates it in another company and stays one item if the first one restores it', async () => {
    const id = await own(a, 'Janov pult', 3)
    await t.as('eva', 'select public.trash_equipment($1)', [id])
    const placed = await place((await kept())[0].id, b)
    expect(await inCompany(placed)).toEqual([expect.objectContaining({ company_id: b, name: 'Janov pult', quantity: 3, manufacturer: 'Behringer', model: 'X32', shared_from: null })])
    await t.as('boss', `select public.restore_bin_item($1, 'equipment', $2)`, [a, id])
    expect(await inCompany(id)).toEqual([expect.objectContaining({ deleted_at: null, shared_from: placed })])
  })

  it('works only with my own gear and only into my company', async () => {
    const id = await own(a, 'Janov pult')
    await t.as('eva', 'select public.trash_equipment($1)', [id])
    const [row] = await kept()
    await expect(place(row.id, a, 'eva')).rejects.toThrow(/už v Mojej technike nie je/)
    const foreign = (await t.as('outsider', `select public.create_company('Cudzia') as id`))[0].id
    await expect(place(row.id, foreign)).rejects.toThrow(/Nie ste členom/)
    await expect(t.as(null, 'select public.place_own_gear($1, $2)', [row.id, a])).rejects.toThrow(/permission denied/)
    expect(await kept()).toHaveLength(1)
  })

  it('lets only the owner remove it for good and nobody write into it', async () => {
    const id = await own(a, 'Janov pult')
    await t.as('eva', 'select public.trash_equipment($1)', [id])
    const [row] = await kept()
    expect(await t.as('eva', 'delete from public.personal_gear where id = $1 returning id', [row.id])).toEqual([])
    await expect(t.as('jano', `update public.personal_gear set name = 'Iné' where id = $1`, [row.id])).rejects.toThrow(/permission denied/)
    await expect(t.as('jano', `insert into public.personal_gear (user_id, item, source_id, name) values ($1, 'equipment', $2, 'Podvrh')`, [t.users.jano, id])).rejects.toThrow(/permission denied/)
    await expect(t.as(null, 'select id from public.personal_gear')).rejects.toThrow(/permission denied/)
    await expect(t.as('jano', `select public.keep_own_gear('equipment', '{}'::jsonb, $1)`, [t.users.jano])).rejects.toThrow(/permission denied/)
    const [{ data }] = await t.as('jano', 'select public.export_my_data() as data')
    expect((data as unknown as { own_gear: { name: string }[] }).own_gear.map((gear) => gear.name)).toEqual(['Janov pult'])
    expect(await t.as('jano', 'delete from public.personal_gear where id = $1 returning id', [row.id])).toHaveLength(1)
    // Odstránenú vec už vyprázdnenie koša neoživí.
    await t.as('boss', `select * from public.purge_bin($1, 'all')`, [a])
    expect(await kept()).toEqual([])
  })
})
