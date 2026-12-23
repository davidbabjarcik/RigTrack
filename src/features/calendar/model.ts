import { serviceState, type Equipment, isGone } from '@/features/equipment/model'
import { djCrew, EVENT_STATUS_LABELS, isLive, type CompanyEvent } from '@/features/events/model'
import { isOpen, LOAN_STATUS_LABELS, type Loan } from '@/features/loans/model'
import type { ShoppingItem } from '@/features/shopping/model'
import type { Task } from '@/features/tasks/model'
import { vehicleDeadlines, type Vehicle } from '@/features/vehicles/model'
import { upcomingCelebrations, type Celebration } from '@/features/staff/celebrations'
import type { Person, Unavailability } from '@/features/staff/model'
import { tf, tx } from '@/lib/i18n'

// Kalendár je odvodený pohľad: nič sa doň nezapisuje, skladá sa z termínov ostatných modulov.

export const ENTRY_KINDS = ['event', 'dj', 'loan', 'vehicle', 'task', 'service', 'shopping', 'celebration', 'away'] as const
export type EntryKind = (typeof ENTRY_KINDS)[number]

export const ENTRY_KIND_LABELS: Record<EntryKind, string> = {
  event: 'Eventy',
  dj: 'DJ hrania',
  loan: 'Výpožičky',
  vehicle: 'Vozidlá',
  task: 'Úlohy',
  service: 'Servis techniky',
  shopping: 'Wantlist',
  celebration: 'Narodeniny a meniny',
  away: 'Kto nemôže',
}

export type AgendaEntry = {
  id: string
  date: string
  kind: EntryKind
  title: string
  detail: string
  /** Kam vedie kliknutie. */
  to: string
}

export type AgendaSources = {
  events: CompanyEvent[]
  loans: Loan[]
  vehicles: Vehicle[]
  tasks: Task[]
  equipment: Equipment[]
  shopping: ShoppingItem[]
  /** Ľudia z tímu (narodeniny a meniny); nepovinné. */
  people?: Person[]
  /** Kedy ľudia z tímu nemôžu; nepovinné. */
  unavailability?: Unavailability[]
  /** Meno člena firmy podľa používateľa (kto hrá na DJ hraní); nepovinné. */
  memberName?: (userId: string) => string
}

/** Kto na DJ hraní hrá (mená oddelené čiarkou); pri bežnom evente nič. */
const djNames = (event: CompanyEvent, memberName: AgendaSources['memberName']) =>
  event.kind === 'dj' ? djCrew(event).map((person) => (person.memberId ? memberName?.(person.memberId) : person.name)).filter(Boolean).join(', ') : ''

/** Všetky nevybavené termíny zo všetkých modulov, zoradené podľa dátumu. */
export function buildAgenda(sources: AgendaSources, today: string): AgendaEntry[] {
  const entries: AgendaEntry[] = []

  for (const event of sources.events.filter(isLive)) {
    const detail = [event.venue, event.endsOn > event.startsOn && tf('do {0}', event.endsOn.split('-').reverse().map(Number).join('. '))]
      .filter(Boolean)
      .join(' · ')
    // Prebiehajúci viacdňový event patrí k dnešku, nie medzi veci po termíne.
    const running = event.startsOn < today && event.endsOn >= today
    // DJ hranie: kto hrá ide do popisu, aby bolo v kalendári hneď vidno.
    const djs = djNames(event, sources.memberName)
    entries.push({
      id: `event-${event.id}`,
      date: running ? today : event.startsOn,
      kind: event.kind === 'dj' ? 'dj' : 'event',
      title: event.name,
      detail: [running && tx('prebieha'), djs && tf('hrá {0}', djs), detail].filter(Boolean).join(' · ') || (event.kind === 'dj' ? tx('DJ hranie') : 'event'),
      to: `/events/${event.id}`,
    })
  }

  for (const loan of sources.loans.filter(isOpen)) {
    if (loan.status === 'reserved') {
      entries.push({ id: `loan-out-${loan.id}`, date: loan.startsOn, kind: 'loan', title: loan.borrower, detail: tx('vydať techniku'), to: `/loans/${loan.id}` })
    }
    entries.push({ id: `loan-back-${loan.id}`, date: loan.endsOn, kind: 'loan', title: loan.borrower, detail: tx('vrátenie techniky'), to: `/loans/${loan.id}` })
  }

  for (const vehicle of sources.vehicles.filter((candidate) => candidate.status !== 'retired')) {
    for (const deadline of vehicleDeadlines(vehicle, today)) {
      entries.push({
        id: `vehicle-${vehicle.id}-${deadline.key}`,
        date: deadline.date,
        kind: 'vehicle',
        title: vehicle.plate,
        detail: tf('končí {0}', deadline.label),
        to: `/vehicles/${vehicle.id}`,
      })
    }
  }

  for (const task of sources.tasks) {
    if (task.status !== 'done' && task.dueOn) {
      entries.push({ id: `task-${task.id}`, date: task.dueOn, kind: 'task', title: task.title, detail: 'termín úlohy', to: '/todos' })
    }
  }

  for (const item of sources.equipment) {
    const service = serviceState(item, today)
    if (!isGone(item.status) && 'dueOn' in service) {
      entries.push({ id: `service-${item.id}`, date: service.dueOn, kind: 'service', title: item.name, detail: 'pravidelný servis', to: `/equipment/${item.id}` })
    }
  }

  for (const item of sources.shopping) {
    if (item.list === 'buy' && item.status !== 'delivered' && item.dueOn) {
      entries.push({ id: `shopping-${item.id}`, date: item.dueOn, kind: 'shopping', title: item.name, detail: 'kúpiť do', to: '/shopping' })
    }
  }

  for (const period of sources.unavailability ?? []) {
    if (period.endsOn < today) continue
    const entry = awayEntry(period, sources.people ?? [])
    entries.push({ ...entry, date: period.startsOn < today ? today : period.startsOn })
  }

  // Narodeniny a meniny na rok dopredu.
  for (const celebration of upcomingCelebrations(sources.people ?? [], today, 366)) {
    entries.push(celebrationEntry(celebration))
  }

  return entries.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'sk'))
}

