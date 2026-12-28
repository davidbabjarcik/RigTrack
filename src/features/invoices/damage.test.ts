import { describe, expect, it } from 'vitest'
import type { Partner } from '@/features/partners/api'
import { DAMAGE_NOTE, damageClient, damageDraft } from './damage'
import { invoiceTotals } from './model'

const partner = { id: 'p', name: 'Klub Sever', legalName: 'Sever, o. z.', ico: '12345678', dic: '2020000000', icDph: '', address: 'Hlavná 1, Prešov' } as Partner

describe('invoice for unreturned items', () => {
  it('fills the client from contacts by name and keeps what the loan already knows', () => {
    expect(damageClient(' klub sever ', [partner])).toMatchObject({ name: 'Sever, o. z.', ico: '12345678', dic: '2020000000', address: 'Hlavná 1, Prešov' })
    expect(damageClient('Klub Sever', [partner], { address: 'Iná 2', ico: '' })).toMatchObject({ address: 'Iná 2', ico: '12345678' })
    expect(damageClient('Janko', [partner])).toMatchObject({ name: 'Janko', ico: '', address: '' })
    expect(damageClient('', [partner]).name).toBe('')
  })

  it('has no VAT and says it is compensation for damage', () => {
    const draft = damageDraft({
      client: damageClient('Janko', []),
      items: [
        { name: 'SM58 (#2)', quantity: 1, price: 99 },
        { name: 'XLR 5 m', quantity: 4, price: 0 },
      ],
      reference: 'Výpožička 1. 3. 2028 – 5. 3. 2028.',
      today: '2028-03-06',
    })
    expect(draft).toMatchObject({ kind: 'final', offerId: null, eventId: null, issuedOn: '2028-03-06', dueOn: '2028-03-20' })
    expect(draft.lines.map((line) => [line.label, line.quantity, line.vatRate])).toEqual([
      ['Nevrátené: SM58 (#2)', 1, 0],
      ['Nevrátené: XLR 5 m', 4, 0],
    ])
    expect(invoiceTotals(draft.lines)).toMatchObject({ net: 99, vat: 0, total: 99 })
    expect(draft.note).toBe(`${DAMAGE_NOTE} Výpožička 1. 3. 2028 – 5. 3. 2028.`)
  })
})
