import { describe, expect, it } from 'vitest'
import { EMPTY_ITEM, exactTotal, orderSchema, orderTotal, restockItems, stockEffects, supplierProductUrl } from './model'

const order = (items: object[]) => ({
  source: 'shop',
  supplier: 'Thomann',
  seller: '',
  orderNumber: '',
  orderedAt: '2026-10-12',
  currency: 'EUR',
  note: '',
  items,
})
const item = (patch: object) => ({ ...EMPTY_ITEM, name: 'Hák', ...patch })

describe('supplierProductUrl', () => {
  it('links Thomann articles by their number, whatever the spelling of the supplier', () => {
    expect(supplierProductUrl('Thomann', '358334')).toBe('https://www.thomann.de/intl/search_dir.html?sw=358334')
    expect(supplierProductUrl('thomann gmbh', ' 358334 ')).toBe('https://www.thomann.de/intl/search_dir.html?sw=358334')
  })

  it('returns nothing without a code or for other suppliers', () => {
    expect(supplierProductUrl('Thomann', '')).toBeNull()
    expect(supplierProductUrl('Music Store', '358334')).toBeNull()
  })
})

describe('orderTotal', () => {
  it('sums quantity × unit price without float drift', () => {
    expect(orderTotal([{ quantity: 3, unitPrice: 0.1 }, { quantity: 1, unitPrice: 0.2 }])).toBe(0.5)
    expect(orderTotal([{ quantity: 16, unitPrice: 5 }, { quantity: 4, unitPrice: 89.5 }])).toBe(438)
  })

  it('ignores rows that are still being typed', () => {
    expect(orderTotal([{ quantity: NaN, unitPrice: 5 }, { quantity: 2, unitPrice: 5 }])).toBe(10)
  })
})

describe('exactTotal', () => {
  it('trusts the document while the lines differ only by rounding', () => {
    const lines = [{ quantity: 3, unitPrice: 33.33 }]
    expect(exactTotal(lines, 100)).toBe(100)
    expect(exactTotal([...lines, { quantity: 1, unitPrice: 5 }], 100)).toBeNull()
    expect(exactTotal(lines, undefined)).toBeNull()
  })
})

describe('stockEffects', () => {
  const gear = [{ id: 'mic1', name: 'Mikrofón', quantity: 1 }, { id: 'mic2', name: 'Mikrofón', quantity: 1 }, { id: 'cable', name: 'Kábel', quantity: 10 }]
  const line = (mode: 'separate' | 'bulk' | 'existing' | 'link', equipment: [string, number][], forUs = true) => ({ mode, forUs, equipment: equipment.map(([equipmentId, quantity]) => ({ equipmentId, quantity, unitNumbers: [] })) })

  it('says what goes to the bin and what only loses pieces', () => {
    expect(stockEffects([line('separate', [['mic1', 1], ['mic2', 1]]), line('bulk', [['cable', 4]]), line('existing', [['cable', 2]])], gear)).toEqual([
      { name: 'Mikrofón', taken: 2, left: 0 },
      { name: 'Kábel', taken: 6, left: 4 },
    ])
  })

  it('leaves out linked gear, lines already marked and gear that is gone', () => {
    expect(stockEffects([line('link', [['cable', 4]]), line('bulk', [['cable', 4]], false), line('separate', [['gone', 1]])], gear)).toEqual([])
    // Kusov už je menej, než koľko sa kúpilo: odíde všetko, čo ostalo.
    expect(stockEffects([line('bulk', [['cable', 12]])], gear)).toEqual([{ name: 'Kábel', taken: 10, left: 0 }])
  })
})

describe('orderSchema', () => {
  it('accepts a valid order', () => {
    expect(orderSchema.safeParse(order([item({ quantity: 16, unitPrice: 5, mode: 'bulk' })])).success).toBe(true)
  })

  it('requires at least one item, a supplier and a date', () => {
    expect(orderSchema.safeParse(order([])).success).toBe(false)
    expect(orderSchema.safeParse({ ...order([item({})]), supplier: ' ' }).success).toBe(false)
    expect(orderSchema.safeParse({ ...order([item({})]), source: 'marketplace', supplier: 'Bazoš.sk', seller: 'Jozef' }).success).toBe(true)
    expect(orderSchema.safeParse({ ...order([item({})]), source: 'auction' }).success).toBe(false)
    expect(orderSchema.safeParse({ ...order([item({})]), orderedAt: '' }).success).toBe(false)
  })

  it('requires a target when topping up existing equipment', () => {
    expect(orderSchema.safeParse(order([item({ mode: 'existing' })])).success).toBe(false)
    expect(orderSchema.safeParse(order([item({ mode: 'existing', equipmentId: 'abc' })])).success).toBe(true)
  })

  it('limits how many separate pieces one line can create', () => {
    expect(orderSchema.safeParse(order([item({ mode: 'separate', quantity: 201 })])).success).toBe(false)
    expect(orderSchema.safeParse(order([item({ mode: 'bulk', quantity: 201 })])).success).toBe(true)
  })

  it('rejects zero quantity and negative prices', () => {
    expect(orderSchema.safeParse(order([item({ quantity: 0 })])).success).toBe(false)
    expect(orderSchema.safeParse(order([item({ unitPrice: -1 })])).success).toBe(false)
  })
})

describe('restockItems', () => {
  it('riadky k existujúcej technike s počtom nad hranicu', () => {
    const items = restockItems(
      [{ id: 'a', name: 'Ukážková páska', kind: 'consumable', quantity: 1, minQuantity: 4, categoryId: 'c' }],
      [{ id: 'c', name: 'Spotrebný' }],
      ['a', 'neznáme'],
    )
    expect(items).toEqual([expect.objectContaining({ name: 'Ukážková páska', quantity: 4, mode: 'existing', equipmentId: 'a', category: 'Spotrebný', kind: 'consumable' })])
    expect(restockItems([], [], ['x'])).toHaveLength(1)
  })

  it('Thomann číslo pri technike je kód tovaru', () => {
    const [item] = restockItems([{ id: 'a', name: 'Ukážkový kábel', kind: 'cable', quantity: 0, minQuantity: 2, categoryId: null, attributes: { thomannCode: '123456' } }], [], ['a'])
    expect(item.articleNumber).toBe('123456')
  })
})
