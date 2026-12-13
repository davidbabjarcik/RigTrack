// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb } from './helpers'

// Migrácia 0217: pravidlá prideľovania IP pri sieti – upravuje ten, kto smie upravovať siete, čítať môže každý člen.
let t: Awaited<ReturnType<typeof createTestDb>>
let network: string

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['boss', 'viewer', 'stranger']) await t.signUp(name, `${name}@example.com`)
  const company = (await t.as('boss', `select public.create_company('A') as id`))[0].id
  await t.as('stranger', `select public.create_company('B') as id`)
  await t.rows(`insert into public.company_members (company_id, user_id, role) values ($1, $2, 'viewer')`, [company, t.users.viewer])
  network = (await t.as('boss', `insert into public.wifi_networks (company_id, ssid) values ($1, 'Ukážková sieť') returning id`, [company]))[0].id
})

describe('ip rules (0217)', () => {
  it('editors save rules, members read them, others neither', async () => {
    const rules = JSON.stringify([{ label: 'Svetlo', kind: 'light', match: '', from: 100, to: 199 }])
    await t.as('boss', `update public.wifi_networks set ip_rules = $1::jsonb where id = $2`, [rules, network])
    expect(await t.as('viewer', `select ip_rules from public.wifi_networks where id = $1`, [network])).toEqual([{ ip_rules: JSON.parse(rules) }])
    await expect(t.as('viewer', `update public.wifi_networks set ip_rules = '[]' where id = $1 returning id`, [network])).resolves.toEqual([])
    expect(await t.as('stranger', `select id from public.wifi_networks where id = $1`, [network])).toEqual([])
  })

  it('only a bounded array is accepted', async () => {
    await expect(t.as('boss', `update public.wifi_networks set ip_rules = '{"a":1}' where id = $1`, [network])).rejects.toThrow()
    await expect(t.as('boss', `update public.wifi_networks set ip_rules = (select jsonb_agg(i) from generate_series(1, 41) i) where id = $1`, [network])).rejects.toThrow()
  })
})