const shortDate = (iso: string) => iso.split('-').reverse().map(Number).slice(0, 2).join('. ') + '.'

/** „Jano nemôže“ s obdobím a dôvodom; vedie na kartu človeka. */
function awayEntry(period: Unavailability, people: Person[]): Omit<AgendaEntry, 'date'> {
  const person = people.find((candidate) => candidate.staffId === period.staffId)
  const range = period.startsOn === period.endsOn ? shortDate(period.startsOn) : `${shortDate(period.startsOn)} – ${shortDate(period.endsOn)}`
  return {
    id: `away-${period.id}`,
    kind: 'away',
    title: person?.name || 'Člen tímu',
    detail: [tx('nemôže'), range, period.note].filter(Boolean).join(' · '),
    to: person ? `/staff/${person.key}` : '/staff',
  }
}

function celebrationEntry(celebration: Celebration): AgendaEntry {
  return {
    id: `celebration-${celebration.kind}-${celebration.person.key}-${celebration.date}`,
    date: celebration.date,
    kind: 'celebration',
    title: celebration.person.name,
    detail: celebration.kind === 'birthday' ? `${tx('narodeniny')}${celebration.age !== null ? ` (${celebration.age})` : ''}` : tx('meniny'),
    to: `/staff/${celebration.person.key}`,
  }
}

export type AgendaGroup = { date: string; entries: AgendaEntry[] }

/**
 * Rozdelí agendu na to, čo je po termíne, a na nadchádzajúce dni do `until` (vrátane),
 * zoskupené po dňoch.
 */
export function groupAgenda(entries: AgendaEntry[], today: string, until: string) {
  const overdue = entries.filter((entry) => entry.date < today)
  const groups: AgendaGroup[] = []
  for (const entry of entries) {
    if (entry.date < today || entry.date > until) continue
    const last = groups[groups.length - 1]
    if (last?.date === entry.date) last.entries.push(entry)
    else groups.push({ date: entry.date, entries: [entry] })
  }
  return { overdue, upcoming: groups, later: entries.filter((entry) => entry.date > until).length }
}

/** Dátum o `days` dní neskôr. */
export function addDays(isoDate: string, days: number) {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Mesiac o `by` mesiacov ďalej: „2026-12“ + 1 → „2027-01“. */
export function shiftMonth(month: string, by: number) {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Date(Date.UTC(year, monthNumber - 1 + by, 1)).toISOString().slice(0, 7)
}

/** Dni mriežky mesiaca: celé týždne od pondelka, vrátane dní susedných mesiacov. */
export function monthGridDays(month: string) {
  const first = `${month}-01`
  const offset = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7
  const [year, monthNumber] = month.split('-').map(Number)
  const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const start = addDays(first, -offset)
  return Array.from({ length: Math.ceil((offset + length) / 7) * 7 }, (_, index) => addDays(start, index))
}

/**
 * Termíny pre mriežku, podľa dní od `from` do `to`. Na rozdiel od agendy tu eventy
 * a výpožičky zaberajú každý svoj deň a vidno aj tie minulé; zrušené eventy nie.
 */
export function entriesByDay(sources: AgendaSources, today: string, from: string, to: string) {
  const byDay = new Map<string, AgendaEntry[]>()
  const add = (entry: AgendaEntry) => byDay.set(entry.date, [...(byDay.get(entry.date) ?? []), entry])
  const span = (startsOn: string, endsOn: string, entry: Omit<AgendaEntry, 'date'>) => {
    const last = endsOn < to ? endsOn : to
    for (let day = startsOn > from ? startsOn : from; day <= last; day = addDays(day, 1)) {
      add({ ...entry, id: `${entry.id}-${day}`, date: day })
    }
  }

  for (const event of sources.events) {
    if (event.status === 'cancelled') continue
    const djs = djNames(event, sources.memberName)
    span(event.startsOn, event.endsOn, {
      id: `event-${event.id}`,
      kind: event.kind === 'dj' ? 'dj' : 'event',
      title: event.name,
      detail: [djs && tf('hrá {0}', djs), tx(EVENT_STATUS_LABELS[event.status]), event.venue].filter(Boolean).join(' · '),
      to: `/events/${event.id}`,
    })
  }
  for (const loan of sources.loans) {
    span(loan.startsOn, loan.endsOn, {
      id: `loan-${loan.id}`,
      kind: 'loan',
      title: loan.borrower,
      detail: LOAN_STATUS_LABELS[loan.status],
      to: `/loans/${loan.id}`,
    })
  }
  for (const period of sources.unavailability ?? []) span(period.startsOn, period.endsOn, awayEntry(period, sources.people ?? []))
  for (const entry of buildAgenda({ ...sources, people: [], unavailability: [] }, today)) {
    // Eventy, DJ hrania a výpožičky už sú vyššie, na každom svojom dni.
    if (!['event', 'dj', 'loan'].includes(entry.kind) && entry.date >= from && entry.date <= to) add(entry)
  }
  // Narodeniny a meniny aj v minulých dňoch mriežky.
  const gridDayCount = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1
  for (const celebration of upcomingCelebrations(sources.people ?? [], from, gridDayCount)) add(celebrationEntry(celebration))
  return byDay
}
