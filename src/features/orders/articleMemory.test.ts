import { beforeEach, describe, expect, it, vi } from 'vitest'

// Odpovede podľa tabuľky; filtre dotazu sa nevyhodnocujú, vracia sa len to, čo by ním prešlo.
let tables: Record<string, object[]> = {}
const query = (table: string) => {
  const result = { data: tables[table] ?? [], error: null }
  const chain: object = new Proxy({}, { get: (_, key) => (key === 'then' ? (resolve: (value: object) => void) => resolve(result) : () => chain) })
  return chain
}
vi.mock('@/lib/supabase/client', () => ({ getSupabase: () => ({ from: query }) }))
const { fetchArticleMemory } = await import('./api')

const line = (code: string, mode: string, patch: object = {}) => ({ id: `${code}-${mode}`, order_id: 'o1', article_number: code, mode, category_id: null, unit_price: 20, ...patch })
const remembered = async (...lines: object[]) => {
  tables.order_lines = lines
  return [...(await fetchArticleMemory('c', 'Vzorový obchod', ['100', '200'], []))].map(([code, article]) => [code, article.mode, article.equipmentId])
}

describe('fetchArticleMemory', () => {
  beforeEach(() => {
    tables = { order_item_equipment: [{ order_item_id: '100-bulk', equipment_id: 'gear' }], equipment: [{ id: 'gear' }] }
  })

  it('repeats the last decision, newest first', async () => {
    expect(await remembered(line('100', 'bulk'), line('100', 'none'), line('200', 'none'))).toEqual([['100', 'bulk', 'gear'], ['200', 'none', null]])
  })

  it('learns nothing from sets, replacements, shipping and free replacements', async () => {
    expect(await remembered(line('100', 'covered'), line('100', 'bulk'), line('200', 'covered'), line('200', 'shipping'), line('200', 'none', { unit_price: 0 }))).toEqual([['100', 'bulk', 'gear']])
  })

  it('learns nothing from a purchase that was not added to equipment at all', async () => {
    tables.orders = [{ id: 'only-recorded' }]
    expect(await remembered(line('100', 'none', { order_id: 'only-recorded' }), line('100', 'bulk'), line('200', 'none', { order_id: 'only-recorded' }))).toEqual([['100', 'bulk', 'gear']])
  })
})
