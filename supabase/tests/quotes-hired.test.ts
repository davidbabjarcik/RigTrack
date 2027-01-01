// @vitest-environment node
import { beforeAll, expect, it } from 'vitest'
import { createTestDb } from './helpers'

let t: Awaited<ReturnType<typeof createTestDb>>
let a: string

beforeAll(async () => {
  t = await createTestDb()
  await t.signUp('boss', 'boss@example.com')
  a = (await t.as('boss', `select public.create_company('A') as id`))[0].id
})

it('the supplier of hired gear is saved with the quote but never reaches the client link', async () => {
  const id = (await t.as('boss', `insert into public.quotes (company_id, title, sections, hired) values ($1, 'Podujatie', '[{"title": "Zvuk", "lines": [{"id": "r1", "label": "Subwoofer"}]}]', '{"r1": {"partnerId": null, "supplier": "Tajný dodávateľ", "cost": 987.65}}') returning id`, [a]))[0].id
  expect((await t.as('boss', `select hired->'r1'->>'supplier' as s from public.quotes where id = $1`, [id]))[0].s).toBe('Tajný dodávateľ')
  const token = (await t.as('boss', 'select public.share_offer($1) as token', [id]))[0].token
  const shared = JSON.stringify((await t.rows('select public.get_shared_offer($1) as offer', [token]))[0])
  expect(shared).toContain('Subwoofer')
  expect(shared).not.toContain('Tajný')
  expect(shared).not.toContain('987.65')
})

it('hired must be an object', async () => {
  await expect(t.as('boss', `insert into public.quotes (company_id, hired) values ($1, '[]')`, [a])).rejects.toThrow()
})
