import { useRef } from 'react'
import { PaperSheet } from '@/components/print/PaperSheet'
import { PrintButton } from '@/components/print/PrintButton'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { fetchIoVersionCount, OUTPUT_KIND_LABELS, useOutputs } from './outputs'
import { useCapsules } from '@/features/capsules/api'
import { useCompany } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { useEvents } from '@/features/events/useEvents'
import { formatDate } from '@/lib/format'
import { AddToPrintButton } from '@/features/print/AddToPrintButton'
import { useClearPrinted } from '@/features/print/api'
import { usePatch } from './api'
import { describeSource, patchSummary, STAND_LABELS } from './model'
import { consoleSetupKeys, fetchConsoleSetup } from './consoleSetupApi'
import { patchSheet } from './x32PatchSheet'
import { X32WiringSvg } from './X32WiringSvg'
import { inSlovak } from '@/lib/i18n'

// Tlačí sa z prehliadača (Tlačiť → Uložiť ako PDF), vždy čierna na bielom.
const PRINT_CSS = `
@page { size: A4; margin: 12mm; @top-left { content: ""; } @top-center { content: ""; } @top-right { content: ""; } @bottom-left { content: ""; } @bottom-center { content: ""; } @bottom-right { content: ""; } }
@media print { html, body { background: #fff !important; } }
`

