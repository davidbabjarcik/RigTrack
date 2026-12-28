// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb } from './helpers'

// Migrácia 0231: nákup alebo jeho položka, ktorá nebola pre nás, označená aj dodatočne.

let t: Awaited<ReturnType<typeof createTestDb>>
let company: string
let foreign: string
let partner: string

const createOrder = async (user: string, companyId: string, items: object[]) =>
  (await t.as(user, 'select public.create_order($1, $2::jsonb, $3::jsonb) as id', [companyId, JSON.stringify({ supplier: 'Ukážkový obchod', ordered_at: '2026-10-01' }), JSON.stringify(items)]))[0].id as string
const item = async (order: string, name: string) => (await t.rows('select id from public.order_items where order_id = $1 and name = $2', [order, name]))[0].id as string
const setForUs = async (user: string, order: string, itemId: string | null, forUs: boolean, { whom = '', partnerId = null as string | null, stock = true } = {}) =>
  (await t.as(user, 'select public.set_purchase_for_us($1, $2, $3, $4, $5, $6) as changed', [order, itemId, forUs, whom, partnerId, stock]))[0].changed as number
/** Technika v evidencii: názov → počet kusov (bez koša). */
const stock = async () => Object.fromEntries((await t.as('admin', 'select name, sum(quantity)::int as n from public.equipment where company_id = $1 group by name', [company])).map((row) => [row.name, row.n]))
const overview = async (order: string) => (await t.as('admin', 'select total, for_us, for_whom, for_partner_id, edited_by_name, others from public.orders_overview where id = $1', [order]))[0]

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['admin', 'skladnik', 'technik', 'outsider']) await t.signUp(name, `${name}@example.com`)
  company = (await t.as('admin', `select public.create_company('A') as id`))[0].id
  foreign = (await t.as('outsider', `select public.create_company('B') as id`))[0].id
  for (const role of ['skladnik', 'technik']) await t.rows('insert into public.company_members (company_id, user_id, role) values ($1, $2, $3)', [company, t.users[role], role])
  partner = (await t.as('admin', `insert into public.partners (company_id, name) values ($1, 'Ukážková agentúra') returning id`, [company]))[0].id
})

describe('one item that was not for us', () => {
  let order: string
  beforeAll(async () => {
    order = await createOrder('admin', company, [
      { name: 'Mikrofón', quantity: 2, unit_price: 50, mode: 'separate' },
      { name: 'Kábel', quantity: 6, unit_price: 10, mode: 'bulk' },
      { name: 'Doprava', quantity: 1, unit_price: 5, mode: 'shipping' },
    ])
  })

  it('moves separate pieces to the bin and the cost to the other person', async () => {
    expect(await setForUs('admin', order, await item(order, 'Mikrofón'), false, { whom: ' Jano ', partnerId: partner })).toBe(2)
    expect(await stock()).toEqual({ Kábel: 6 })
    expect((await t.rows(`select deleted_by_name from public.equipment where name = 'Mikrofón' and deleted_at is not null`))).toHaveLength(2)
    expect(await overview(order)).toMatchObject({ total: '165.00', for_us: true, others: [{ whom: 'Jano', partner_id: partner, amount: 100 }] })
    const [line] = await t.as('admin', `select for_us, for_whom, edited_at is not null as edited, edited_by_name from public.order_items where order_id = $1 and name = 'Mikrofón'`, [order])
    expect(line).toMatchObject({ for_us: false, for_whom: 'Jano', edited: true })
    expect(line.edited_by_name).not.toBe('')
    expect(await t.as('admin', `select 1 from public.equipment_purchases where order_id = $1 and item_name = 'Mikrofón'`, [order])).toEqual([])
  })

  it('writes the change of the item to the history', async () => {
    const entries = await t.rows(`select label, actor_name, changed from public.audit_log where entity = 'order_items' and company_id = $1`, [company])
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({ label: 'Mikrofón', changed: ['edited_at', 'edited_by_name', 'for_partner_id', 'for_us', 'for_whom'] })
    expect(entries[0].actor_name).not.toBe('')
  })

  it('puts everything back when it was a mistake', async () => {
    expect(await setForUs('admin', order, await item(order, 'Mikrofón'), true)).toBe(2)
    expect(await stock()).toEqual({ Mikrofón: 2, Kábel: 6 })
    expect(await overview(order)).toMatchObject({ others: [] })
    // Druhé kliknutie už nič nezmení.
    expect(await setForUs('admin', order, await item(order, 'Mikrofón'), true)).toBe(0)
    expect(await stock()).toEqual({ Mikrofón: 2, Kábel: 6 })
  })

  it('takes only the pieces of this purchase from a counted item', async () => {
    const [cable] = await t.rows(`select id from public.equipment where name = 'Kábel'`)
    const second = await createOrder('admin', company, [{ name: 'Kábel', quantity: 4, unit_price: 9, mode: 'existing', equipment_id: cable.id }])
    expect(await stock()).toMatchObject({ Kábel: 10 })
    expect(await setForUs('admin', order, await item(order, 'Kábel'), false)).toBe(1)
    expect(await stock()).toMatchObject({ Kábel: 4 })
    // Zvyšné 4 kusy patria druhému nákupu; keď ani ten nebol pre nás, položka ide celá do koša.
    expect(await setForUs('admin', second, null, false, { whom: 'Klub' })).toBe(1)
    expect((await stock()).Kábel).toBeUndefined()
    expect(await setForUs('admin', second, null, true)).toBe(1)
    expect(await setForUs('admin', order, await item(order, 'Kábel'), true)).toBe(1)
    expect(await stock()).toMatchObject({ Kábel: 10 })
  })

  it('can leave the equipment alone', async () => {
    expect(await setForUs('admin', order, await item(order, 'Mikrofón'), false, { whom: 'Jano', stock: false })).toBe(0)
    expect(await stock()).toMatchObject({ Mikrofón: 2 })
    expect(await setForUs('admin', order, await item(order, 'Mikrofón'), true)).toBe(0)
    expect(await stock()).toMatchObject({ Mikrofón: 2 })
  })
})

