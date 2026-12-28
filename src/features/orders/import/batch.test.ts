import { describe, expect, it, vi } from 'vitest'
import type { OrderSummary } from '../model'
import { canSave, planImport, repeatedArticles, saveEntries, type ImportEntry, type PlannedEntry, type SaveSteps } from './batch'
import type { ParsedDocument, ParsedItem } from './thomann'

// Všetky doklady sú vymyslené.
const goods = (articleNumber: string, quantity = 1): ParsedItem => ({ kind: 'goods', articleNumber, name: `Tovar ${articleNumber}`, description: '', quantity, unitPrice: 10, listPrice: 10, amount: 10 * quantity })
const document = (number: string, date: string, more: Partial<ParsedDocument> = {}): ParsedDocument => ({
  type: 'invoice', supplier: 'Thomann', number, date, currency: 'EUR', items: [goods('100')], discount: 0, total: 10, difference: 0, later: [], relatedInvoice: '', goodsReturned: null, ...more,
})
const invoice = (number: string, date: string, more: Partial<ParsedDocument> = {}): ImportEntry => ({ id: `f${number}`, fileName: `${number}.pdf`, problem: '', document: document(number, date, more) })
const credit = (number: string, date: string, relatedInvoice: string, more: Partial<ParsedDocument> = {}) => invoice(number, date, { type: 'credit', relatedInvoice, goodsReturned: true, ...more })
const order = (id: string, orderNumber: string, supplier = 'Thomann') => ({ id, orderNumber, supplier }) as OrderSummary
const plan = (entries: ImportEntry[], known: Partial<Parameters<typeof planImport>[1]> = {}) => planImport(entries, { orders: [], credits: [], ...known })
const states = (entries: PlannedEntry[]) => entries.map((entry) => [entry.document?.number ?? entry.fileName, entry.state])

describe('planImport', () => {
  it('puts invoices from the oldest first and credit notes after them', () => {
    const broken: ImportEntry = { id: 'x', fileName: 'bloček.pdf', document: null, problem: 'Nečitateľné' }
    const planned = plan([broken, credit('501', '2026-02-01', '12'), invoice('12', '2026-01-05'), invoice('9', '2026-01-05'), invoice('3', '2025-12-01')])
    expect(states(planned)).toEqual([['3', 'ready'], ['9', 'ready'], ['12', 'ready'], ['501', 'ready'], ['bloček.pdf', 'unreadable']])
    expect(planned[4].reason).toBe('Nečitateľné')
  })

  it('recognises documents the company already has and files selected twice', () => {
    const again = { ...invoice('12', '2026-01-05'), id: 'copy' }
    const planned = plan([invoice('11', '2026-01-04'), invoice('12', '2026-01-05'), again, credit('501', '2026-02-01', '12'), invoice('13', '2026-03-01')], {
      orders: [order('o11', ' 11 ', 'Thomann GmbH'), order('o13', '13', 'Iný obchod')],
      credits: [{ number: '501', orderId: 'o12' }],
    })
    expect(states(planned)).toEqual([['11', 'stored'], ['12', 'ready'], ['12', 'duplicate'], ['13', 'ready'], ['501', 'stored']])
    expect(planned.map((entry) => entry.orderId)).toEqual(['o11', '', '', '', 'o12'])
  })

  it('finds the purchase a credit note belongs to', () => {
    const entries = [invoice('12', '2026-01-05'), credit('501', '2026-02-01', '12'), credit('502', '2026-02-02', '7'), credit('503', '2026-02-03', '8'), credit('504', '2026-02-04', '')]
    const byNumber = (known = {}) => new Map(plan(entries, { orders: [order('o7', '7')], ...known }).map((entry) => [entry.document!.number, entry]))
    const first = byNumber()
    expect(first.get('501')).toMatchObject({ state: 'ready', orderId: '', invoiceEntryId: 'f12' })
    expect(first.get('502')).toMatchObject({ state: 'ready', orderId: 'o7' })
    expect(first.get('503')).toMatchObject({ state: 'check', orderId: '' })
    expect(first.get('503')!.reason).toContain('8')
    expect([...first.values()].filter(canSave).map((entry) => entry.document!.number)).toEqual(['12', '501', '502'])

    // Po uložení faktúry a po ručnom výbere sa dobropis pripojí k uloženému nákupu.
    const second = byNumber({ saved: { f12: 'o12' }, chosen: { f503: 'order:o7', f504: 'entry:f12' } })
    expect(['12', '501', '503', '504'].map((number) => [second.get(number)!.state, second.get(number)!.orderId])).toEqual([['saved', 'o12'], ['ready', 'o12'], ['ready', 'o7'], ['ready', 'o12']])
  })

  it('asks to check a document whose lines do not add up', () => {
    const [entry] = plan([invoice('12', '2026-01-05', { difference: -3.5 })])
    expect(entry.state).toBe('check')
    expect(entry.reason).toContain('3,50')
    expect(canSave(entry)).toBe(true)
  })
})

