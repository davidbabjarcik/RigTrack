import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PaperSheet } from '@/components/print/PaperSheet'
import { PrintButton } from '@/components/print/PrintButton'
import { useCompany } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { formatDate } from '@/lib/format'
import { DISTRO_INFO, distroDescription, distroLabels, type DistroLabel, type DistroOptions, type Phase } from './distroLabels'
import { zoneLoads } from './powerPlan'
import { usePowerPlan } from './powerPlanApi'
import { useEvents } from './useEvents'
import { inSlovak } from '@/lib/i18n'

const PRINT_CSS = `
@page { size: A4; margin: 10mm; @top-left { content: ""; } @top-center { content: ""; } @top-right { content: ""; } @bottom-left { content: ""; } @bottom-center { content: ""; } @bottom-right { content: ""; } }
@media print { html, body { background: #fff !important; } }
`

// Farby fáz podľa vodičov (hnedá, čierna, sivá).
const PHASE_COLORS: Record<Phase, string> = { 1: '#8b4513', 2: '#111111', 3: '#6b7280' }
const barColor = (percent: number) => (percent > 100 ? '#dc2626' : percent > 80 ? '#d97706' : '#16a34a')
const amps = (value: number) => value.toLocaleString('sk-SK', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

function PhaseBadge({ phase }: { phase: Phase }) {
  return (
    <span className="inline-block rounded px-1 text-[10px] leading-4 font-bold text-white" style={{ backgroundColor: PHASE_COLORS[phase] }}>
      L{phase}
    </span>
  )
}

function Bar({ percent }: { percent: number }) {
  return (
    <span className="block h-2 w-full overflow-hidden rounded-sm border border-neutral-400 bg-neutral-100">
      <span className="block h-full" style={{ width: `${Math.min(100, percent)}%`, backgroundColor: barColor(percent) }} />
    </span>
  )
}

/** Jeden štítok: hlavička s fázami, pod ňou okruhy so svetlami (ako sa nalepí na rozvádzač alebo kábel). */
function Label({ label, zone, event, options }: { label: DistroLabel; zone: string; event: string; options: DistroOptions }) {
  const info = DISTRO_INFO[label.kind]
  return (
    <article className="break-inside-avoid rounded-lg border-2 border-dashed border-neutral-400 p-3" aria-label={`Štítok ${label.title}`}>
      <header className="flex flex-wrap items-baseline gap-x-3 border-b border-black pb-1">
        <h2 className="text-xl font-extrabold">{label.title}</h2>
        <span className="text-xs text-neutral-700">{inSlovak(() => distroDescription(label.kind, options))}</span>
        <span className="ml-auto text-[10px] text-neutral-600">
          {zone} · {event}
        </span>
      </header>
      <div className="mt-1.5 grid grid-cols-3 gap-3">
        {label.phases.map((phase) => (
          <div key={phase.phase} className="flex items-center gap-1.5 text-[11px]">
            <PhaseBadge phase={phase.phase} />
            <Bar percent={phase.percent} />
            <span className="font-semibold whitespace-nowrap tabular-nums">{phase.percent} %</span>
          </div>
        ))}
      </div>
      <p className="mt-0.5 flex flex-wrap justify-between gap-x-3 text-[11px]">
        <span>
          Spolu <strong>{(label.totalW / 1000).toLocaleString('sk-SK', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kW</strong> · najviac na fáze L{label.maxPhase.phase}:{' '}
          <strong>
            {amps(label.maxPhase.loadA)} A ({label.maxPhase.percent} %)
          </strong>
        </span>
        <span className="text-neutral-600">{label.phases[0].capacityA} A / fáza</span>
      </p>
      <div className="mt-1 grid divide-x divide-neutral-400 border-t border-neutral-400" style={{ gridTemplateColumns: `repeat(${label.circuits.length}, minmax(0, 1fr))` }}>
        {label.circuits.map((circuit) => (
          <section key={circuit.n} className="min-h-24 px-1.5 pt-1" aria-label={`Okruh ${circuit.n}`}>
            <div className="flex items-center gap-1">
              <span className={circuit.items.length ? 'text-lg font-extrabold' : 'text-lg font-extrabold text-neutral-400'}>{info.threePhaseOutlet ? '' : circuit.n}</span>
              <PhaseBadge phase={circuit.phase} />
              <span className="ml-auto text-xs font-semibold tabular-nums">{circuit.items.length ? `${circuit.percent} %` : '–'}</span>
            </div>
            <Bar percent={circuit.percent} />
            <p className="text-right text-[10px] text-neutral-600 tabular-nums">
              {amps(circuit.loadA)} / {circuit.capacityA} A
            </p>
            <ul className="mt-0.5 text-xs leading-tight">
              {circuit.items.length === 0 && <li className="text-neutral-500">voľný</li>}
              {circuit.items.map((item) => (
                <li key={item.name}>
                  <span className="font-semibold">{item.count}×</span> {item.name}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </article>
  )
}

/** Rozpisky rozvodu elektriny k miestam eventu – štítky na rozvádzače a Socapexy, tlač alebo PDF. */
export function PowerLabelsPage() {
  const sheet = useRef<HTMLDivElement>(null)
  const { id = '' } = useParams()
  const company = useCompany().active!
  const companyId = company.companyId
  const events = useEvents(companyId)
  const plan = usePowerPlan(companyId, id)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })

  if (events.isPending || plan.isPending || equipment.isPending) return <LoadingBlock />
  const event = events.data?.find((item) => item.id === id)
  if (!event || plan.isError || equipment.isError) return <ErrorBlock message="Rozpisky sa nepodarilo načítať." />

  const when = event.startsOn === event.endsOn ? formatDate(event.startsOn) : `${formatDate(event.startsOn)} – ${formatDate(event.endsOn)}`
  const zones = inSlovak(() => plan.data.zones.filter((zone) => zone.distro).map((zone) => ({ zone, options: { feedAmps: zone.distroFeed, outlets: zone.distroOutlets }, result: distroLabels(zoneLoads(zone, equipment.data).loads, zone.distro!, zone.distroName ?? '', { feedAmps: zone.distroFeed, outlets: zone.distroOutlets }) })))

  return (
    <div className="min-h-dvh bg-muted p-2 text-black sm:p-6 print:bg-white print:p-0">
      <style>{PRINT_CSS}</style>
      <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
        <Link to={`/events/${id}`} className="inline-flex items-center gap-1 text-sm text-neutral-600 hover:text-black">
          <ArrowLeft className="size-4" aria-hidden />
          Späť na event
        </Link>
        <PrintButton sheet={sheet} fileName={`rozpisky-${event.name}`} marginMm={10} />
      </div>
      <PaperSheet sheetRef={sheet} marginMm={10}>
        <header className="mb-3 border-b border-neutral-400 pb-1">
          <h1 className="text-lg font-bold">Rozpisky rozvodu – {event.name}</h1>
          <p className="text-xs text-neutral-700">{[when, event.venue].filter(Boolean).join(' · ')}</p>
        </header>
        {zones.length === 0 && <p className="text-sm">Pri miestach v Elektrike nie je zvolený rozvod pre rozpisky.</p>}
        <div className="flex flex-col gap-3">
          {zones.map(({ zone, options, result }) => (
            <div key={zone.id} className="flex flex-col gap-3">
              {result.labels.map((label) => (
                <Label key={label.number} label={label} zone={zone.name} event={event.name} options={options} />
              ))}
              {result.labels.length === 0 && <p className="text-sm">{zone.name}: zatiaľ nič na rozvod.</p>}
              {result.tooBig.length > 0 && <p className="text-sm font-medium text-red-700">{zone.name} – nezmestí sa do jedného okruhu: {result.tooBig.join(', ')}</p>}
              {result.dimmed.length > 0 && <p className="text-xs text-neutral-600">{zone.name} – cez externý dimmer: {result.dimmed.join(', ')}</p>}
            </div>
          ))}
        </div>
      </PaperSheet>
    </div>
  )
}
