import { describe, expect, it } from 'vitest'
import { groupGear, keptOnly, type KeptItem } from './myEquipment'

describe('my equipment', () => {
  it('groups copies under their original', () => {
    const items = [
      { id: 'a', companyId: 'c1', name: 'X32', quantity: 1, sharedFrom: null },
      { id: 'b', companyId: 'c2', name: 'X32', quantity: 1, sharedFrom: 'a' },
      { id: 'c', companyId: 'c3', name: 'Basa', quantity: 2, sharedFrom: 'hidden' },
    ]
    expect(groupGear(items).map((gear) => [gear.original.id, gear.copies.map((copy) => copy.id)])).toEqual([
      ['c', []],
      ['a', ['b']],
    ])
  })

  it('shows what companies no longer have, except what a company has restored', () => {
    const kept = (id: string, item: KeptItem['item'], sourceId: string): KeptItem => ({ id, item, sourceId, companyName: 'Firma', name: id, quantity: 1, keptAt: '2026-12-28T10:00:00Z' })
    const rows = [kept('pult', 'equipment', 'e1'), kept('basa', 'equipment', 'e2'), kept('rack', 'case', 'c1')]
    expect(keptOnly(rows, 'equipment', ['e2', 'c1']).map((row) => row.id)).toEqual(['pult'])
    expect(keptOnly(rows, 'case', []).map((row) => row.id)).toEqual(['rack'])
  })
})
