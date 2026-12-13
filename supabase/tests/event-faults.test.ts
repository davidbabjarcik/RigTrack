// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb } from './helpers'

// Migrácia 0216: čo nešlo na akcii – nahlási ktokoľvek z firmy, skontroluje sklad (úprava techniky) alebo servis.
let t: Awaited<ReturnType<typeof createTestDb>>
let a: string
let b: string
let event: string
let otherEvent: string
let light: string

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['boss', 'skladnik', 'viewer', 'stranger']) await t.signUp(name, `${name}@example.com`)
  a = (await t.as('boss', `select public.create_company('A') as id`))[0].id
  b = (await t.as('stranger', `select public.create_company('B') as id`))[0].id
  for (const role of ['skladnik', 'viewer']) await t.rows(`insert into public.company_members (company_id, user_id, role) values ($1, $2, $3)`, [a, t.users[role], role])
  event = (await t.as('boss', `insert into public.events (company_id, name, starts_on, ends_on) values ($1, 'Ukážková akcia', '2026-12-01', '2026-12-01') returning id`, [a]))[0].id
  otherEvent = (await t.as('stranger', `insert into public.events (company_id, name, starts_on, ends_on) values ($1, 'Cudzia', '2026-12-01', '2026-12-01') returning id`, [b]))[0].id
  light = (await t.as('boss', `insert into public.equipment (company_id, name, quantity, track_units) values ($1, 'Ukážkový wash', 8, true) returning id`, [a]))[0].id
})

describe('event faults (0216)', () => {
  let fault: string

  it('any member marks what failed at the event, only for own company events', async () => {
    fault = (
      await t.as(
        'viewer',
        `insert into public.service_requests (company_id, equipment_id, event_id, unit_id, title, description) values ($1, $2, $3, 4, 'Nešlo na akcii: Ukážkový wash #4', 'blikalo') returning id`,
        [a, light, event],
      )
    )[0].id
    await expect(t.as('viewer', `insert into public.service_requests (company_id, event_id, title) values ($1, $2, 'x')`, [a, otherEvent])).rejects.toThrow()
    await expect(t.as('stranger', `insert into public.service_requests (company_id, event_id, title) values ($1, $2, 'x')`, [a, event])).rejects.toThrow()
  })

  it('the warehouse sees it and checks it; the reporter cannot close it', async () => {
    expect(await t.as('skladnik', `select id, status from public.service_requests where event_id = $1`, [event])).toEqual([{ id: fault, status: 'open' }])
    expect(await t.as('stranger', `select id from public.service_requests`)).toEqual([])
    await expect(t.as('viewer', `select public.resolve_event_fault($1, true, '')`, [fault])).rejects.toThrow(/oprávnenie/)
    await expect(t.as('stranger', `select public.resolve_event_fault($1, true, '')`, [fault])).rejects.toThrow(/oprávnenie/)
    await t.as('skladnik', `select public.resolve_event_fault($1, false, ' uvoľnený DMX konektor ')`, [fault])
    const [row] = await t.as('viewer', `select status, response, resolved_at from public.service_requests where id = $1`, [fault])
    expect(row.status).toBe('in_progress')
    expect(row.response).toBe('Na sklade potvrdená porucha – do servisu (skladnik@example.com): uvoľnený DMX konektor')
    await expect(t.as('skladnik', `select public.resolve_event_fault($1, true, '')`, [fault])).rejects.toThrow(/skontrolovaná/)
  })

  it('a check marked as working closes the record; ordinary requests are not touched', async () => {
    const ok = (await t.as('viewer', `insert into public.service_requests (company_id, equipment_id, event_id, title) values ($1, $2, $3, 'Nešlo na akcii: Ukážkový wash') returning id`, [a, light, event]))[0].id
    await t.as('boss', `select public.resolve_event_fault($1, true)`, [ok])
    const [row] = await t.as('boss', `select status, response, resolved_at is not null as resolved from public.service_requests where id = $1`, [ok])
    expect(row).toEqual({ status: 'done', response: 'Skontrolované na sklade – funguje (boss@example.com).', resolved: true })
    const plain = (await t.as('viewer', `insert into public.service_requests (company_id, equipment_id, title) values ($1, $2, 'Obyčajná žiadosť') returning id`, [a, light]))[0].id
    await expect(t.as('boss', `select public.resolve_event_fault($1, true)`, [plain])).rejects.toThrow(/oprávnenie/)
  })
})
