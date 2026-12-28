import { describe, expect, it } from 'vitest'
import { looksLikeThomann, parseThomannDocument, shortName } from './thomann'

// Riadky v poradí, v akom ich vráti čítanie PDF. Tovar, kódy, ceny aj čísla dokladov sú vymyslené.
const INVOICE = [
  '#_ AppendFile2 _#',
  'Invoice Nr.: 90000001',
  'Thomann GmbH, Ukážková 1',
  'Date: 08.08.2026',
  'Pos. Article Amount Unit Unit Price Total Price',
  '001.00 100001 2 piece 50,00 EUR 100,00 EUR',
  'Discount 3,00 % -3,00 EUR',
  'Vzorka Par 12 LED, 12 x 3 W, black',
  '002.00 100002 1 piece 1.200,00 EUR 1.200,00 EUR',
  'Vzorka Fan 5 DMX - wind machine, made for tests',
  'Amount carried forward : 1.297,00 EUR',
  'Thomann GmbH',
  'Page 2 of Invoice Nr.: 90000001 from 08.08.2026',
  '003.00 100003 1 piece 40,00 EUR 40,00 EUR',
  'Vzorka Mic Bundle containing',
  '003.01 100004 1 piece 0,00 EUR 0,00 EUR',
  'Vzorka M1 - dynamic microphone',
  '003.02 100005 1 piece 0,00 EUR 0,00 EUR',
  'Vzorka, Stand 20, black',
  '004.00. 10 1 piece 15,00 EUR 15,00 EUR',
  'International Shipping Rate',
  '005.00 342 3 piece 10,00 EUR 30,00 EUR',
  'Please note: Position 006.00 (VZORKA CLAMP) has already been charged. 3 piece(s) will be dispatched later',
  'The following items will be dispatched automatically as soon as they are back in stock:',
  '006.00 100006 3 piece 0,00 EUR 0,00 EUR',
  'Vzorka Clamp 50, black',
  'Value of goods: 1.382,00 EUR',
  'Value of goods for discount: 1.367,00 EUR',
  '2,00 % Discount: - 27,34 EUR',
  'Sub-total: 1.354,66 EUR',
  'Method of payment:',
  'Cash on delivery 1.300,00 EUR',
  'Open invoice 54,66 EUR',
  'Thank you for your purchase!',
]

const credit = (reason: string[]) => [
  'Credit Note Nr.: 95000001',
  'Date: 20.08.2026',
  '001.00 100001 1 piece 47,53 EUR 47,53 EUR',
  'Vzorka Par 12 LED, black',
  ...reason,
  'Value of goods: 47,53 EUR',
  'Method of payment:',
  'Open invoice 47,53 EUR',
]

describe('parseThomannDocument', () => {
  const invoice = parseThomannDocument(INVOICE)

  it('reads the header, the discounts and two payments', () => {
    expect(invoice).toMatchObject({ type: 'invoice', number: '90000001', date: '2026-08-08', currency: 'EUR', discount: 30.34, total: 1354.66, difference: 0 })
  })

  it('tells goods from sets, shipping and prepaid pieces', () => {
    expect(invoice.items.map((item) => [item.kind, item.articleNumber, item.name, item.quantity, item.amount])).toEqual([
      ['goods', '100001', 'Vzorka Par 12 LED', 2, 95.06],
      ['goods', '100002', 'Vzorka Fan 5 DMX', 1, 1176],
      ['set', '100003', 'Vzorka Mic Bundle', 1, 39.2],
      ['goods', '100004', 'Vzorka M1', 1, 0],
      ['goods', '100005', 'Vzorka Stand 20', 1, 0],
      ['shipping', '', 'Doprava a poštovné', 1, 15],
      ['prepaid', '', 'Vzorka Clamp 50 (zaplatené, príde neskôr)', 3, 29.4],
    ])
    expect(invoice.items[0].unitPrice).toBe(47.53)
    expect(invoice.later).toEqual([{ name: 'Vzorka Clamp 50', quantity: 3 }])
  })

  it('adds up to the document total to the cent', () => {
    expect(Math.round(invoice.items.reduce((sum, item) => sum + item.amount, 0) * 100)).toBe(135466)
  })

  it('reads a credit note for returned and for kept goods', () => {
    const returned = parseThomannDocument(credit(['You will receive a credit note for the returned item from invoice 90000001 dated Aug 8, 2026 .']))
    expect(returned).toMatchObject({ type: 'credit', number: '95000001', relatedInvoice: '90000001', goodsReturned: true, total: 47.53 })
    const kept = parseThomannDocument(credit(['You hereby receive a credit note for your item from invoice 90000001 dated Aug 8, 2026.', 'Please do not send back the received item.']))
    expect(kept.goodsReturned).toBe(false)
    expect(parseThomannDocument(credit([]))).toMatchObject({ relatedInvoice: '', goodsReturned: null })
  })

  it('reads the German and the older layout', () => {
    const german = parseThomannDocument(['Rechnungs-Nr.: 90000002', 'Datum: 01.02.2025', '001.00 100007 4 Stück 5,00 EUR 20,00 EUR', 'Vzorka Kabel', 'Warenwert: 20,00 EUR', 'Zahlungsarten:', 'Nachnahme 20,00 EUR'])
    expect(german).toMatchObject({ number: '90000002', date: '2025-02-01', total: 20, difference: 0 })
    const older = parseThomannDocument(['Invoice Nr 90000003 Sales Person', 'Date: 03.04.2015', '001.00 100008 2 piece 7,50 15,00', 'Vzorka Tape', 'Value of goods: 15,00', 'Method of payment:', '15,00 EUR Cash on delivery (UPS)'])
    expect(older).toMatchObject({ number: '90000003', total: 15, difference: 0 })
  })

  it('does not count a replacement as new goods', () => {
    const result = parseThomannDocument(['Invoice Nr.: 90000004', '001.00 100001 1 piece 0,00 EUR 0,00 EUR', 'Vzorka Par 12 LED, black', 'You hereby receive a replacement for your item from invoice 90000001 dated Aug 8, 2026.', 'Value of goods: 0,00 EUR'])
    expect(result.items[0].kind).toBe('replacement')
    expect(result.relatedInvoice).toBe('90000001')
  })

  it('reports lines it could not read', () => {
    expect(parseThomannDocument(['001.00 100001 1 piece 10,00 EUR 10,00 EUR', 'Vec', 'Value of goods: 25,00 EUR']).difference).toBe(-15)
  })

  it('returns no items for a document that is not an invoice', () => {
    expect(parseThomannDocument(['Hello', 'World']).items).toEqual([])
  })
})

describe('helpers', () => {
  it('recognises a Thomann document', () => {
    expect(looksLikeThomann(INVOICE)).toBe(true)
    expect(looksLikeThomann(['Iný dodávateľ s.r.o.'])).toBe(false)
  })

  it('keeps abbreviations, decimal lengths and variants in a short name', () => {
    expect(shortName('Vzorka Motor max. 5kg, more text')).toBe('Vzorka Motor max. 5kg')
    expect(shortName('Vzorka Cable 3,0 m, black')).toBe('Vzorka Cable 3,0 m')
    expect(shortName('Vzorka Multi 10 - SB, Stagebox')).toBe('Vzorka Multi 10 - SB')
    expect(shortName('B-Stock with full warranty, Vzorka Par 12, black')).toBe('Vzorka Par 12 B-Stock')
  })
})
