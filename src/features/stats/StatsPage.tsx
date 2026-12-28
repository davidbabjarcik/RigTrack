import { isGone } from '@/features/equipment/model'
import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Check, FileChartColumn, Printer, SlidersHorizontal } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, LinkButton } from '@/components/ui/button'
import { useCompany } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { cableMakers, cableMeters, formatNumber } from '@/features/equipment/model'
import { useEquipmentLookups } from '@/features/equipment/useEquipmentLookups'
import { soldSummary, valueSummary } from '@/features/equipment/value'
import { dutyKeys, fetchAllDuties, fetchWorkLogs, useDutyTypes } from '@/features/duties/api'
import { dutyRanking, hoursByPerson } from '@/features/duties/model'
import { useAllDrives } from '@/features/drives/api'
import { driverRanking } from '@/features/drives/model'
import { isoToLocal, workedMinutes } from '@/features/attendance/model'
import { fetchSessions, workKeys } from '@/features/attendance/workApi'
import { useLoans } from '@/features/loans/useLoans'
import { useServiceRecords } from '@/features/service/useServiceRecords'
import { fetchVehicleCosts, vehicleKeys } from '@/features/vehicles/api'
import { useVehicles } from '@/features/vehicles/useVehicles'
import { formatDate, formatMoney, todayIso } from '@/lib/format'
import { Link } from 'react-router-dom'
import { addDays } from '@/features/calendar/model'
import { useAuth } from '@/features/auth/auth-context'
import { memberName, useMembers } from '@/features/companies/useMembers'
import { bothBases, fetchCompanyIncome, METHOD_LABELS, PAYMENT_METHODS } from '@/features/events/income'
import { useEvents } from '@/features/events/useEvents'
import { payback } from '@/features/equipment/payback'
import { idleEquipment } from '@/features/equipment/idle'
import { fetchEventRatings, ratingKeys, ratingSummary } from '@/features/events/ratingApi'
import { fetchOrders, orderKeys } from '@/features/orders/api'
import { formatTotals, orderStats, ordersLink } from '@/features/orders/model'
import { fetchPayments, payoutKeys } from '@/features/payouts/api'
import { can } from '@/lib/permissions'
import { SelectField } from '@/components/ui/field'
import { DonutChart } from './DonutChart'
import { byMonth, byRole, byYear, inYear, moneyYears, sum } from './money'
import { buildStats, type Ranked } from './model'
import {
  DEFAULT_ORDER,
  loadHidden,
  loadOrder,
  move,
  saveHidden,
  saveOrder,
  STAT_SECTIONS,
  STAT_WIDGETS,
  type StatSectionId,
  type StatsOrder,
  type StatWidgetId,
} from './widgets'
import { tx, tf } from '@/lib/i18n'

/** `to` = zoznam, z ktorého číslo je; klik ho otvorí s rovnakým filtrom. */
function Tile({ label, value, hint, to }: { label: string; value: string; hint?: string; to?: string }) {
  const body = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </>
  )
  return to ? (
    <Link to={to} className="block rounded-xl border bg-surface p-4 hover:bg-muted">{body}</Link>
  ) : (
    <div className="rounded-xl border bg-surface p-4">{body}</div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-sm font-medium text-muted-foreground">{title}</h2>
      {children}
    </section>
  )
}

/**
 * Poradie s pruhmi: jedna farba pre veľkosť, hodnota vždy vypísaná číslom vedľa pruhu,
 * takže sa dá čítať aj bez neho.
 */
