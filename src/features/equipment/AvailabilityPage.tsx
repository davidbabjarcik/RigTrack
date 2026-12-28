import { useQuery } from '@tanstack/react-query'
import { Search, X } from 'lucide-react'
import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { Field, SelectField } from '@/components/ui/field'
import { useCompany } from '@/features/companies/company-context'
import { useGearPeriodsElsewhere } from '@/features/events/elsewhere'
import { whereBusy } from '@/features/events/model'
import { useEvents } from '@/features/events/useEvents'
import { useLoans } from '@/features/loans/useLoans'
import { piecesInService } from '@/features/service/model'
import { useServiceRecords } from '@/features/service/useServiceRecords'
import { formatDate, todayIso } from '@/lib/format'
import { dateLocale, tf, tx } from '@/lib/i18n'
import { can } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { equipmentKeys, fetchEquipmentList } from './api'
import { busyByDay, dayList } from './availability'
import { EQUIPMENT_KINDS, isGone, KIND_LABELS, plainText, type Equipment, type EquipmentKind } from './model'

const SPANS = [[14, '2 týždne'], [28, '4 týždne'], [56, '8 týždňov']] as const
// Viac riadkov by telefón nezvládol plynulo; hľadanie a druh ich zúžia.
const MAX_ROWS = 150

function dayParts(isoDate: string) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return { weekday: date.toLocaleDateString(dateLocale(), { weekday: 'short' }), label: `${day}. ${month}.`, weekend: date.getDay() === 0 || date.getDay() === 6 }
}

