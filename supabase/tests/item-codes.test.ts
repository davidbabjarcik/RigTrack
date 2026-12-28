// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb } from './helpers'

// Migrácia 0232: čiarové kódy a RFID čipy techniky a cases.

let t: Awaited<ReturnType<typeof createTestDb>>
let companyA: string
let companyB: string
let gear: string
let box: string
let foreignGear: string

const add = (user: string, company: string, code: string, target: { equipment?: string; unit?: number; box?: string }) =>
  t.as(user, 'insert into public.item_codes (company_id, code, equipment_id, unit_number, case_id) values ($1, $2, $3, $4, $5) returning id', [company, code, target.equipment ?? null, target.unit ?? null, target.box ?? null])
const count = async (user: string) => (await t.as(user, 'select count(*)::int as n from public.item_codes'))[0].n as number

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['admin', 'skladnik', 'viewer', 'outsider']) await t.signUp(name, `${name}@example.com`)
  companyA = (await t.as('admin', `select public.create_company('A') as id`))[0].id
  companyB = (await t.as('outsider', `select public.create_company('B') as id`))[0].id
  for (const role of ['skladnik', 'viewer']) await t.rows('insert into public.company_members (company_id, user_id, role) values ($1, $2, $3)', [companyA, t.users[role], role])
  const equipment = async (company: string) => (await t.rows(`insert into public.equipment (company_id, name, quantity) values ($1, 'Kábel', 5) returning id`, [company]))[0].id as string
  gear = await equipment(companyA)
  foreignGear = await equipment(companyB)
  box = (await t.rows(`insert into public.cases (company_id, name) values ($1, 'Case') returning id`, [companyA]))[0].id
})

describe('item codes', () => {
  it('belong to a whole item, one piece or a case', async () => {
    await add('skladnik', companyA, 'CODE-1', { equipment: gear })
    await add('skladnik', companyA, 'E2801160', { equipment: gear, unit: 3 })
    await add('skladnik', companyA, 'CASE-1', { box })
    expect(await count('viewer')).toBe(3)
  })

  it('are unique in a company, but another company may use the same code', async () => {
    await expect(add('admin', companyA, 'CODE-1', { box })).rejects.toThrow(/item_codes_code_key/)
    await add('outsider', companyB, 'CODE-1', { equipment: foreignGear })
    expect(await count('outsider')).toBe(1)
  })

  it('need exactly one target and a clean code', async () => {
    await expect(add('admin', companyA, 'CODE-2', {})).rejects.toThrow(/item_codes_one_target/)
    await expect(add('admin', companyA, 'CODE-2', { equipment: gear, box })).rejects.toThrow(/item_codes_one_target/)
    await expect(add('admin', companyA, 'CODE-2', { box, unit: 1 })).rejects.toThrow(/item_codes_unit_of_equipment/)
    await expect(add('admin', companyA, 'code-2', { box })).rejects.toThrow(/check/)
  })

  it('cannot point to another company', async () => {
    await expect(add('admin', companyA, 'CODE-3', { equipment: foreignGear })).rejects.toThrow(/foreign key/)
  })

  it('cannot be written or removed without permission', async () => {
    await expect(add('viewer', companyA, 'CODE-4', { equipment: gear })).rejects.toThrow(/row-level security/)
    await expect(add('outsider', companyA, 'CODE-4', { equipment: gear })).rejects.toThrow(/row-level security/)
    await t.as('viewer', 'delete from public.item_codes')
    expect(await count('admin')).toBe(3)
    await expect(t.as('admin', `update public.item_codes set code = 'X-1'`)).rejects.toThrow(/permission denied/)
  })

  it('disappear with the item', async () => {
    await t.rows('delete from public.cases where id = $1', [box])
    expect(await count('admin')).toBe(2)
  })
})