describe('repeatedArticles', () => {
  it('finds goods bought more than once, not counting credit notes and shipping', () => {
    const entries = [
      invoice('1', '2026-01-01', { items: [goods('100'), goods('200', 3), goods('300'), { ...goods('', 1), kind: 'shipping' }] }),
      invoice('2', '2026-01-02', { items: [goods('100'), { ...goods('', 1), kind: 'shipping' }] }),
      credit('501', '2026-02-01', '1', { items: [goods('300')] }),
    ]
    expect([...repeatedArticles(entries)]).toEqual(['100', '200'])
  })
})

describe('saveEntries', () => {
  const steps = (more: Partial<SaveSteps> = {}) => {
    const results: [string, string][] = []
    const credit = vi.fn<SaveSteps['credit']>(async () => {})
    return {
      results,
      invoice: vi.fn(async (entry: PlannedEntry) => `o${entry.document!.number}`),
      findStored: vi.fn(async () => ''),
      stopped: () => false,
      onResult: (entry: PlannedEntry, result: { orderId: string } | { error: string }) => results.push([entry.document!.number, 'orderId' in result ? result.orderId : `chyba: ${result.error}`]),
      ...more,
      credit,
    }
  }

  it('saves credit notes to the invoices saved a moment before', async () => {
    const run = steps()
    await saveEntries(plan([invoice('12', '2026-01-05'), credit('501', '2026-02-01', '12'), credit('502', '2026-02-02', '7')], { orders: [order('o7', '7')] }), run)
    expect(run.results).toEqual([['12', 'o12'], ['501', 'o12'], ['502', 'o7']])
    expect(run.credit.mock.calls.map(([, orderId]) => orderId)).toEqual(['o12', 'o7'])
  })

  it('does not write a document twice when only the answer was lost', async () => {
    const run = steps({ invoice: async () => Promise.reject(new Error('Failed to fetch')), findStored: async (entry) => (entry.document!.number === '12' ? 'o12' : '') })
    await saveEntries(plan([invoice('12', '2026-01-05'), invoice('13', '2026-01-06'), credit('501', '2026-02-01', '13')]), run)
    expect(run.results.slice(0, 2)).toEqual([['12', 'o12'], ['13', 'chyba: Failed to fetch']])
    // Dobropis bez uloženej faktúry sa nezapíše.
    expect(run.credit).not.toHaveBeenCalled()
    expect(run.results[2][1]).toContain('chyba')
  })

  it('gives up after repeated failures and stops when asked', async () => {
    const many = plan(['1', '2', '3', '4', '5'].map((number) => invoice(number, `2026-01-0${number}`)))
    const failing = steps({ invoice: async () => Promise.reject(new Error('offline')) })
    await saveEntries(many, failing)
    expect(failing.results).toHaveLength(3)

    const stopped = steps()
    await saveEntries(many, { ...stopped, stopped: () => stopped.results.length === 2 })
    expect(stopped.results.map(([number]) => number)).toEqual(['1', '2'])
  })
})
