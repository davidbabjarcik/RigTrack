// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb } from './helpers'

let t: Awaited<ReturnType<typeof createTestDb>>
let real: string

const demoOf = async (user: string) => (await t.as(user, 'select public.my_demo_company() as id'))[0].id as string | null
const count = async (user: string, table: string) => Number((await t.as(user, `select count(*)::int as n from public.${table}`))[0].n)

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['anna', 'boris']) {
    await t.signUp(name, `${name}@example.com`)
  }
  real = (await t.as('anna', `select public.create_company('Skutočná') as id`))[0].id
  await t.as('anna', `insert into public.equipment (company_id, name) values ($1, 'Môj pult')`, [real])
})

describe('demo company', () => {
  let demo: string

  it('is created once per user, filled with sample data, with the user as admin', async () => {
    demo = (await t.as('anna', 'select public.create_demo_company() as id'))[0].id
    expect(await t.as('anna', 'select public.create_demo_company() as id')).toEqual([{ id: demo }])
    expect(await demoOf('anna')).toBe(demo)
    expect(await t.as('anna', 'select role from public.company_members where company_id = $1', [demo])).toEqual([{ role: 'admin' }])
    const sample = await t.as('anna', 'select count(*)::int as n from public.equipment where company_id = $1', [demo])
    expect(sample[0].n).toBeGreaterThan(10)
    // Dva eventy z pôvodného dema, DJ hranie (11.7) a druhá zastávka turné (12.8).
    expect(await t.as('anna', 'select count(*)::int as n from public.events where company_id = $1', [demo])).toEqual([{ n: 4 }])
  })

  it('shows the 12.18–13.15 features (0218)', async () => {
    const one = async (sql: string) => (await t.as('anna', sql, [demo]))[0]
    expect(await one(`select count(*)::int as n from public.firmware_models where company_id = $1`)).toEqual({ n: 1 })
    expect(await one(`select count(*)::int as n from public.equipment_firmware where company_id = $1`)).toEqual({ n: 1 })
    expect(await one(`select setup -> 'aes50a' ->> 'type' as box from public.event_console_setups where company_id = $1`)).toEqual({ box: 'sd16' })
    expect(await one(`select jsonb_array_length(plan -> 'zones') as zones from public.event_power_plans where company_id = $1`)).toEqual({ zones: 2 })
    expect(await one(`select count(distinct counter)::int as n from public.equipment_hour_readings where company_id = $1`)).toEqual({ n: 2 })
    expect(await one(`select count(*)::int as n from public.equipment_addresses where company_id = $1 and mac <> ''`)).toEqual({ n: 4 })
    expect(await one(`select jsonb_array_length(ip_rules) as n from public.wifi_networks where company_id = $1 and ssid = 'DEMO-FOH'`)).toEqual({ n: 5 })
    expect(await one(`select count(*)::int as n from public.cases where company_id = $1 and cardinality(load_rules) > 0`)).toEqual({ n: 2 })
    expect(await one(`select count(*)::int as n from public.event_loading_prefs where company_id = $1`)).toEqual({ n: 1 })
    expect(await one(`select status from public.service_requests where company_id = $1 and event_id is not null`)).toEqual({ status: 'open' })
  })

  it('belongs to its user only', async () => {
    expect(await demoOf('boris')).toBeNull()
    expect(await t.as('boris', 'select 1 from public.equipment')).toEqual([])
    const borisDemo = (await t.as('boris', 'select public.create_demo_company() as id'))[0].id
    expect(borisDemo).not.toBe(demo)
    await t.as('boris', 'select public.delete_demo_company()')
    expect(await demoOf('anna')).toBe(demo)
  })

  it('resets to the sample data and leaves real companies alone', async () => {
    await t.as('anna', `insert into public.equipment (company_id, name) values ($1, 'Skúšobná vec')`, [demo])
    const fresh = (await t.as('anna', 'select public.reset_demo_company() as id'))[0].id
    expect(fresh).not.toBe(demo)
    expect(await t.as('anna', `select 1 from public.equipment where name = 'Skúšobná vec'`)).toEqual([])
    expect(await t.as('anna', `select name from public.equipment where company_id = $1`, [real])).toEqual([{ name: 'Môj pult' }])

    await t.as('anna', 'select public.delete_demo_company()')
    expect(await demoOf('anna')).toBeNull()
    expect(await count('anna', 'companies')).toBe(1)
  })

  it('cannot be seeded or created by others directly', async () => {
    await expect(t.as('anna', 'select public.seed_demo_company($1)', [real])).rejects.toThrow(/permission denied/)
    await expect(t.as(null, 'select public.create_demo_company()')).rejects.toThrow(/permission denied/)
  })
})