describe('pieces with their own numbers', () => {
  it('adds the next numbers when more are bought and takes exactly those away', async () => {
    const [bar] = await t.as('admin', `insert into public.equipment (company_id, name, quantity, track_units, unit_ids) values ($1, 'LED lišta', 3, true, '{1,2,7}') returning id`, [company])
    const order = await createOrder('admin', company, [{ name: 'LED lišta', quantity: 2, unit_price: 100, mode: 'existing', equipment_id: bar.id }])
    const units = async () => (await t.rows('select quantity, unit_ids from public.equipment where id = $1', [bar.id]))[0]
    expect(await units()).toEqual({ quantity: 5, unit_ids: [1, 2, 7, 8, 9] })
    await t.rows(`update public.equipment set unit_ids = '{1,2,7,8,9,10}' where id = $1`, [bar.id])
    await setForUs('admin', order, null, false)
    expect(await units()).toEqual({ quantity: 4, unit_ids: [1, 2, 7, 10] })
    await setForUs('admin', order, null, true)
    expect(await units()).toEqual({ quantity: 6, unit_ids: [1, 2, 7, 8, 9, 10] })
  })

  it('gives new numbers when the old ones are taken', async () => {
    const [bar] = await t.as('admin', `insert into public.equipment (company_id, name, quantity, track_units, unit_ids) values ($1, 'Blinder', 1, true, '{1}') returning id`, [company])
    const order = await createOrder('admin', company, [{ name: 'Blinder', quantity: 1, unit_price: 100, mode: 'existing', equipment_id: bar.id }])
    await setForUs('admin', order, null, false)
    await t.rows(`update public.equipment set unit_ids = '{1,2}' where id = $1`, [bar.id])
    await setForUs('admin', order, null, true)
    expect((await t.rows('select quantity, unit_ids from public.equipment where id = $1', [bar.id]))[0]).toEqual({ quantity: 3, unit_ids: [1, 2, 3] })
  })
})