function Ranking({ title, rows, format, empty }: { title: string; rows: (Ranked & { to?: string })[]; format: (value: number) => string; empty: string }) {
  const max = Math.max(...rows.map((row) => row.value), 0)
  return (
    <div className="rounded-xl border bg-surface p-4">
      <h3 className="mb-3 font-medium">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => {
            const body = (
              <>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">{tx(row.label)}</span>
                  <span className="shrink-0 font-medium tabular-nums">{format(row.value)}</span>
                </div>
                <div className="mt-1 h-2 rounded-r bg-muted" aria-hidden>
                  <div className="h-2 min-w-1 rounded-r bg-accent" style={{ width: `${max === 0 ? 0 : (row.value / max) * 100}%` }} />
                </div>
              </>
            )
            return (
              <li key={row.id}>
                {row.to ? (
                  <Link to={row.to} className="-mx-2 block rounded-md px-2 py-1 hover:bg-muted">{body}</Link>
                ) : (
                  body
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** Predaná technika: kúpa, predaj a zisk alebo strata (aj oproti hodnote po odpisoch). */
function SoldList({ rows }: { rows: ReturnType<typeof soldSummary>['rows'] }) {
  const money = (value: number) => formatMoney(value, 'EUR')
  const signed = (value: number) => `${value > 0 ? '+' : ''}${money(value)}`
  return (
    <div className="rounded-xl border bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">{tx('Predaná technika – kúpa a predaj')}</h3>
        {rows.length > 0 && (
          <Link to="/equipment/sold" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
            <Printer className="size-4" aria-hidden />{tx('Pre účtovníka (tlač, Excel)')}
          </Link>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{tx('Zatiaľ nič predané. Pri technike zvoľte stav Predaná a zapíšte, za koľko.')}</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2 text-sm">
              <Link to={`/equipment/${row.id}`} className="min-w-0 font-medium hover:underline">
                {row.name}
              </Link>
              <span className="tabular-nums">
                {row.gain !== null ? (
                  <span className={row.gain >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-destructive'}>{signed(row.gain)}</span>
                ) : (
                  <span className="text-muted-foreground">{tx('bez sumy')}</span>
                )}
              </span>
              <span className="basis-full text-muted-foreground">
                {[
                  row.soldOn && formatDate(row.soldOn),
                  row.soldTo,
                  row.bought !== null && tf('kúpené {0}', money(row.bought)),
                  row.sold !== null && tf('predané {0}', money(row.sold)),
                  row.gainVsBook !== null && tf('oproti hodnote po odpisoch {0}', signed(row.gainVsBook)),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Dve malé šípky na posun položky hore a dole. */
function MoveButtons({ label, canUp, canDown, onMove }: { label: string; canUp: boolean; canDown: boolean; onMove: (direction: -1 | 1) => void }) {
  const button = 'flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-30'
  return (
    <span className="flex shrink-0">
      <button type="button" className={button} disabled={!canUp} aria-label={tf('Posunúť vyššie: {0}', label)} onClick={() => onMove(-1)}>
        <ArrowUp className="size-4" aria-hidden />
      </button>
      <button type="button" className={button} disabled={!canDown} aria-label={tf('Posunúť nižšie: {0}', label)} onClick={() => onMove(1)}>
        <ArrowDown className="size-4" aria-hidden />
      </button>
    </span>
  )
}

const count = (value: number) => String(value)
const daysLabel = (value: number) => `${value} ${value === 1 ? tx('deň') : value <= 4 ? tx('dni') : tx('dní')}`
const timesLabel = (value: number) => `${value}×`
const money = (value: number) => formatMoney(value, 'EUR')

export function StatsPage() {
  const company = useCompany().active!
  const companyId = company.companyId
  const userId = useAuth().session!.user.id
  const [year, setYear] = useState(() => todayIso().slice(0, 4))
  const today = todayIso()
  const [editing, setEditing] = useState(false)
  const [hidden, setHidden] = useState(() => loadHidden(companyId))
  const [order, setOrder] = useState(() => loadOrder(companyId))
  const reorder = (next: StatsOrder) => {
    setOrder(next)
    saveOrder(companyId, next)
  }
  const moveSection = (id: StatSectionId, direction: -1 | 1) => reorder({ ...order, sections: move(order.sections, id, direction) })
  const sectionOf = (id: StatWidgetId) => STAT_WIDGETS.find((widget) => widget.id === id)!.section
  const moveWidget = (id: StatWidgetId, direction: -1 | 1, visible: Set<StatWidgetId>) =>
    reorder({ ...order, widgets: move(order.widgets, id, direction, (other) => visible.has(other) && sectionOf(other) === sectionOf(id)) })
  const toggle = (id: StatWidgetId) => {
    const next = hidden.includes(id) ? hidden.filter((other) => other !== id) : [...hidden, id]
    setHidden(next)
    saveHidden(companyId, next)
  }
  const showAll = () => {
    setHidden([])
    saveHidden(companyId, [])
  }

  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const loans = useLoans(companyId)
  const service = useServiceRecords(companyId)
  const vehicles = useVehicles(companyId)
  const vehicleCosts = useQuery({ queryKey: vehicleKeys.costs(companyId), queryFn: () => fetchVehicleCosts(companyId) })
  const canIncome = can(company, 'payouts.manage')
  // Odmeny: databáza vráti všetky (s oprávnením) alebo len moje.
  const payments = useQuery({ queryKey: payoutKeys.list(companyId), queryFn: () => fetchPayments(companyId) })
  const income = useQuery({ queryKey: ['company', companyId, 'income'], queryFn: () => fetchCompanyIncome(companyId), enabled: canIncome })
  const canOrders = can(company, 'orders.view')
  const orders = useQuery({ queryKey: orderKeys.list(companyId), queryFn: () => fetchOrders(companyId), enabled: canOrders, retry: false })
  const events = useEvents(companyId)
  const ratings = useQuery({ queryKey: ratingKeys.list(companyId), queryFn: () => fetchEventRatings(companyId), retry: false })
  const members = useMembers(companyId)
  const { categories } = useEquipmentLookups(companyId)
  // Ľudia: výkazy času a činnosti pri eventoch (bez migrácie 0077 sa činnosti len neukážu).
  const workLogs = useQuery({ queryKey: dutyKeys.workLogs(companyId), queryFn: () => fetchWorkLogs(companyId), retry: false })
  const dutyTypes = useDutyTypes(companyId)
  const duties = useQuery({ queryKey: dutyKeys.all(companyId), queryFn: () => fetchAllDuties(companyId), retry: false })
  const drives = useAllDrives(companyId)
  const sessions = useQuery({ queryKey: [...workKeys.sessions(companyId), 'all'], queryFn: () => fetchSessions(companyId, '2000-01-01T00:00:00Z'), retry: false })
  const sources = [equipment, loans, service, vehicles, vehicleCosts, payments, events]

  if (sources.some((source) => source.isPending)) return <LoadingBlock />
  if (sources.some((source) => source.isError)) {
    return <ErrorBlock message={tx('Štatistiky sa nepodarilo načítať.')} onRetry={() => sources.forEach((source) => void source.refetch())} />
  }

  // Preklik len tam, kam má človek prístup; riadok zmazanej techniky nikam nevedie.
  const gearLink = (to: string) => (can(company, 'equipment.view') ? to : undefined)
  const withItemLinks = (rows: Ranked[]) => rows.map((row) => ({ ...row, to: equipment.data?.some((item) => item.id === row.id) ? gearLink(`/equipment/${row.id}`) : undefined }))
  const categoryLink = (name: string) => {
    const id = categories.find((category) => category.name === name)?.id
    return id ? gearLink(`/equipment?category=${id}`) : undefined
  }

  const stats = buildStats(
    {
      equipment: equipment.data ?? [],
      loans: loans.data ?? [],
      service: service.data ?? [],
      vehicles: vehicles.data ?? [],
      vehicleCosts: vehicleCosts.data ?? [],
    },
    today,
    addDays(today, -365),
  )

  // Hodnota len techniky, ktorú firma má (vyradená a predaná sa nepočíta).
  const value = valueSummary((equipment.data ?? []).filter((item) => !isGone(item.status)), (item) => categories.find((category) => category.id === item.categoryId)?.name ?? tx('Bez kategórie'))
  const sold = soldSummary(equipment.data ?? [])
  const rating = ratingSummary(ratings.data ?? [])
  // Návratnosť: koľko % nákupnej ceny technika odhadom zarobila (len s nákupnou cenou aj cenou prenájmu).
  const paybackRows = (equipment.data ?? [])
    .filter((item) => !isGone(item.status) && item.rentalPrice)
    .map((item) => ({ item, result: payback(item, events.data ?? [], loans.data ?? [], todayIso()) }))
    .filter((row) => row.result.percent !== null)
    .sort((a, b) => b.result.percent! - a.result.percent!)
    .slice(0, 10)
    .map((row) => ({ id: row.item.id, label: row.item.name, value: row.result.percent!, to: gearLink(`/equipment/${row.item.id}`) }))

  // Technika bez eventu aj výpožičky za 12 mesiacov – kandidáti na predaj (najdrahšie hore).
  const idle = idleEquipment(equipment.data ?? [], events.data ?? [], loans.data ?? [], todayIso())
  const idleValue = idle.reduce((sum, item) => sum + (item.value ?? 0), 0)
  const idleRows = idle.slice(0, 15).map((item) => ({
    id: item.id,
    to: gearLink(`/equipment/${item.id}`),
    label: `${item.name} · ${item.lastUsed ? tf('naposledy {0}', formatDate(item.lastUsed)) : tx('ešte nepoužitá')}`,
    value: item.value ?? 0,
  }))

  // Peniaze vo zvolenom roku.
  const allPayments = payments.data ?? []
  const yearPayments = allPayments.filter((payment) => inYear(payment.happenedOn, year))
  const myPayments = yearPayments.filter((payment) => payment.memberId === userId)
  const yearIncome = (income.data ?? []).filter((payment) => inYear(payment.receivedOn, year))
  const incomeGross = sum(yearIncome.map((payment) => ({ amount: bothBases(payment).gross ?? payment.amount })))
  const incomeNet = sum(yearIncome.map((payment) => ({ amount: bothBases(payment).net ?? payment.amount })))
  const payoutTotal = sum(yearPayments)
  const payoutPaid = sum(yearPayments.filter((payment) => payment.paidAt))
  const allOrders = orders.data ?? []
  const purchases = orderStats(allOrders.filter((order) => inYear(order.orderedAt, year)))
  const linkYear = year === 'all' ? '' : year
  const years = moneyYears([...allPayments.map((payment) => payment.happenedOn), ...(income.data ?? []).map((payment) => payment.receivedOn), ...allOrders.map((order) => order.orderedAt), todayIso()])
  const amounts = (list: { happenedOn: string; amount: number }[]) => list.map((payment) => ({ date: payment.happenedOn, amount: payment.amount }))
  const memberTotals = new Map<string, number>()
  for (const payment of yearPayments) memberTotals.set(payment.memberId, (memberTotals.get(payment.memberId) ?? 0) + payment.amount)
  const byMember: Ranked[] = [...memberTotals]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([id, value]) => ({ id, label: memberName(members.data, id) || tx('Bývalý člen'), value: Math.round(value * 100) / 100 }))
  const byMethod: Ranked[] = PAYMENT_METHODS.map((method) => ({
    id: method,
    label: METHOD_LABELS[method],
    value: sum(yearIncome.filter((payment) => payment.method === method).map((payment) => ({ amount: bothBases(payment).gross ?? payment.amount }))),
  })).filter((row) => row.value > 0)
  const period = year === 'all' ? tx('spolu') : tf('v roku {0}', year)
  const eventStart = new Map((events.data ?? []).map((event) => [event.id, event.startsOn]))
  const personName = (userId: string) => memberName(members.data, userId) || tx('Bývalý člen')
  const hours = hoursByPerson(
    workLogs.data ?? [],
    year,
    personName,
    10,
    (sessions.data ?? []).filter((item) => item.endedAt).map((item) => ({ userId: item.userId, date: isoToLocal(item.startedAt).date, minutes: workedMinutes(item, Date.parse(item.endedAt!)) })),
  )
  const dutyRankings = (dutyTypes.data ?? []).map((type) => ({
    type,
    rows: dutyRanking(duties.data ?? [], type.id, (id) => eventStart.get(id), year, (duty) => (duty.memberId ? personName(duty.memberId) : duty.personName.trim())),
  }))

  // Jeden zápis pre každý widget zo zoznamu STAT_WIDGETS; chýbajúci by neprešiel kontrolou typov.
  const render: Record<StatWidgetId, ReactNode> = {
    'money.income': <Tile label={tx('Príjmy z akcií (s DPH)')} value={money(incomeGross)} hint={tf('bez DPH {0} · {1}', money(incomeNet), period)} />,
    'money.payouts': <Tile label={tx('Odmeny členom')} value={money(payoutTotal)} hint={tf('vyplatené {0} · {1}', money(payoutPaid), period)} />,
    'money.balance': <Tile label={tx('Zostáva po odmenách')} value={money(Math.round((incomeNet - payoutTotal) * 100) / 100)} hint={tx('príjmy bez DPH mínus odmeny')} />,
    'money.mine': <Tile label={tx('Moje zárobky')} value={money(sum(myPayments))} hint={tf('vyplatené {0} · {1}', money(sum(myPayments.filter((payment) => payment.paidAt))), period)} />,
    'money.incomeByMonth': (
      <Ranking title={tx('Príjmy firmy podľa mesiacov (s DPH)')} rows={byMonth(yearIncome.map((payment) => ({ date: payment.receivedOn, amount: bothBases(payment).gross ?? payment.amount })))} format={money} empty={tx('Žiadne zapísané príjmy z akcií.')} />
    ),
    'money.incomeByMethod': <DonutChart title={tx('Príjmy podľa spôsobu platby')} rows={byMethod} format={money} empty={tx('Žiadne zapísané príjmy z akcií.')} />,
    'money.payoutsByMember': <DonutChart title={tx('Odmeny podľa členov')} rows={byMember} format={money} empty={tx('Žiadne zapísané odmeny.')} />,
    'money.payoutsByRole': <DonutChart title={tx('Odmeny podľa role na evente')} rows={byRole(yearPayments, events.data ?? [])} format={money} empty={tx('Žiadne zapísané odmeny.')} />,
    'money.mineByRole': <DonutChart title={tx('Moje zárobky podľa role')} rows={byRole(myPayments, events.data ?? [])} format={money} empty={tx('Zatiaľ nemáte zapísané žiadne odmeny.')} />,
    'money.mineByMonth': <Ranking title={tx('Moje najlepšie mesiace')} rows={byMonth(amounts(myPayments))} format={money} empty={tx('Zatiaľ nemáte zapísané žiadne odmeny.')} />,
    'money.mineByYear': (
      <Ranking title={tx('Moje zárobky podľa rokov')} rows={byYear(amounts(allPayments.filter((payment) => payment.memberId === userId)))} format={money} empty={tx('Zatiaľ nemáte zapísané žiadne odmeny.')} />
    ),
    'money.purchases': <Tile label={tx('Nákupy')} value={formatTotals(purchases.totals)} hint={tf('objednávky: {0}, {1}', purchases.oursCount, period)} to={ordersLink({ year: linkYear, for: 'us' })} />,
    'money.purchaseShipping': <Tile label={tx('Doprava pri nákupoch')} value={formatTotals(purchases.shipping)} hint={period} to={ordersLink({ year: linkYear, flag: 'shipping' })} />,
    'money.purchasesByShop': (
      <Ranking
        title={tf('Nákupy podľa obchodov {0}', period)}
        rows={purchases.bySupplier.filter((row) => (row.totals.EUR ?? 0) > 0).slice(0, 10).map((row) => ({ id: row.name, label: `${row.name} (${row.count}×)`, value: row.totals.EUR, to: ordersLink({ year: linkYear, supplier: row.name }) }))}
        format={money}
        empty={tx('Žiadne zapísané nákupy.')}
      />
    ),
    'money.purchasesByYear': (
      <Ranking
        title={tx('Nákupy po rokoch')}
        rows={orderStats(allOrders).byYear.map((row) => ({ id: row.year, label: `${row.year} (${row.count}×)`, value: row.totals.EUR ?? 0, to: ordersLink({ year: row.year, for: 'us' }) }))}
        format={money}
        empty={tx('Žiadne zapísané nákupy.')}
      />
    ),
    'equipment.items': <Tile label={tx('Položiek')} value={String(stats.equipment.items)} hint={tf('{0} kusov', stats.equipment.pieces)} to={gearLink('/equipment?all=1')} />,
    'equipment.availability': (
      <Tile label={tx('Dostupnosť')} value={`${Math.round(stats.equipment.availability * 100)} %`} hint={tx('kusov pripravených na výdaj')} to={gearLink('/equipment?status=available')} />
    ),
    'equipment.value': (
      <Tile
        label={tx('Hodnota techniky')}
        value={money(value.total)}
        hint={tf('podľa nákupných cien{0}', value.unpriced > 0 ? tf(' · {0} položiek bez ceny', value.unpriced) : '')}
      />
    ),
    'equipment.valueByCategory': (
      <Ranking
        title={tx('Hodnota techniky podľa kategórií')}
        rows={value.groups.map((group) => ({ id: group.name, label: group.name, value: group.value, to: categoryLink(group.name) }))}
        format={money}
        empty={tx('Technika zatiaľ nemá zadanú nákupnú cenu (Technika → Upraviť → Nákup).')}
      />
    ),
    'equipment.cableMeters': (
      <Ranking
        title={tx('Káble – metre podľa konektora')}
        rows={cableMeters(equipment.data ?? []).map((row) => ({ ...row, to: gearLink(`/equipment?kind=cable&connector=${encodeURIComponent(row.id)}`) }))}
        format={(value) => `${formatNumber(value)} m`}
        empty={tx('Zatiaľ žiadne káble s dĺžkou.')}
      />
    ),
    'equipment.sold': (
      <Tile
        label={tx('Predaná technika – zisk / strata')}
        value={sold.count === 0 ? '–' : `${sold.gain > 0 ? '+' : ''}${money(sold.gain)}`}
        hint={
          sold.count === 0
            ? tx('Zatiaľ nič predané (stav Predaná pri technike).')
            : tf(sold.count === 1 ? '{0} položka · kúpená za {1}, predaná za {2}{3}' : sold.count < 5 ? '{0} položky · kúpené za {1}, predané za {2}{3}' : '{0} položiek · kúpené za {1}, predané za {2}{3}', sold.count, money(sold.bought), money(sold.sold), sold.unpriced > 0 ? tf(' · {0} bez sumy predaja', sold.unpriced) : '')
        }
      />
    ),
    'equipment.soldList': <SoldList rows={sold.rows} />,
    'equipment.payback': (
      <Ranking
        title={tx('Návratnosť techniky – % nákupnej ceny zarobené podľa cenníka')}
        rows={paybackRows}
        format={(value) => `${value} %`}
        empty={tx('Doplňte pri technike nákupnú cenu a cenu prenájmu.')}
      />
    ),
    'equipment.idle': (
      <Ranking
        title={idle.length > 0 ? tf('Technika bez použitia 12 mesiacov – {0} položiek, nákupná cena {1}', idle.length, money(idleValue)) : tx('Technika bez použitia 12 mesiacov')}
        rows={idleRows}
        format={(value) => (value > 0 ? money(value) : tx('bez ceny'))}
        empty={tx('Všetka technika bola za posledný rok na evente alebo výpožičke.')}
      />
    ),
    'equipment.packed': <Tile label={tx('Kusov v cases')} value={String(stats.equipment.packed)} hint={tf('{0} ks mimo cases', stats.equipment.unpacked)} to={can(company, 'cases.view') ? '/cases' : undefined} />,
    'loans.open': (
      <Tile
        label={tx('Otvorené výpožičky')}
        value={String(stats.loans.open)}
        hint={stats.loans.overdue > 0 ? tf('{0} po termíne', stats.loans.overdue) : tx('žiadna po termíne')}
        to={can(company, 'loans.view') ? '/loans' : undefined}
      />
    ),
    'equipment.byStatus': <Ranking title={tx('Technika podľa stavu')} rows={stats.equipment.byStatus.map((row) => ({ ...row, to: gearLink(`/equipment?status=${row.id}`) }))} format={count} empty={tx('Zatiaľ žiadna technika.')} />,
    'loans.mostLent': (
      <Ranking
        title={tx('Najviac požičiavaná technika (posledných 12 mesiacov)')}
        rows={withItemLinks(stats.loans.mostLent)}
        format={daysLabel}
        empty={tx('Zatiaľ sa nič nepožičalo.')}
      />
    ),
    'service.records': <Tile label={tx('Servisné záznamy')} value={String(stats.service.records)} hint={tf('{0} rozpracovaných', stats.service.open)} />,
    'service.hours': <Tile label={tx('Odpracované hodiny')} value={`${formatNumber(stats.service.hours)} h`} />,
    'service.cost': <Tile label={tx('Servisné náklady')} value={money(stats.service.cost)} />,
    'service.byKind': <Ranking title={tx('Záznamy podľa typu')} rows={stats.service.byKind} format={count} empty={tx('Zatiaľ žiadne servisné záznamy.')} />,
    'service.costliest': <Ranking title={tx('Najdrahšia technika na servis')} rows={withItemLinks(stats.service.costliest)} format={money} empty={tx('Žiadne zapísané náklady.')} />,
    'vehicles.count': <Tile label={tx('Aktívne vozidlá')} value={String(stats.vehicles.count)} />,
    'vehicles.due': <Tile label={tx('Termíny na vybavenie')} value={String(stats.vehicles.due)} hint={tx('po termíne alebo do 30 dní')} />,
    'people.rating': (
      <Tile
        label={tx('Hodnotenie od klientov')}
        value={rating.average !== null ? `${formatNumber(rating.average)} ★` : '—'}
        hint={rating.count > 0 ? tf('{0} hodnotení', rating.count) : tx('Po evente pošlite klientovi odkaz na hodnotenie.')}
      />
    ),
    'people.hours': (
      <Ranking title={tf('Odpracované hodiny {0} (eventy, firma, doma)', period)} rows={hours} format={(value) => `${formatNumber(value)} h`} empty={tx('Žiadne zapísané výkazy času.')} />
    ),
    'people.drives': (
      <Ranking
        title={tf('Šoféri – najazdené km {0}', period)}
        rows={driverRanking(drives.data ?? [], year, (drive) => (drive.memberId ? personName(drive.memberId) : drive.driverName.trim())).map((row) => ({ ...row, label: `${row.label} (${row.drives}×)` }))}
        format={(value) => `${formatNumber(value)} km`}
        empty={tx('Zatiaľ žiadne zapísané jazdy (detail eventu → Kto šoféroval).')}
      />
    ),
    'people.cables': (
      <Ranking title={tx('Kto spravil najviac káblov')} rows={cableMakers(equipment.data ?? [])} format={(value) => tf('{0} ks', value)} empty={tx('Pri kábloch zatiaľ nie je zapísané, kto ich vyrobil (Technika → kábel → Kto kábel vyrobil).')} />
    ),
    'people.duties':
      dutyRankings.length === 0 ? (
        <Ranking title={tx('Kto čo robil najviac')} rows={[]} format={count} empty={tx('Činnosti si nastavíte v Nastaveniach → Pripomienky (nakladanie, kontrola hliníka…).')} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {dutyRankings.map(({ type, rows }) => (
            <Ranking key={type.id} title={`${type.name} – ${period}`} rows={rows} format={timesLabel} empty={tx('Zatiaľ nikto.')} />
          ))}
        </div>
      ),
    'vehicles.costs': <Ranking title={tx('Náklady na prevádzku podľa vozidla')} rows={stats.vehicles.costs} format={money} empty={tx('Žiadne zapísané náklady.')} />,
  }
  // Widgety, na ktoré člen nemá oprávnenie, sa ani neponúkajú.
  const allowed = STAT_WIDGETS.filter((widget) => !('needs' in widget) || widget.needs.every((permission) => can(company, permission)))
  const position = (id: StatWidgetId) => order.widgets.indexOf(id)
  const sortedAllowed = [...allowed].sort((a, b) => position(a.id) - position(b.id))
  const allowedIds = new Set<StatWidgetId>(allowed.map((widget) => widget.id))
  const sections = order.sections.map((id) => STAT_SECTIONS.find((section) => section.id === id)!)
  const shown = sortedAllowed.filter((widget) => !hidden.includes(widget.id))

  return (
    <>
      <PageHeader
        title={tx('Štatistiky')}
        description={tx('Prehľad z údajov, ktoré sú v aplikácii zapísané')}
        action={
          <div className="flex flex-wrap justify-end gap-2">
            {can(company, 'report.view') && (
              <LinkButton to="/report" variant="outline">
                <FileChartColumn className="size-4" aria-hidden />{tx('Ročná správa')}</LinkButton>
            )}
            <Button variant="outline" onClick={() => setEditing(!editing)}>
              {editing ? <Check className="size-4" aria-hidden /> : <SlidersHorizontal className="size-4" aria-hidden />}
              {editing ? 'Hotovo' : tx('Upraviť')}
            </Button>
          </div>
        }
      />

      {editing && (
        <section aria-labelledby="stats-edit-heading" className="mb-8 rounded-xl border bg-surface p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="stats-edit-heading" className="font-medium">{tx('Čo chcem vidieť')}</h2>
            <span className="flex gap-3">
              {hidden.length > 0 && (
                <button type="button" className="text-sm text-accent hover:underline" onClick={showAll}>{tx('Zobraziť všetko')}</button>
              )}
              <button type="button" className="text-sm text-accent hover:underline" onClick={() => reorder(DEFAULT_ORDER)}>{tx('Pôvodné poradie')}</button>
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {sections.map((section, sectionIndex) => (
              <fieldset key={section.id} className="rounded-lg border p-3">
                <legend className="flex items-center gap-1 px-1 text-sm font-medium">
                  {tx(section.label)}
                  <MoveButtons
                    label={tx(section.label)}
                    canUp={sectionIndex > 0}
                    canDown={sectionIndex < sections.length - 1}
                    onMove={(direction) => moveSection(section.id, direction)}
                  />
                </legend>
                <div className="flex flex-col gap-1">
                  {sortedAllowed
                    .filter((widget) => widget.section === section.id)
                    .map((widget, index, peers) => (
                      <div key={widget.id} className="flex items-start gap-1">
                        <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2 py-1 text-sm">
                          <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={!hidden.includes(widget.id)} onChange={() => toggle(widget.id)} />
                          {tx(widget.label)}
                        </label>
                        <MoveButtons
                          label={tx(widget.label)}
                          canUp={index > 0}
                          canDown={index < peers.length - 1}
                          onMove={(direction) => moveWidget(widget.id, direction, allowedIds)}
                        />
                      </div>
                    ))}
                </div>
              </fieldset>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{tx('Šípkami zmeníte poradie sekcií aj štatistík v nich. Výber a poradie sa pamätajú v tomto prehliadači a platia len pre vás.')}</p>
        </section>
      )}

      {shown.length === 0 && (
        <div className="rounded-xl border border-dashed bg-surface px-6 py-16 text-center">
          <p className="font-medium">{tx('Všetky štatistiky sú skryté')}</p>
          <button type="button" className="mt-2 text-sm text-accent hover:underline" onClick={showAll}>{tx('Zobraziť všetko')}</button>
        </div>
      )}

      {sections.map((section) => {
        const tiles = shown.filter((widget) => widget.section === section.id && widget.kind === 'tile')
        const rankings = shown.filter((widget) => widget.section === section.id && widget.kind !== 'tile')
        if (tiles.length + rankings.length === 0) return null
        return (
          <Section key={section.id} title={tx(section.label)}>
            {section.id === 'money' && (
              <SelectField label={tx('Rok')} hideLabel className="mb-3 w-40" value={year} onChange={(event) => setYear(event.target.value)}>
                {years.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
                <option value="all">{tx('Všetky roky')}</option>
              </SelectField>
            )}
            {tiles.length > 0 && (
              <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {tiles.map((widget) => (
                  <div key={widget.id} className="contents">
                    {render[widget.id]}
                  </div>
                ))}
              </div>
            )}
            {rankings.length > 0 && (
              <div className={rankings.length > 1 ? 'grid gap-3 lg:grid-cols-2' : undefined}>
                {rankings.map((widget) => (
                  <div key={widget.id} className="contents">
                    {render[widget.id]}
                  </div>
                ))}
              </div>
            )}
          </Section>
        )
      })}
    </>
  )
}
