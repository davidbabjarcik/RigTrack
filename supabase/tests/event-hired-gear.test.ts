// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb } from './helpers'

let t: Awaited<ReturnType<typeof createTestDb>>
let company: string
let event: string
let other: string

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['admin', 'crew', 'viewer', 'stranger']) await t.signUp(name, `${name}@example.com`)
  company = (await t.as('admin', `select public.create_company('A') as id`))[0].id
  other = (await t.as('stranger', `select public.create_company('B') as id`))[0].id
  await t.rows(`insert into public.company_members (company_id, user_id, role) values ($1, $2, 'viewer'), ($1, $3, 'viewer')`, [company, t.users.crew, t.users.viewer])
  event = (await t.as('admin', `insert into public.events (company_id, name, starts_on, ends_on) values ($1, 'Ples', '2026-11-01', '2026-11-01') returning id`, [company]))[0].id
  await t.as('admin', `insert into public.event_crew (company_id, event_id, member_id) values ($1, $2, $3)`, [company, event, t.users.crew])
  await t.as('admin', `insert into public.event_hired_gear (company_id, event_id, supplier, name, quantity) values ($1, $2, 'Dodávateľ', 'LED PAR', 4)`, [company, event])
})

describe('hired gear on an event (0228)', () => {
  it('lets only editors add and remove, members read, others see nothing', async () => {
    const insert = `insert into public.event_hired_gear (company_id, event_id, supplier, name, quantity) values ($1, $2, 'X', 'Y', 1)`
    await expect(t.as('viewer', insert, [company, event])).rejects.toThrow(/row-level security/)
    await expect(t.as('crew', insert, [company, event])).rejects.toThrow(/row-level security/)
    await expect(t.as('stranger', insert, [company, event])).rejects.toThrow(/row-level security/)
    // Cudzí event sa nedá podstrčiť pod vlastnú firmu.
    await expect(t.as('stranger', insert, [other, event])).rejects.toThrow(/foreign key/)
    await expect(t.as(null, 'select * from public.event_hired_gear')).rejects.toThrow(/permission denied/)
    expect(await t.as('viewer', 'select name, quantity from public.event_hired_gear')).toEqual([{ name: 'LED PAR', quantity: 4 }])
    expect(await t.as('stranger', 'select name from public.event_hired_gear')).toEqual([])
    expect(await t.as('viewer', 'delete from public.event_hired_gear returning id')).toEqual([])
    expect(await t.as('stranger', 'delete from public.event_hired_gear returning id')).toEqual([])
  })

  it('lets the crew tick loading and return, stamped by the server, and nothing else', async () => {
    const [out] = await t.as('crew', `update public.event_hired_gear set out_at = '2000-01-01' returning out_by_name, out_at > '2020-01-01' as now`)
    expect(out).toEqual({ out_by_name: 'crew@example.com', now: true })
    // Ďalšie odškrtnutie neprepíše, kto a kedy to bol.
    const [again] = await t.as('admin', `update public.event_hired_gear set out_at = now() returning out_by_name`)
    expect(again.out_by_name).toBe('crew@example.com')
    const [cleared] = await t.as('crew', 'update public.event_hired_gear set out_at = null returning out_at, out_by_name')
    expect(cleared).toEqual({ out_at: null, out_by_name: '' })
    const [back] = await t.as('crew', 'update public.event_hired_gear set returned_at = now() returning returned_by_name')
    expect(back.returned_by_name).toBe('crew@example.com')
    expect(await t.as('viewer', 'update public.event_hired_gear set back_at = now() returning id')).toEqual([])
    expect(await t.as('stranger', 'update public.event_hired_gear set back_at = now() returning id')).toEqual([])
    await expect(t.as('crew', 'update public.event_hired_gear set quantity = 1')).rejects.toThrow(/permission denied/)
    await expect(t.as('admin', `update public.event_hired_gear set supplier = 'Z'`)).rejects.toThrow(/permission denied/)
  })

  it('is removed with its event', async () => {
    await t.as('admin', 'delete from public.events where id = $1', [event])
    expect(await t.rows('select id from public.event_hired_gear')).toEqual([])
  })
})
