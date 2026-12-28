import { describe, expect, it } from 'vitest'
import type { RememberedArticle } from '../model'
import type { ParsedDocument, ParsedItem } from './thomann'
import { invoiceToFormValues, toCreditValues } from './toFormValues'

const goods = (articleNumber: string, name: string, quantity: number, unitPrice: number): ParsedItem => ({ kind: 'goods', articleNumber, name, description: name, quantity, unitPrice, listPrice: unitPrice, amount: quantity * unitPrice })

const invoice: ParsedDocument = {
  type: 'invoice',
  supplier: 'Thomann',
  number: '90000001',
  date: '2026-08-08',
  currency: 'EUR',
  items: [
    goods('100', 'Svetlo', 1, 300),
    goods('200', 'Kábel', 12, 4.66),
    goods('300', 'Hák', 16, 5),
    goods('400', 'Viazačky', 3, 6.23),
    goods('500', 'LED Par', 4, 90),
    goods('600', 'Gafa', 5, 12),
    { ...goods('', 'Doprava', 1, 15), kind: 'shipping' },
  ],
  discount: 20.5,
  total: 850,
  difference: 0,
  later: [{ name: 'Clona', quantity: 2 }],
  relatedInvoice: '',
  goodsReturned: null,
}

const remembered = new Map<string, RememberedArticle>([
  ['300', { mode: 'existing', equipmentId: 'equipment-hooks', category: 'Rigging' }],
  ['400', { mode: 'none', equipmentId: null, category: 'Spotrebný' }],
  ['500', { mode: 'separate', equipmentId: null, category: 'Svetlá' }],
  // technika z minulého nákupu už neexistuje
  ['600', { mode: 'bulk', equipmentId: null, category: '' }],
])

describe('invoiceToFormValues', () => {
  const values = invoiceToFormValues(invoice, remembered, '2026-10-12')

  it('copies the header', () => {
    expect(values).toMatchObject({ supplier: 'Thomann', orderNumber: '90000001', orderedAt: '2026-08-08', currency: 'EUR' })
  })

  it('defaults new goods by quantity and repeats the last decision for known goods', () => {
    expect(values.items.map((item) => [item.name, item.mode, item.equipmentId, item.category])).toEqual([
      ['Svetlo', 'separate', '', ''],
      ['Kábel', 'bulk', '', ''],
      ['Hák', 'existing', 'equipment-hooks', 'Rigging'],
      ['Viazačky', 'none', '', 'Spotrebný'],
      ['LED Par', 'separate', '', 'Svetlá'],
      ['Gafa', 'bulk', '', ''],
      ['Doprava', 'shipping', '', ''],
    ])
  })

  it('starts one counted item for goods that come again on another uploaded invoice', () => {
    expect(invoiceToFormValues(invoice, remembered, '2026-10-12', new Set(['100', '400'])).items.map((item) => item.mode)).toEqual(['bulk', 'bulk', 'existing', 'none', 'separate', 'bulk', 'shipping'])
  })

  it('does not add a set header, a replacement or a prepayment, their gear comes from other lines', () => {
    const items = (['set', 'replacement', 'prepaid'] as const).map((kind) => ({ ...goods('900', 'Vozík', 2, 30), kind }))
    const values = invoiceToFormValues({ ...invoice, items }, new Map([['900', { mode: 'bulk', equipmentId: 'cart', category: '' }]]), '2026-10-12')
    expect(values.items.map((item) => [item.mode, item.equipmentId])).toEqual([['covered', ''], ['covered', ''], ['covered', '']])
  })

  it('joins the same goods for the same price into one line', () => {
    const { items } = invoiceToFormValues({ ...invoice, items: [goods('700', 'Statív', 1, 40), goods('700', 'Statív', 2, 40), goods('700', 'Statív', 1, 0)] }, new Map(), '2026-10-12')
    expect(items.map((item) => [item.quantity, item.unitPrice])).toEqual([[3, 40], [1, 0]])
  })

  it('guesses the kind of new gear from its description', () => {
    const cable = { ...goods('800', 'Vzorka M6', 1, 9), description: 'Vzorka M6 - microphone cable 6 m, XLR' }
    expect(invoiceToFormValues({ ...invoice, items: [cable] }, new Map(), '2026-10-12').items[0].kind).toBe('cable')
  })

  it('keeps article numbers and net prices', () => {
    expect(values.items[1]).toMatchObject({ articleNumber: '200', quantity: 12, unitPrice: 4.66 })
  })

  it('keeps the printed total and discount and explains them in the note', () => {
    expect(values).toMatchObject({ documentTotal: 850, discount: 20.5 })
    expect(values.note).toContain('po zľave')
    expect(values.note).toContain('Príde neskôr: 2× Clona.')
  })

  it('falls back to today and EUR when the invoice lacks them', () => {
    const bare = invoiceToFormValues({ ...invoice, date: null, currency: 'XXX', discount: 0, total: 0, later: [] }, new Map(), '2026-10-12')
    expect(bare).toMatchObject({ orderedAt: '2026-10-12', currency: 'EUR', note: '' })
  })
})

describe('toCreditValues', () => {
  it('takes the number, date, amount and goods of the credit note', () => {
    const credit: ParsedDocument = { ...invoice, type: 'credit', number: '91000001', items: [goods('100', 'Svetlo', 1, 300)], total: 300, relatedInvoice: '90000001', goodsReturned: true }
    expect(toCreditValues(credit, '2026-10-12')).toEqual({
      number: '91000001', creditedOn: '2026-08-08', amount: 300, goodsReturned: true, note: '',
      items: [{ name: 'Svetlo', articleNumber: '100', quantity: 1, amount: 300 }],
    })
  })
})