export function AvailabilityPage() {
  const company = useCompany().active!
  const companyId = company.companyId
  const today = todayIso()
  const [from, setFrom] = useState(today)
  const [span, setSpan] = useState<number>(SPANS[0][0])
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<EquipmentKind | ''>('')
  const [onlyBusy, setOnlyBusy] = useState(true)
  const [picked, setPicked] = useState<{ id: string; day: string } | null>(null)

  const days = dayList(from || today, span)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const events = useEvents(companyId)
  const loans = useLoans(companyId)
  const service = useServiceRecords(companyId)
  const elsewhere = useGearPeriodsElsewhere(companyId, days[0], days[days.length - 1])

  const header = <PageHeader title={tx('Dostupnosť techniky')} description={tx('Koľko kusov je voľných v jednotlivé dni.')} />
  if (equipment.isPending || events.isPending || loans.isPending) return <>{header}<LoadingBlock /></>
  if (equipment.isError || events.isError || loans.isError) {
    return <>{header}<ErrorBlock message={tx('Dostupnosť sa nepodarilo načítať.')} onRetry={() => void Promise.all([equipment.refetch(), events.refetch(), loans.refetch()])} /></>
  }

  const inService = piecesInService(service.data ?? [])
  const busy = busyByDay(days, events.data, loans.data, elsewhere.data ?? [], today)
  const query = plainText(search.trim())
  const found = equipment.data
    .filter((item) => !isGone(item.status) && item.status !== 'archived')
    .filter((item) => !kind || item.kind === kind)
    // Hľadanie ukáže aj voľnú techniku.
    .filter((item) => (query ? plainText(`${item.name} ${item.manufacturer} ${item.model}`).includes(query) : !onlyBusy || busy.has(item.id) || inService.has(item.id)))
    .sort((a, b) => a.name.localeCompare(b.name, 'sk'))
  const rows = found.slice(0, MAX_ROWS)
  const kinds = EQUIPMENT_KINDS.filter((value) => equipment.data.some((item) => item.kind === value))
  const freeOn = (item: Equipment, index: number) => item.quantity - (busy.get(item.id)?.[index] ?? 0) - (inService.get(item.id) ?? 0)
  const missing = [
    !can(company, 'events.view') && tx('eventy'),
    !can(company, 'loans.view') && tx('výpožičky'),
    !can(company, 'service.view') && tx('servis'),
  ].filter(Boolean)

  const detail = (item: Equipment, day: string) => {
    const index = days.indexOf(day)
    const { onEvents, onLoans } = whereBusy({ id: '', startsOn: day, endsOn: day }, item.id, events.data, loans.data, today)
    const other = (elsewhere.data ?? []).filter((period) => period.equipmentId === item.id && period.startsOn <= day && period.endsOn >= day).reduce((sum, period) => sum + period.quantity, 0)
    const broken = inService.get(item.id) ?? 0
    return (
      <div className="sticky left-0 flex w-[min(34rem,calc(100vw-3rem))] flex-col gap-1 px-3 py-2 text-left">
        <p className="flex items-start justify-between gap-2 font-medium">
          <span>{tf('{0}: voľných {1} z {2} ks', formatDate(day), freeOn(item, index), item.quantity)}</span>
          <button type="button" onClick={() => setPicked(null)} aria-label={tx('Zavrieť')} className="-mt-1 shrink-0 rounded-lg p-1 text-muted-foreground hover:text-foreground">
            <X className="size-4" aria-hidden />
          </button>
        </p>
        <ul className="flex flex-col gap-1">
          {onEvents.map((row) => (
            <li key={row.id}>
              {row.quantity}{' '}{tx('ks na evente')}{' '}<Link to={`/events/${row.id}`} className="font-medium underline">{row.name}</Link>
            </li>
          ))}
          {onLoans.map((row) => (
            <li key={row.id}>
              {row.quantity}{' '}{row.overdue ? tx('ks nevrátených po termíne') : tx('ks vo výpožičke')}{' '}<Link to={`/loans/${row.id}`} className="font-medium underline">{row.borrower}</Link>
            </li>
          ))}
          {broken > 0 && <li>{broken}{' '}{tx('ks je v servise (neuzavretý záznam)')}</li>}
          {other > 0 && <li>{other}{' '}{tx('ks na evente inej firmy')}</li>}
          {freeOn(item, index) === item.quantity && <li className="text-muted-foreground">{tx('Nič nie je obsadené.')}</li>}
        </ul>
      </div>
    )
  }

  return (
    <>
      {header}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Field label={tx('Od')} type="date" value={from} onChange={(event) => (setPicked(null), setFrom(event.target.value))} />
        <SelectField label={tx('Obdobie')} value={span} onChange={(event) => (setPicked(null), setSpan(Number(event.target.value)))}>
          {SPANS.map(([value, label]) => (
            <option key={value} value={value}>{tx(label)}</option>
          ))}
        </SelectField>
        <SelectField label={tx('Druh')} value={kind} onChange={(event) => setKind(event.target.value as EquipmentKind | '')}>
          <option value="">{tx('Všetko')}</option>
          {kinds.map((value) => (
            <option key={value} value={value}>{tx(KIND_LABELS[value])}</option>
          ))}
        </SelectField>
        <div className="relative">
          <Search className="pointer-events-none absolute top-10 left-3 size-4 text-muted-foreground" aria-hidden />
          <Field label={tx('Hľadať')} type="search" className="[&_input]:pl-9" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
      </div>
      <label className="mb-2 flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-5" checked={onlyBusy} onChange={(event) => setOnlyBusy(event.target.checked)} />
        {tx('Len technika, ktorá je v tomto období obsadená')}
      </label>
      <p className="mb-3 text-sm text-muted-foreground">
        {tx('Číslo je počet voľných kusov. Červené pole znamená, že kusy chýbajú, žlté, že nie je voľný žiadny. Po kliknutí na číslo uvidíte, kde sú.')}
      </p>
      {missing.length > 0 && <p className="mb-3 text-sm text-destructive">{tf('Nezarátané, lebo na to nemáte právo: {0}.', missing.join(', '))}</p>}

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-surface px-4 py-8 text-center text-sm text-muted-foreground">
          {query || !onlyBusy ? tx('Žiadna technika nezodpovedá hľadaniu.') : tx('V tomto období nie je nič obsadené. Zrušte zaškrtnutie a uvidíte všetku techniku.')}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-surface">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 w-40 min-w-40 border-r border-b bg-surface px-3 py-2 text-left font-medium sm:w-64 sm:min-w-64">{tx('Technika')}</th>
                {days.map((day) => {
                  const parts = dayParts(day)
                  return (
                    <th key={day} scope="col" className={cn('min-w-12 border-b px-1 py-2 text-center font-medium whitespace-nowrap', parts.weekend && 'bg-muted', day === today && 'text-accent')}>
                      <span className="block">{parts.weekday}</span>
                      <span className="block">{parts.label}</span>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <Fragment key={item.id}>
                  <tr>
                    <th scope="row" className="sticky left-0 z-10 w-40 max-w-40 border-r border-b bg-surface px-3 py-1.5 text-left font-normal sm:w-64 sm:max-w-64">
                      <Link to={`/equipment/${item.id}`} className="line-clamp-2 font-medium break-words hover:underline">{item.name}</Link>
                      <span className="block text-muted-foreground">{tf('spolu {0} ks', item.quantity)}</span>
                    </th>
                    {days.map((day, index) => {
                      const free = freeOn(item, index)
                      const open = picked?.id === item.id && picked.day === day
                      return (
                        <td key={day} className={cn('border-b p-0.5 text-center', dayParts(day).weekend && 'bg-muted')}>
                          <button
                            type="button"
                            aria-expanded={open}
                            aria-label={tf('{0}, {1}: voľných {2} z {3}', item.name, formatDate(day), free, item.quantity)}
                            onClick={() => setPicked(open ? null : { id: item.id, day })}
                            className={cn(
                              'h-10 w-full min-w-11 rounded-md tabular-nums hover:bg-muted',
                              free < 0 ? 'bg-destructive/20 font-semibold text-destructive' : free === 0 ? 'bg-accent/20 font-semibold text-accent' : free < item.quantity ? 'font-semibold' : 'text-muted-foreground',
                              open && 'ring-2 ring-accent',
                            )}
                          >
                            {free}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                  {picked?.id === item.id && days.includes(picked.day) && (
                    <tr>
                      <td colSpan={days.length + 1} className="border-b bg-muted/40 p-0">{detail(item, picked.day)}</td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {found.length > rows.length && <p className="mt-2 text-sm text-muted-foreground">{tf('Zobrazených {0} z {1} položiek. Zúžte ich hľadaním alebo druhom.', rows.length, found.length)}</p>}
    </>
  )
}