describe('the whole purchase', () => {
  it('leaves items alone that were already marked one by one', async () => {
    const order = await createOrder('admin', company, [
      { name: 'Stolík', quantity: 1, unit_price: 20, mode: 'separate' },
      { name: 'Lampa', quantity: 1, unit_price: 30, mode: 'separate' },
    ])
    await setForUs('admin', order, await item(order, 'Stolík'), false, { whom: 'Jano' })
    expect(await setForUs('admin', order, null, false, { whom: 'Klub', partnerId: partner })).toBe(1)
    expect(await overview(order)).toMatchObject({ for_us: false, for_whom: 'Klub', for_partner_id: partner })
    await expect(setForUs('admin', order, await item(order, 'Stolík'), true)).rejects.toThrow(/Celý nákup/)
    expect(await setForUs('admin', order, null, true)).toBe(1)
    const after = await stock()
    expect([after.Stolík, after.Lampa]).toEqual([undefined, 1])
    expect(await overview(order)).toMatchObject({ for_us: true, for_whom: '', for_partner_id: null })
  })

  it('does not touch gear that was only linked to the purchase', async () => {
    const [mixer] = await t.as('admin', `insert into public.equipment (company_id, name) values ($1, 'Pult') returning id`, [company])
    const order = await createOrder('admin', company, [{ name: 'Pult', quantity: 1, unit_price: 900, mode: 'link', equipment_id: mixer.id, unit_numbers: [] }])
    expect(await setForUs('admin', order, null, false)).toBe(0)
    expect(await stock()).toMatchObject({ Pult: 1 })
  })

  it('writes who changed the purchase later, but not right after it was entered', async () => {
    const order = await createOrder('skladnik', company, [{ name: 'Kniha', quantity: 1, unit_price: 5, mode: 'none' }])
    await t.as('skladnik', 'update public.orders set has_invoice = false where id = $1', [order])
    expect((await overview(order)).edited_by_name).toBe('')
    await t.rows(`update public.orders set created_at = now() - interval '2 days' where id = $1`, [order])
    await t.as('admin', 'update public.orders set has_invoice = false where id = $1', [order])
    expect((await overview(order)).edited_by_name).toBe('')
    await t.as('admin', 'update public.orders set has_invoice = true where id = $1', [order])
    const [{ name }] = await t.rows('select coalesce(nullif(trim(full_name), \'\'), email) as name from public.profiles where id = $1', [t.users.admin])
    expect((await overview(order)).edited_by_name).toBe(name)
  })

  it('keeps the purchase when the contact is deleted, without calling it an edit', async () => {
    const [temporary] = await t.as('admin', `insert into public.partners (company_id, name) values ($1, 'Dočasná firma') returning id`, [company])
    const order = await createOrder('admin', company, [{ name: 'Koberec', quantity: 1, unit_price: 5, mode: 'none' }])
    await setForUs('admin', order, null, false, { whom: 'Dočasná firma', partnerId: temporary.id })
    await t.rows(`update public.orders set created_at = now() - interval '2 days' where id = $1`, [order])
    await t.as('admin', 'delete from public.partners where id = $1', [temporary.id])
    expect(await overview(order)).toMatchObject({ for_whom: 'Dočasná firma', for_partner_id: null, edited_by_name: '' })
  })
})

describe('who may do it', () => {
  it('refuses technicians, strangers and people who are not signed in', async () => {
    const order = await createOrder('admin', company, [{ name: 'Tajný nákup', quantity: 1, unit_price: 5, mode: 'separate' }])
    for (const user of ['technik', 'outsider']) await expect(setForUs(user, order, null, false)).rejects.toThrow(/oprávnenie/)
    await expect(setForUs(null as unknown as string, order, null, false)).rejects.toThrow(/permission denied/)
    await expect(t.as('admin', 'update public.order_items set for_us = false where order_id = $1', [order])).rejects.toThrow(/permission denied/)
    await expect(t.as('admin', 'update public.order_item_equipment set taken_out = 0')).rejects.toThrow(/permission denied/)
    expect(await stock()).toMatchObject({ 'Tajný nákup': 1 })
  })

  it('needs the right to delete gear only when gear should leave', async () => {
    const order = await createOrder('admin', company, [{ name: 'Regál', quantity: 1, unit_price: 5, mode: 'separate' }])
    await t.rows(`insert into public.member_permissions (company_id, user_id, permission, allowed) values ($1, $2, 'equipment.delete', false)`, [company, t.users.skladnik])
    await expect(setForUs('skladnik', order, null, false)).rejects.toThrow(/techniky nemáte oprávnenie/)
    expect(await setForUs('skladnik', order, null, false, { whom: 'Jano', stock: false })).toBe(0)
    expect(await stock()).toMatchObject({ Regál: 1 })
  })

  it('refuses a contact and an item of somebody else', async () => {
    const [stranger] = await t.as('outsider', `insert into public.partners (company_id, name) values ($1, 'Cudzí kontakt') returning id`, [foreign])
    const order = await createOrder('admin', company, [{ name: 'Rebrík', quantity: 1, unit_price: 5, mode: 'none' }])
    await expect(setForUs('admin', order, null, false, { partnerId: stranger.id })).rejects.toThrow(/orders_for_partner_fkey/)
    const other = await createOrder('admin', company, [{ name: 'Vedro', quantity: 1, unit_price: 5, mode: 'none' }])
    await expect(setForUs('admin', order, await item(other, 'Vedro'), false)).rejects.toThrow(/neexistuje/)
  })
})