describe('richer demo', () => {
  it('has staff, devices, wifi, technicians and payouts', async () => {
    await t.signUp('cyril', 'cyril@example.com')
    const demo = (await t.as('cyril', 'select public.create_demo_company() as id'))[0].id
    const count = async (table: string) => Number((await t.as('cyril', `select count(*)::int as n from public.${table} where company_id = $1`, [demo]))[0].n)
    expect(await count('staff')).toBeGreaterThanOrEqual(5)
    expect(await count('member_devices')).toBe(2)
    expect(await count('wifi_networks')).toBe(2)
    expect(await count('service_technicians')).toBe(2)
    expect(await count('member_payments')).toBe(2)
    expect(await t.as('cyril', 'select onboarded from public.staff where company_id = $1 and member_id = $2', [demo, t.users.cyril])).toEqual([{ onboarded: true }])
    // reset založí všetko znova
    const again = (await t.as('cyril', 'select public.reset_demo_company() as id'))[0].id
    expect(Number((await t.as('cyril', 'select count(*)::int as n from public.wifi_networks where company_id = $1', [again]))[0].n)).toBe(2)
  })
})

describe('demo company 4.0', () => {
  it('shows the new features: a numbered case set, a rack in U, split lights and tasks', async () => {
    await t.signUp('cyril', 'cyril@example.com')
    const demo = (await t.as('cyril', 'select public.create_demo_company() as id'))[0].id
    expect(await t.as('cyril', `select count(*)::int as n from public.cases where company_id = $1 and name = 'Svetlá case'`, [demo])).toEqual([{ n: 5 }])
    expect(await t.as('cyril', `select rack_units from public.cases where company_id = $1 and kind = 'rack'`, [demo])).toEqual([{ rack_units: 12 }])
    expect(await t.as('cyril', `select sum(quantity)::int as q from public.equipment where company_id = $1 and name = 'Beam 230'`, [demo])).toEqual([{ q: 10 }])
    expect(await t.as('cyril', `select count(*)::int as n from public.tasks where company_id = $1 and category = 'Doplniť'`, [demo])).toEqual([{ n: 1 }])
  })
})

describe('demo company 4.6', () => {
  it('shows DMX of pieces, patch lists, templates and a civic association', async () => {
    await t.signUp('dora', 'dora@example.com')
    const demo = (await t.as('dora', 'select public.create_demo_company() as id'))[0].id
    expect(await t.as('dora', `select count(*)::int as n from public.patch_templates where company_id = $1`, [demo])).toEqual([{ n: 2 }])
    expect(await t.as('dora', `select count(*)::int as n from public.event_dmx_patch where company_id = $1`, [demo])).toEqual([{ n: 8 }])
    expect((await t.as('dora', `select count(*)::int as n from public.event_patch where company_id = $1`, [demo]))[0].n).toBeGreaterThan(5)
    expect(await t.as('dora', `select legal_form from public.partners where company_id = $1 and legal_form = 'oz'`, [demo])).toEqual([{ legal_form: 'oz' }])
    const beam = await t.as('dora', `select unit_info -> '3' ->> 'dmxAddress' as a from public.equipment where company_id = $1 and name = 'Beam 230' and 3 = any (unit_ids)`, [demo])
    expect(beam).toEqual([{ a: '33' }])
  })

  it('includes the warehouse plan, aluminium stacks and duties (7.13)', async () => {
    const [{ id }] = await t.as('anna', 'select public.create_demo_company() as id')
    const spots = await t.as('anna', 'select kind, count(*)::int as n from public.warehouse_spots where company_id = $1 group by kind order by kind', [id])
    expect(spots.map((row: { kind: string }) => row.kind)).toEqual(['column', 'door', 'pallet', 'rack', 'room', 'window', 'zone'])
    const [{ stacks }] = await t.as('anna', `select jsonb_array_length(truss_layout -> 'stacks') as stacks from public.warehouses where company_id = $1`, [id])
    expect(stacks).toBe(6)
    // Hliník leží na bežnom mieste spolu s cases (7.16).
    const [{ kind }] = await t.as('anna', `select s.kind from public.warehouses w join public.warehouse_spots s on s.id = (w.truss_layout ->> 'spotId')::uuid where w.company_id = $1`, [id])
    expect(kind).toBe('zone')
    const placed = await t.as('anna', 'select count(*)::int as n from public.cases where company_id = $1 and spot_id is not null', [id])
    expect(placed[0].n).toBeGreaterThan(0)
    const duties = await t.as('anna', `select phase from public.company_duty_types where company_id = $1 order by sort`, [id])
    expect(duties.map((row: { phase: string }) => row.phase)).toEqual(['before', 'event', 'after', 'after', 'after'])
  })
})