/** Patch list eventu na A4 – na tlač alebo PDF. */
export function PatchPrintPage() {
  const sheet = useRef<HTMLDivElement>(null)
  const { id = '' } = useParams()
  const company = useCompany().active!
  const companyId = company.companyId
  const clearPrinted = useClearPrinted(companyId)
  const printedNow = () => clearPrinted([{ kind: 'event', targetId: id, label: 'patch' }])
  const events = useEvents(companyId)
  const patch = usePatch(companyId, id)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const capsules = useCapsules(companyId)
  const outputs = useOutputs(companyId, id)
  const consoleSetup = useQuery({ queryKey: consoleSetupKeys.ofEvent(companyId, id), queryFn: () => fetchConsoleSetup(companyId, id), retry: false })
  const versions = useQuery({ queryKey: ['company', companyId, 'events', id, 'io-versions'], queryFn: () => fetchIoVersionCount(companyId, id) })

  if (events.isPending || patch.isPending) return <LoadingBlock />
  const event = events.data?.find((item) => item.id === id)
  if (!event || patch.isError) return <ErrorBlock message="Patch list sa nepodarilo načítať." />

  const equipmentName = (equipmentId: string) => equipment.data?.find((item) => item.id === equipmentId)?.name
  const capsuleName = (capsuleId: string) => {
    const capsule = capsules.data?.find((item) => item.id === capsuleId)
    return capsule ? [capsule.manufacturer, capsule.name].filter(Boolean).join(' ') : undefined
  }
  const summary = inSlovak(() => patchSummary(patch.data, equipmentName, capsuleName))
  // Zostava pultu (Zostava pultu pri input liste): nákres zapojenia a čo je v ktorej zásuvke.
  const setup = consoleSetup.data?.setup ?? null
  const devices = setup ? patchSheet(patch.data, outputs.data ?? [], setup) : []

  return (
    <div className="min-h-dvh bg-muted p-2 text-black sm:p-6 print:bg-white print:p-0">
      <style>{PRINT_CSS}</style>
      <div className="mb-4 flex items-center justify-between gap-3 print:hidden">
        <Link to={`/events/${id}`} className="inline-flex items-center gap-1 text-sm text-neutral-600 hover:text-black">
          <ArrowLeft className="size-4" aria-hidden />
          Späť na event
        </Link>
        <div className="flex gap-2">
        <AddToPrintButton light companyId={companyId} kind="event" targetIds={[id]} label="patch" />
        <PrintButton onPrinted={printedNow} sheet={sheet} fileName={`patch-${event.name}`} marginMm={12} />
        </div>
      </div>
      <PaperSheet sheetRef={sheet} marginMm={12}>
      <header className="mb-4 border-b border-neutral-400 pb-2">
        <h1 className="text-xl font-bold">Input list – {event.name}</h1>
        <p className="text-sm text-neutral-700">
          {[event.startsOn === event.endsOn ? formatDate(event.startsOn) : `${formatDate(event.startsOn)} – ${formatDate(event.endsOn)}`, event.venue, company.companyName, versions.data ? `verzia ${versions.data}` : ''].filter(Boolean).join(' · ')}
        </p>
      </header>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b-2 border-black text-left">
            <th className="w-10 py-1 pr-2">Ch</th>
            <th className="py-1 pr-2">Čo</th>
            <th className="py-1 pr-2">Stagebox</th>
            <th className="py-1 pr-2">Zdroj</th>
            <th className="py-1 pr-2">Stojan</th>
            <th className="py-1 pr-2">48V</th>
            <th className="py-1 pr-2">Insert</th>
            <th className="py-1">Poznámka</th>
          </tr>
        </thead>
        <tbody>
          {patch.data.map((line) => (
            <tr key={line.id} className="border-b border-neutral-300 align-top">
              <td className="py-1 pr-2 font-mono font-bold">{line.channel}</td>
              <td className="py-1 pr-2 font-medium">{line.name}</td>
              <td className="py-1 pr-2 font-mono">{[line.stagebox, line.stageboxInput].filter((value) => value !== null && value !== '').join(' / ')}</td>
              <td className="py-1 pr-2">{inSlovak(() => describeSource(line, equipmentName, capsuleName))}</td>
              <td className="py-1 pr-2">{line.stand ? STAND_LABELS[line.stand] : ''}</td>
              <td className="py-1 pr-2">{line.phantom ? '✓' : ''}</td>
              <td className="py-1 pr-2">{line.insertNote}</td>
              <td className="py-1">{line.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {(outputs.data ?? []).length > 0 && (
        <section className="mt-5 break-inside-avoid">
          <h2 className="mb-1 text-base font-bold">Výstupy</h2>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-black text-left">
                <th className="w-10 py-1 pr-2">Out</th>
                <th className="py-1 pr-2">Čo</th>
                <th className="py-1 pr-2">Druh</th>
                <th className="py-1 pr-2">Mix</th>
                <th className="py-1 pr-2">Cieľ</th>
                <th className="py-1">Poznámka</th>
              </tr>
            </thead>
            <tbody>
              {(outputs.data ?? []).map((output) => (
                <tr key={output.id} className="border-b border-neutral-300 align-top">
                  <td className="py-1 pr-2 font-mono font-bold">{output.number}</td>
                  <td className="py-1 pr-2 font-medium">{output.name}{output.stereo ? ' (stereo)' : ''}</td>
                  <td className="py-1 pr-2">{OUTPUT_KIND_LABELS[output.kind]}</td>
                  <td className="py-1 pr-2">{output.mix}</td>
                  <td className="py-1 pr-2 font-mono">{output.destination}</td>
                  <td className="py-1">{[output.equipmentId && equipmentName(output.equipmentId), output.note].filter(Boolean).join(' · ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {summary.items.length > 0 && (
        <section className="mt-5 break-inside-avoid">
          <h2 className="text-xs font-semibold tracking-wide text-neutral-600 uppercase">Na prípravu</h2>
          <ul className="mt-1 columns-2 text-sm">
            {summary.items.map(([name, count]) => (
              <li key={name}>
                {count}× {name}
              </li>
            ))}
            {summary.phantom > 0 && <li>Phantom 48 V: {summary.phantom} kanálov</li>}
            {summary.stageboxes.length > 0 && <li>Stageboxy: {summary.stageboxes.join(', ')}</li>}
          </ul>
        </section>
      )}
      {setup && (
        <section className="mt-5 break-before-page">
          <h2 className="mb-2 text-base font-bold">Zapojenie pultu a stageboxov</h2>
          <X32WiringSvg devices={devices} ultranet={setup.ultranet} />
          <div className="mt-3 grid grid-cols-2 gap-4">
            {devices.map((device) => (
              <div key={device.port} className="break-inside-avoid">
                <h3 className="text-sm font-bold">{device.title}</h3>
                <p className="mb-1 text-xs text-neutral-600">{device.model}</p>
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b-2 border-black text-left">
                      <th className="w-10 py-0.5 pr-2">In</th>
                      <th className="w-10 py-0.5 pr-2">Ch</th>
                      <th className="py-0.5">Čo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {device.inputs.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-0.5 text-neutral-500">Žiadny vstup z input listu</td>
                      </tr>
                    )}
                    {device.inputs.map((input) => (
                      <tr key={`${input.n}-${input.channel}`} className="border-b border-neutral-300">
                        <td className="py-0.5 pr-2 font-mono font-bold">{input.n}</td>
                        <td className="py-0.5 pr-2 font-mono">{input.channel}</td>
                        <td className="py-0.5">{input.name}{input.phantom ? ' · 48V' : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {device.outputs.length > 0 && (
                  <table className="mt-2 w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b-2 border-black text-left">
                        <th className="w-10 py-0.5 pr-2">Out</th>
                        <th className="py-0.5 pr-2">Čo</th>
                        <th className="py-0.5">Mix</th>
                      </tr>
                    </thead>
                    <tbody>
                      {device.outputs.map((output) => (
                        <tr key={output.n} className="border-b border-neutral-300">
                          <td className="py-0.5 pr-2 font-mono font-bold">{output.n}</td>
                          <td className="py-0.5 pr-2">{output.name}</td>
                          <td className="py-0.5">{output.mix}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
      </PaperSheet>
    </div>
  )
}
