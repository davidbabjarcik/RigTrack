import { describe, expect, it } from 'vitest'
import { busyElsewhere, EMPTY_EVENT_DETAILS, type CompanyEvent } from '@/features/events/model'
import type { Loan } from '@/features/loans/model'
import { busyByDay, dayList } from './availability'

const today = '2026-10-13'
const event = (patch: Partial<CompanyEvent>): CompanyEvent => ({
  id: 'e1', name: 'Festival', client: '', venue: '', startsOn: '2026-10-14', endsOn: '2026-10-15', status: 'planned', note: '',
  equipment: [{ equipmentId: 'cables', quantity: 5, caseId: null }], crew: [], ...EMPTY_EVENT_DETAILS, ...patch,
})
const loan = (patch: Partial<Loan>): Loan => ({
  id: 'l1', borrower: 'Klient', contact: '', borrowerIco: '', borrowerAddress: '', billedDays: null, price: null, deposit: null, startsOn: '2026-10-15', endsOn: '2026-10-16', status: 'reserved', note: '',
  issuedAt: null, returnedAt: null, issuedByName: '', returnedByName: '', items: [{ equipmentId: 'cables', quantity: 4, damaged: false, caseId: null, unitNumbers: [], damagedUnits: [], damagedQuantity: 0, unitPrice: null }], ...patch,
})

describe('availability by day', () => {
  const days = dayList('2026-10-13', 6)
  const events = [event({}), event({ id: 'e2', startsOn: '2026-10-15', endsOn: '2026-10-17', status: 'confirmed' }), event({ id: 'e3', status: 'cancelled' }), event({ id: 'e4', status: 'done' })]
  // Vydaná výpožička po termíne je obsadená aj v ďalšie dni, vrátená už nie.
  const loans = [loan({}), loan({ id: 'l2', status: 'issued', startsOn: '2026-10-01', endsOn: '2026-10-12' }), loan({ id: 'l3', status: 'returned' })]

  it('lists consecutive days across months', () => {
    expect(dayList('2026-10-30', 4)).toEqual(['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02'])
  })

  it('matches what an event of that single day would see as busy elsewhere', () => {
    const row = busyByDay(days, events, loans, [], today).get('cables')!
    expect(row).toEqual([4, 9, 18, 13, 9, 4])
    days.forEach((day, index) => {
      expect(row[index]).toBe(busyElsewhere({ id: 'new', startsOn: day, endsOn: day }, 'cables', events, loans, today))
    })
  })

  it('adds gear used by another company only on its days', () => {
    const busy = busyByDay(days, [], [], [{ equipmentId: 'mixer', quantity: 1, startsOn: '2026-10-17', endsOn: '2026-10-20' }], today)
    expect(busy.get('mixer')).toEqual([0, 0, 0, 0, 1, 1])
    expect(busy.get('cables')).toBeUndefined()
  })
})
