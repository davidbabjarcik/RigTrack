import { describe, expect, it } from 'vitest'
import type { Equipment } from '@/features/equipment/model'
import { creditedPieces, reviewItems, type ReviewPurchase } from './review'

const purchase = (patch: Partial<ReviewPurchase> = {}): ReviewPurchase => ({ equipmentId: 'a', orderId: 'o1', orderItemId: 'i1', supplier: 'Obchod', orderedAt: '2025-01-01', quantity: 4, articleNumber: '111', name: 'Kábel', linked: false, ...patch })
const credit = (articleNumber: string, quantity: number, goodsReturned: boolean | null = true) => ({ orderId: 'o1', goodsReturned, items: [{ name: 'Kábel', articleNumber, quantity, amount: 1 }] })
const gear = (id: string, name: string, status = 'available') => ({ id, name, status }) as Equipment

describe('upratanie techniky z nákupov', () => {
  it('ráta vrátené kusy toho istého tovaru z toho istého nákupu', () => {
    expect(creditedPieces(purchase(), [credit('111', 1), credit('222', 2)])).toBe(1)
    expect(creditedPieces(purchase({ orderId: 'o2' }), [credit('111', 1)])).toBe(0)
    expect(creditedPieces(purchase(), [credit('111', 9)])).toBe(4)
    // Tovar podľa dokladu ostal vo firme, napríklad pri zľave za poškodenie.
    expect(creditedPieces(purchase(), [credit('111', 1, false)])).toBe(0)
    expect(creditedPieces(purchase({ articleNumber: '' }), [credit('', 2)])).toBe(2)
  })
  it('ukáže len techniku z nákupov, ktorú firma nevyradila', () => {
    const items = reviewItems([gear('b', 'B 10'), gear('a', 'B 2'), gear('c', 'A', 'retired'), gear('d', 'Bez nákupu')], [purchase(), purchase({ equipmentId: 'b' }), purchase({ equipmentId: 'c' }), purchase({ orderedAt: '2026-01-01' })], [])
    expect(items.map((item) => [item.equipment.name, item.purchases.length])).toEqual([['B 2', 2], ['B 10', 1]])
    expect(items[0].purchases[0].orderedAt).toBe('2026-01-01')
  })
})