describe('demo company 11.7', () => {
  it('shows licences, a template, DJ, a rating, invoices, a case layout, an itemised check and cable makers', async () => {
    await t.signUp('ema', 'ema@example.com')
    const demo = (await t.as('ema', 'select public.create_demo_company() as id'))[0].id
    const count = async (sql: string) => (await t.as('ema', sql, [demo]))[0].n
    expect(await count(`select count(*)::int as n from public.software_licenses where company_id = $1`)).toBe(2)
    expect(await count(`select count(*)::int as n from public.staff_certificates where company_id = $1`)).toBe(1)
    expect(await count(`select count(*)::int as n from public.event_templates where company_id = $1 and name = 'Ukážková svadba'`)).toBe(1)
    expect(await count(`select count(*)::int as n from public.events where company_id = $1 and kind = 'dj'`)).toBeGreaterThan(0)
    expect(await count(`select count(*)::int as n from public.event_ratings where company_id = $1 and stars = 5`)).toBe(1)
    const invoices = await t.as('ema', `select kind, number, paid_on is not null as paid from public.invoices where company_id = $1 order by kind`, [demo])
    expect(invoices.map((row: { kind: string; paid: boolean }) => [row.kind, row.paid])).toEqual([['advance', true], ['final', false]])
    expect(invoices.every((row: { number: string }) => /^\d{8}$/.test(row.number))).toBe(true)
    expect(await count(`select count(*)::int as n from public.cases where company_id = $1 and jsonb_array_length(layout -> 'sections') = 1`)).toBe(1)
    expect(await count(`select count(*)::int as n from public.case_checks where company_id = $1 and jsonb_array_length(items) = 2`)).toBe(1)
    expect(await count(`select count(*)::int as n from public.equipment where company_id = $1 and attributes ? 'makers'`)).toBeGreaterThan(0)
    // Druhé spustenie nič nezdvojí.
    await t.rows('select public.seed_demo_v11($1)', [demo])
    expect(await count(`select count(*)::int as n from public.software_licenses where company_id = $1`)).toBe(2)
  })
})

describe('demo company 12.8', () => {
  it('shows event documents: I/O list, stage plot, signal flow, RF plan, site plan, schedule, a rack, a tour and a rental request', async () => {
    await t.signUp('filip', 'filip@example.com')
    const demo = (await t.as('filip', 'select public.create_demo_company() as id'))[0].id
    const n = async (sql: string) => Number((await t.as('filip', sql, [demo]))[0].n)
    expect(await n(`select count(*)::int as n from public.event_outputs where company_id = $1`)).toBe(5)
    expect(await n(`select count(*)::int as n from public.event_patch where company_id = $1 and color <> ''`)).toBeGreaterThan(0)
    expect(await n(`select count(*)::int as n from public.stage_plots where company_id = $1 and jsonb_array_length(items) = 11`)).toBe(1)
    expect(await n(`select count(*)::int as n from public.event_synoptics where company_id = $1 and jsonb_array_length(links) = 5`)).toBe(1)
    expect(await n(`select count(*)::int as n from public.event_rf_plans where company_id = $1 and jsonb_array_length(channels) = 4`)).toBe(1)
    expect(await n(`select count(*)::int as n from public.event_site_plans where company_id = $1 and jsonb_array_length(routes) = 2`)).toBe(1)
    expect(await n(`select count(*)::int as n from public.event_schedule_items where company_id = $1`)).toBe(8)
    expect(await n(`select count(*)::int as n from public.rack_designs where company_id = $1 and event_id is not null`)).toBe(1)
    expect(await n(`select count(*)::int as n from public.events where company_id = $1 and tour_id is not null`)).toBe(2)
    expect(await n(`select count(*)::int as n from public.rental_quotes where company_id = $1`)).toBe(2)
    expect(await n(`select count(distinct doc_type)::int as n from public.doc_versions where company_id = $1`)).toBe(6)
    // Druhé spustenie nič nezdvojí.
    await t.rows('select public.seed_demo_v12($1)', [demo])
    expect(await n(`select count(*)::int as n from public.event_outputs where company_id = $1`)).toBe(5)
    expect(await n(`select count(*)::int as n from public.tours where company_id = $1`)).toBe(1)
  })
})
