// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb } from './helpers'

let t: Awaited<ReturnType<typeof createTestDb>>
let a: string
let b: string
let foreign: string
let mine: string
let copy: string

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['boss', 'jano', 'stranger', 'eva']) await t.signUp(name, `${name}@example.com`)
  a = (await t.as('boss', `select public.create_company('A') as id`))[0].id
  b = (await t.as('boss', `select public.create_company('B') as id`))[0].id
  foreign = (await t.as('stranger', `select public.create_company('Cudzia') as id`))[0].id
  await t.rows(`insert into public.company_members (company_id, user_id, role) values ($1, $3, 'technik'), ($2, $3, 'technik')`, [a, b, t.users.jano])
  const card = (await t.as('boss', `select id from public.staff where company_id = $1 and member_id = $2`, [a, t.users.jano]))[0]?.id
    ?? (await t.as('boss', `insert into public.staff (company_id, member_id, name) values ($1, $2, 'Jano') returning id`, [a, t.users.jano]))[0].id
  mine = (await t.as('boss', `insert into public.equipment (company_id, name, note, owner_staff_id) values ($1, 'Janov pult', 'kúpený 2024', $2) returning id`, [a, card]))[0].id
  copy = (await t.as('jano', 'select public.share_own_equipment($1, $2) as id', [mine, b]))[0].id
})

describe('cudzia technika', () => {
  it('cudzia firma si k nej nevloží odkaz ani keď pozná identifikátor', async () => {
    await expect(t.as('stranger', `insert into public.equipment (company_id, name, shared_from) values ($1, 'x', $2)`, [foreign, mine])).rejects.toThrow(/nepatrí/)
    expect(await t.rows('select count(*)::int as n from public.equipment where company_id = $1', [foreign])).toEqual([{ n: 0 }])
  })

  it('správca tej istej firmy, ktorý nie je majiteľ, tiež nie', async () => {
    await expect(t.as('boss', `insert into public.equipment (company_id, name, shared_from) values ($1, 'x', $2)`, [b, mine])).rejects.toThrow(/nepatrí/)
  })
})

describe('karta zamestnanca', () => {
  it('správca ju s kontom založí len členovi svojej firmy', async () => {
    await t.as('eva', `insert into public.personal_profiles (user_id, phone) values (auth.uid(), '+421 900 000 000')`)
    await expect(t.as('stranger', `insert into public.staff (company_id, member_id, name) values ($1, $2, 'Eva')`, [foreign, t.users.eva])).rejects.toThrow(/row-level security/)
    await t.as('stranger', `insert into public.staff (company_id, name) values ($1, 'Externista')`, [foreign])
  })
})

describe('po odchode z firmy', () => {
  beforeAll(async () => {
    await t.rows('delete from public.company_members where company_id = $1 and user_id = $2', [a, t.users.jano])
  })

  it('svoju kartu už nevidí ani nemení', async () => {
    expect(await t.as('jano', 'select id from public.staff where company_id = $1', [a])).toEqual([])
    expect(await t.as('jano', `update public.staff set position = 'šéf' where company_id = $1 returning id`, [a])).toEqual([])
  })

  it('profil a zmeny techniky sa medzi firmami neprenášajú', async () => {
    await t.as('jano', `insert into public.personal_profiles (user_id, phone) values (auth.uid(), '+421 911 111 111') on conflict (user_id) do update set phone = excluded.phone`)
    expect(await t.rows('select phone from public.staff where company_id = $1 and member_id = $2', [a, t.users.jano])).toEqual([{ phone: '' }])
    await t.as('boss', `update public.equipment set note = 'interná poznámka firmy A' where id = $1`, [mine])
    expect(await t.rows('select note from public.equipment where id = $1', [copy])).toEqual([{ note: 'kúpený 2024' }])
    await expect(t.as('jano', 'select public.sync_own_equipment($1)', [mine])).rejects.toThrow(/nepatrí/)
    await expect(t.as('jano', 'select public.share_own_equipment($1, $2)', [mine, b])).rejects.toThrow(/nepatrí/)
  })
})

describe('neprihlásený', () => {
  it('nemá oprávnenie na tabuľky', async () => {
    for (const table of ['equipment_requests', 'event_contracts', 'maintenance_records', 'maintenance_rules']) {
      await expect(t.as(null, `select * from public.${table}`)).rejects.toThrow(/permission denied/)
    }
  })
})
