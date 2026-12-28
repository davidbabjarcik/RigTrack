// @vitest-environment node
import { beforeAll, expect, it } from 'vitest'
import { createTestDb } from './helpers'

let t: Awaited<ReturnType<typeof createTestDb>>
let a: string
let gear: string

const add = (user: string, company: string, id: string) => t.as(user, 'insert into public.equipment_reviews (company_id, equipment_id) values ($1, $2)', [company, id])

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['admin', 'viewer', 'outsider']) await t.signUp(name, `${name}@example.com`)
  a = (await t.as('admin', `select public.create_company('A') as id`))[0].id
  await t.as('outsider', `select public.create_company('B')`)
  await t.rows(`insert into public.company_members (company_id, user_id, role) values ($1, $2, 'viewer')`, [a, t.users.viewer])
  gear = (await t.rows(`insert into public.equipment (company_id, name, quantity) values ($1, 'Kábel', 5) returning id`, [a]))[0].id as string
})

it('only people who may edit equipment confirm it, others in the company see it', async () => {
  await expect(add('viewer', a, gear)).rejects.toThrow(/row-level security/)
  await expect(add('outsider', a, gear)).rejects.toThrow(/row-level security/)
  await add('admin', a, gear)
  expect(await t.as('viewer', 'select reviewed_by from public.equipment_reviews')).toEqual([{ reviewed_by: t.users.admin }])
  expect(await t.as('outsider', 'select 1 from public.equipment_reviews')).toEqual([])
  await t.as('viewer', 'delete from public.equipment_reviews')
  expect(await t.as('admin', 'select 1 from public.equipment_reviews')).toHaveLength(1)
  await t.as('admin', 'delete from public.equipment_reviews')
  expect(await t.as('admin', 'select 1 from public.equipment_reviews')).toHaveLength(0)
})

it('nobody signs a confirmation for someone else', async () => {
  await expect(t.as('admin', 'insert into public.equipment_reviews (company_id, equipment_id, reviewed_by) values ($1, $2, $3)', [a, gear, t.users.viewer])).rejects.toThrow(/permission denied/)
})
