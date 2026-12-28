// Prehľad dostupnosti po dňoch. Pravidlá sú rovnaké ako pri technike eventu (živé eventy, otvorené výpožičky, iná firma).
import { addDays } from '@/features/calendar/model'
import { isLive, type CompanyEvent } from '@/features/events/model'
import { isOpen, isOverdue, type Loan } from '@/features/loans/model'

export type BusyPeriod = { equipmentId: string; quantity: number; startsOn: string; endsOn: string }

export const dayList = (from: string, count: number) => Array.from({ length: count }, (_, index) => addDays(from, index))

/** Obsadené kusy každej techniky v každý deň. Vydaná výpožička po termíne je obsadená, kým sa nevráti. */
export function busyByDay(
  days: string[],
  events: Pick<CompanyEvent, 'status' | 'startsOn' | 'endsOn' | 'equipment'>[],
  loans: Loan[],
  elsewhere: BusyPeriod[],
  today: string,
) {
  const busy = new Map<string, number[]>()
  const span = (startsOn: string, endsOn: string | null, items: { equipmentId: string; quantity: number }[]) => {
    days.forEach((day, index) => {
      if (day < startsOn || (endsOn !== null && day > endsOn)) return
      for (const item of items) {
        let row = busy.get(item.equipmentId)
        if (!row) busy.set(item.equipmentId, (row = days.map(() => 0)))
        row[index] += item.quantity
      }
    })
  }
  for (const event of events) if (isLive(event)) span(event.startsOn, event.endsOn, event.equipment)
  for (const loan of loans) if (isOpen(loan)) span(loan.startsOn, isOverdue(loan, today) ? null : loan.endsOn, loan.items)
  for (const period of elsewhere) span(period.startsOn, period.endsOn, [period])
  return busy
}
