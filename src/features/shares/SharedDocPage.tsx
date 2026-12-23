import { useQuery } from '@tanstack/react-query'
import { Printer } from 'lucide-react'
import type { ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { fetchLogoForDisplay, type LogoStyle } from '@/features/companies/branding'
import { logoClasses } from '@/features/companies/logoStyle'
import { CHANNEL_COLOR_CSS, PATCH_SOURCE_LABELS, STAND_LABELS, type ChannelColor, type PatchSource, type Stand } from '@/features/patch/model'
import { OUTPUT_KIND_LABELS, type OutputKind } from '@/features/patch/outputs'
import { CABLE_COLORS, CABLE_LABELS, CABLES, cableSummary as rackCableSummary, portLabelFromId, summaryText } from '@/features/racks/links'
import { ACCESSORY_LABELS, RACK_TYPE_LABELS, type Accessory, type RackType } from '@/features/racks/model'
import { formatDate, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { channelLegend, KIND_INFO } from '@/features/stageplot/model'
import { StagePlotSvg } from '@/features/stageplot/StagePlotSvg'
import { analyze, formatMhz, RF_KIND_LABELS, toKhz, tvChannelOf } from '@/features/rfplan/rf'
import { Spectrum } from '@/features/rfplan/Spectrum'
import { SCHEDULE_KIND_LABELS, type ScheduleKind } from '@/features/schedule/model'
import { routeLength } from '@/features/siteplan/geo'
import { MapCanvas } from '@/features/siteplan/MapCanvas'
import { MARKER_LABELS, ROUTE_LABELS } from '@/features/siteplan/model'
import { cableSummary } from '@/features/synoptic/model'
import { SynopticSvg } from '@/features/synoptic/SynopticSvg'
import { LOAD_FILLS } from '@/features/loading/fills'
import { LoadDiagram } from '@/features/loading/LoadDiagram'
import { LoadDiagramSide } from '@/features/loading/LoadDiagramSide'
import { describePlace } from '@/features/loading/model'
import { ObstacleLegend } from '@/features/loading/ObstacleLegend'
import { sharedSpace, type SharedLoading } from '@/features/loading/share'
import { changedKeys, fetchSharedDoc, removedRows, type SharedInput, type SharedIoList, type SharedOutput, type SharedRack, type SharedSlot, type SharedRfPlan, type SharedSchedule, type SharedScheduleItem, type SharedSitePlan, type SharedStagePlot, type SharedSynoptic } from './api'
import { tf, tx } from '@/lib/i18n'

const LOGO_STYLES: LogoStyle[] = ['auto', 'original', 'plate', 'white', 'black']
const changedRow = 'bg-amber-100 dark:bg-amber-950'

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted text-xs text-muted-foreground">
          <tr>
            {head.map((title) => (
              <th key={title} className="px-2 py-1.5 font-medium whitespace-nowrap">{tx(title)}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

function Removed({ items }: { items: string[] }) {
  if (items.length === 0) return null
  return <p className="mt-1 text-sm text-muted-foreground">{tx('Odstránené od vašej poslednej návštevy:')}{' '}<span className="line-through">{items.join(', ')}</span></p>
}

function IoList({ data, previous, names }: { data: SharedIoList; previous: SharedIoList | null; names: Record<string, string> }) {
  const inputKey = (row: SharedInput) => String(row.channel)
  const outputKey = (row: SharedOutput) => String(row.number)
  const changedIn = changedKeys(data.inputs, previous?.inputs, inputKey)
  const changedOut = changedKeys(data.outputs, previous?.outputs, outputKey)
  const inputs = [...data.inputs].sort((a, b) => a.channel - b.channel)
  const outputs = [...data.outputs].sort((a, b) => a.number - b.number)
  return (
    <>
      <section>
        <h2 className="mb-2 font-semibold">Input list ({inputs.length})</h2>
        <Table head={['Kanál', 'Názov', 'Mikrofón / DI', 'Stagebox', '48 V', 'Insert', 'Stojan', 'Poznámka']}>
          {inputs.map((row) => (
            <tr key={row.channel} className={cn('border-t', changedIn.has(inputKey(row)) && changedRow)}>
              <td className="px-2 py-1 font-mono font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  {row.color && <span className="size-2.5 rounded-full" style={{ background: CHANNEL_COLOR_CSS[row.color as ChannelColor] }} aria-hidden />}
                  {row.channel}
                </span>
              </td>
              <td className="px-2 py-1">{row.name}</td>
              <td className="px-2 py-1">{(row.equipment_id && names[row.equipment_id]) || row.mic_text || tx(PATCH_SOURCE_LABELS[row.source as PatchSource]) || ''}</td>
              <td className="px-2 py-1 font-mono">{[row.stagebox, row.stagebox_input].filter((value) => value !== null && value !== '').join('-')}</td>
              <td className="px-2 py-1 whitespace-nowrap">{row.phantom ? '48 V' : ''}</td>
              <td className="px-2 py-1">{row.insert_note}</td>
              <td className="px-2 py-1">{row.stand ? tx(STAND_LABELS[row.stand as Stand]) : ''}</td>
              <td className="px-2 py-1 text-muted-foreground">{row.note}</td>
            </tr>
          ))}
        </Table>
        <Removed items={removedRows(data.inputs, previous?.inputs, inputKey).map((row) => `${row.channel} ${row.name}`)} />
      </section>
      {(outputs.length > 0 || (previous?.outputs.length ?? 0) > 0) && (
        <section>
          <h2 className="mb-2 font-semibold">{tx('Výstupy')} ({outputs.length})</h2>
          <Table head={['Výstup', 'Názov', 'Druh', 'Mix', 'Cieľ', 'Technika', 'Poznámka']}>
            {outputs.map((row) => (
              <tr key={row.number} className={cn('border-t', changedOut.has(outputKey(row)) && changedRow)}>
                <td className="px-2 py-1 font-mono font-semibold">{row.number}</td>
                <td className="px-2 py-1">{row.name}</td>
                <td className="px-2 py-1">{[tx(OUTPUT_KIND_LABELS[row.kind as OutputKind]) ?? row.kind, row.stereo && 'stereo'].filter(Boolean).join(' · ')}</td>
                <td className="px-2 py-1">{row.mix}</td>
                <td className="px-2 py-1 font-mono whitespace-nowrap">{row.destination}</td>
                <td className="px-2 py-1">{row.equipment_id ? names[row.equipment_id] : ''}</td>
                <td className="px-2 py-1 text-muted-foreground">{row.note}</td>
              </tr>
            ))}
          </Table>
          <Removed items={removedRows(data.outputs, previous?.outputs, outputKey).map((row) => `${row.number} ${row.name}`)} />
        </section>
      )}
    </>
  )
}

function Rack({ data, previous, names }: { data: SharedRack; previous: SharedRack | null; names: Record<string, string> }) {
  const key = (slot: SharedSlot) => `${slot.side}|${slot.bottom_u}|${slot.col}`
  const changed = changedKeys(data.slots, previous?.slots, key)
  const label = (slot: SharedSlot) =>
    [(slot.equipment_id && names[slot.equipment_id]) || (slot.catalog_id && names[slot.catalog_id]) || (slot.accessory && tx(ACCESSORY_LABELS[slot.accessory as Accessory])) || '', slot.label].filter(Boolean).join(' – ') || '—'
  const units = (slot: SharedSlot) => (slot.height_u > 1 ? `U${slot.bottom_u}–${slot.bottom_u + slot.height_u - 1}` : `U${slot.bottom_u}`)
  const slots = [...data.slots].sort((a, b) => (a.side === b.side ? b.bottom_u - a.bottom_u || a.col - b.col : a.side === 'front' ? -1 : 1))
  const kg = data.slots.reduce((sum, slot) => sum + (Number(slot.weight_kg) || 0), 0)
  const watts = data.slots.reduce((sum, slot) => sum + (slot.power_w ?? 0), 0)
  return (
    <section>
      <p className="mb-2 text-sm text-muted-foreground">
        {[`${data.rack.units} U`, tx(RACK_TYPE_LABELS[data.rack.rack_type as RackType]), data.rack.depth_mm && tf('hĺbka {0} mm', data.rack.depth_mm), kg > 0 && tf('zariadenia {0} kg', kg.toLocaleString('sk-SK')), watts > 0 && `${watts} W`].filter(Boolean).join(' · ')}
      </p>
      <Table head={['Pozícia', 'Strana', 'Zariadenie', 'kg', 'W']}>
        {slots.map((slot) => (
          <tr key={key(slot)} className={cn('border-t', changed.has(key(slot)) && changedRow)}>
            <td className="px-2 py-1 font-mono">{units(slot)}</td>
            <td className="px-2 py-1">{slot.side === 'front' ? tx('predok') : tx('zadok')}</td>
            <td className="px-2 py-1">{label(slot)}</td>
            <td className="px-2 py-1">{slot.weight_kg ?? ''}</td>
            <td className="px-2 py-1">{slot.power_w ?? ''}</td>
          </tr>
        ))}
      </Table>
      <Removed items={removedRows(data.slots, previous?.slots, key).map((slot) => `${units(slot)} ${label(slot)}`)} />
      <RackCables data={data} label={label} units={units} />
      {data.rack.note && <p className="mt-2 text-sm whitespace-pre-line">{data.rack.note}</p>}
    </section>
  )
}

/** Káble zdieľaného racku: odkiaľ, kam, typ a dĺžka, súhrn na balenie. */
function RackCables({ data, label, units }: { data: SharedRack; label: (slot: SharedSlot) => string; units: (slot: SharedSlot) => string }) {
  const links = (data.links ?? []).map((link) => ({ ...link, cable: CABLES.includes(link.cable) ? link.cable : ('other' as const), lengthM: link.lengthM === null || link.lengthM === undefined ? null : Number(link.lengthM) }))
  if (links.length === 0) return null
  const end = (index: number, port: string) => {
    const slot = data.slots[index - 1]
    return slot ? `${units(slot)} ${label(slot)} · ${portLabelFromId(port, slot.accessory)}` : '?'
  }
  const length = (value: number | null) => (value !== null ? `${String(value).replace('.', ',')} m` : '')
  return (
    <section className="mt-4">
      <h2 className="mb-1 font-semibold">{tx('Káble')} ({links.length})</h2>
      <p className="mb-2 text-sm text-muted-foreground">{rackCableSummary(links).map((row) => summaryText(row, tx)).join(' · ')}</p>
      <Table head={['Odkiaľ', 'Kam', 'Kábel', 'Dĺžka', 'Popis']}>
        {links.map((link, index) => (
          <tr key={index} className="border-t">
            <td className="px-2 py-1">{end(link.from, link.fromPort)}</td>
            <td className="px-2 py-1">{end(link.to, link.toPort)}</td>
            <td className="px-2 py-1 whitespace-nowrap">
              <span className="mr-1.5 inline-block size-2.5 rounded-full align-middle" style={{ background: CABLE_COLORS[link.cable] }} aria-hidden />
              {tx(CABLE_LABELS[link.cable])}
            </td>
            <td className="px-2 py-1 whitespace-nowrap">{length(link.lengthM)}</td>
            <td className="px-2 py-1 text-muted-foreground">{link.label}</td>
          </tr>
        ))}
      </Table>
    </section>
  )
}

function StagePlot({ data, previous }: { data: SharedStagePlot; previous: SharedStagePlot | null }) {
  const channelName = (channel: number) => data.inputs.find((row) => row.channel === channel)?.name
  const changed = changedKeys(data.items, previous?.items, (item) => item.id)
  const removed = removedRows(data.items, previous?.items, (item) => item.id)
  const legend = channelLegend(data.items, channelName)
  return (
    <section className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{tf('Pódium {0} × {1} m · pohľad zhora, publikum dole · mriežka 1 m', Number(data.plot.width_m).toLocaleString('sk-SK'), Number(data.plot.depth_m).toLocaleString('sk-SK'))}</p>
      <div className="rounded-xl border bg-white p-2 text-black">
        <StagePlotSvg widthM={Number(data.plot.width_m)} depthM={Number(data.plot.depth_m)} items={data.items} channelName={channelName} className="h-auto w-full" />
      </div>
      {previous && (changed.size > 0 || removed.length > 0) && (
        <p className="text-sm text-amber-900 dark:text-amber-200">
          {[changed.size > 0 && tf('Zmenené alebo nové položky: {0}', data.items.filter((item) => changed.has(item.id)).map((item) => item.label || tx(KIND_INFO[item.kind]?.label)).join(', ')), removed.length > 0 && tf('Odstránené: {0}', removed.map((item) => item.label || tx(KIND_INFO[item.kind]?.label)).join(', '))].filter(Boolean).join(' · ')}
        </p>
      )}
      {legend.length > 0 && (
        <Table head={['Kanál', 'Názov', 'Na pódiu']}>
          {legend.map((row, index) => (
            <tr key={index} className="border-t">
              <td className="px-2 py-1 font-mono font-semibold">{row.channel}</td>
              <td className="px-2 py-1">{row.name}</td>
              <td className="px-2 py-1">{[tx(row.kind), row.label].filter(Boolean).join(' – ')}</td>
            </tr>
          ))}
        </Table>
      )}
      {data.plot.note && <p className="text-sm whitespace-pre-line">{data.plot.note}</p>}
    </section>
  )
}

function Synoptic({ data, previous, names }: { data: SharedSynoptic; previous: SharedSynoptic | null; names: Record<string, string> }) {
  const summary = cableSummary(data.links)
  const changed = previous ? changedKeys(data.links, previous.links, (link) => link.id).size + changedKeys(data.nodes, previous.nodes, (node) => node.id).size : 0
  return (
    <section className="flex flex-col gap-3">
      <div className="overflow-auto rounded-xl border bg-white p-2 text-black">
        <SynopticSvg nodes={data.nodes} links={data.links} names={names} className="h-auto w-full min-w-[40rem]" />
      </div>
      {previous && changed > 0 && <p className="text-sm text-amber-900 dark:text-amber-200">{tf('Zmenené alebo nové uzly a prepojenia: {0}', changed)}</p>}
      {summary.length > 0 && (
        <Table head={['Kábel', 'Kusov', 'Spolu metrov']}>
          {summary.map((row) => (
            <tr key={row.cable} className="border-t">
              <td className="px-2 py-1">{row.cable}</td>
              <td className="px-2 py-1">{row.pieces}</td>
              <td className="px-2 py-1">{[row.meters ? row.meters.toLocaleString('sk-SK') : '', row.missing ? tf('({0}× bez dĺžky)', row.missing) : ''].filter(Boolean).join(' ')}</td>
            </tr>
          ))}
        </Table>
      )}
      {data.note && <p className="text-sm whitespace-pre-line">{data.note}</p>}
    </section>
  )
}

function RfPlan({ data, previous, names }: { data: SharedRfPlan; previous: SharedRfPlan | null; names: Record<string, string> }) {
  const channels = data.channels.map((channel) => ({ ...channel, min_mhz: Number(channel.min_mhz), max_mhz: Number(channel.max_mhz), freq_mhz: channel.freq_mhz === null ? null : Number(channel.freq_mhz) }))
  const issues = analyze(channels, data.settings, data.excluded_tv)
  const changed = changedKeys(data.channels, previous?.channels, (channel) => channel.id)
  const sorted = [...channels].sort((a, b) => (a.freq_mhz ?? 1e9) - (b.freq_mhz ?? 1e9))
  return (
    <section className="flex flex-col gap-3">
      {data.place && <p className="text-sm text-muted-foreground">{tf('Miesto: {0}', data.place)}</p>}
      <div className="rounded-xl border bg-white p-2 text-black">
        <Spectrum channels={channels} settings={data.settings} excludedTv={data.excluded_tv} className="h-auto w-full" />
      </div>
      <p className="text-sm text-muted-foreground">{tf('Odstup {0} kHz · IM 3. rádu ±{1} kHz{2} · vylúčené TV kanály: {3}', data.settings.spacing_khz, data.settings.imd3_khz, data.settings.fifth ? tf(' · IM 5. rádu ±{0} kHz', data.settings.imd5_khz) : '', data.excluded_tv.join(', ') || tx('žiadne'))}</p>
      <Table head={['Frekvencia (MHz)', 'Kanál', 'Druh', 'TV', 'Pásmo', 'Stav']}>
        {sorted.map((channel) => {
          const khz = channel.freq_mhz === null ? null : toKhz(channel.freq_mhz)
          const list = (issues.get(channel.id) ?? []).filter((issue) => issue.kind !== 'missing')
          return (
            <tr key={channel.id} className={cn('border-t', changed.has(channel.id) && changedRow)}>
              <td className="px-2 py-1 font-mono font-semibold">{khz === null ? '—' : formatMhz(khz)}</td>
              <td className="px-2 py-1">{channel.name}</td>
              <td className="px-2 py-1">{[tx(RF_KIND_LABELS[channel.kind]), channel.equipment_id ? names[channel.equipment_id] : ''].filter(Boolean).join(' · ')}</td>
              <td className="px-2 py-1">{khz === null ? '' : (tvChannelOf(khz) ?? '')}</td>
              <td className="px-2 py-1 whitespace-nowrap">{`${channel.min_mhz}–${channel.max_mhz}`}</td>
              <td className={cn('px-2 py-1 text-xs', list.length > 0 && 'text-destructive')}>{list.length > 0 ? list.map((issue) => issue.text).join('; ') : 'OK'}</td>
            </tr>
          )
        })}
      </Table>
      {data.note && <p className="text-sm whitespace-pre-line">{data.note}</p>}
    </section>
  )
}

function SitePlan({ data, names }: { data: SharedSitePlan; names: Record<string, string> }) {
  const view = { lat: Number(data.view.lat), lon: Number(data.view.lon), zoom: Number(data.view.zoom) }
  const markers = data.markers.map((marker) => ({ ...marker, lat: Number(marker.lat), lon: Number(marker.lon) }))
  const routes = data.routes.map((route) => ({ ...route, points: route.points.map(([lat, lon]) => [Number(lat), Number(lon)] as [number, number]) }))
  return (
    <section className="flex flex-col gap-3">
      <MapCanvas view={view} markers={markers} routes={routes} height={460} />
      {routes.length > 0 && (
        <Table head={['Trasa', 'Druh', 'Dĺžka s rezervou', 'Kábel']}>
          {routes.map((route) => (
            <tr key={route.id} className="border-t">
              <td className="px-2 py-1">{route.label || '—'}</td>
              <td className="px-2 py-1">{tx(ROUTE_LABELS[route.kind])}</td>
              <td className="px-2 py-1">{`${routeLength(route.points, route.slack_pct).withSlack} m`}</td>
              <td className="px-2 py-1">{route.equipment_id ? (names[route.equipment_id] ?? '') : ''}</td>
            </tr>
          ))}
        </Table>
      )}
      {markers.length > 0 && <p className="text-sm text-muted-foreground">{markers.map((marker) => marker.label || tx(MARKER_LABELS[marker.kind])).join(' · ')}</p>}
      {data.note && <p className="text-sm whitespace-pre-line">{data.note}</p>}
    </section>
  )
}

function Schedule({ data, previous }: { data: SharedSchedule; previous: SharedSchedule | null }) {
  const key = (item: SharedScheduleItem) => item.id
  const changed = changedKeys(data.items, previous?.items, key)
  const removed = removedRows(data.items, previous?.items, key)
  const days = new Map<string, Map<string, SharedScheduleItem[]>>()
  for (const item of [...data.items].sort((a, b) => a.day.localeCompare(b.day) || a.starts_at.localeCompare(b.starts_at))) {
    const stages = days.get(item.day) ?? new Map<string, SharedScheduleItem[]>()
    stages.set(item.stage, [...(stages.get(item.stage) ?? []), item])
    days.set(item.day, stages)
  }
  return (
    <section className="flex flex-col gap-4">
      {[...days].map(([day, stages]) => (
        <div key={day}>
          <h2 className="mb-2 font-semibold">{formatDate(day)}</h2>
          <div className={cn('grid gap-3', stages.size > 1 && 'md:grid-cols-2 xl:grid-cols-3')}>
            {[...stages].map(([stage, list]) => (
              <div key={stage}>
                {(stages.size > 1 || stage) && <p className="mb-1 text-xs font-medium text-muted-foreground">{stage || tx('Bez pódia')}</p>}
                <Table head={['Čas', 'Program']}>
                  {list.map((item) => (
                    <tr key={item.id} className={cn('border-t align-top', changed.has(item.id) && changedRow)}>
                      <td className="px-2 py-1 font-mono whitespace-nowrap">{item.ends_at ? `${item.starts_at}–${item.ends_at}` : item.starts_at}</td>
                      <td className="px-2 py-1">
                        <span className={item.kind === 'act' ? 'font-semibold' : ''}>{item.title}</span>
                        <span className="block text-xs text-muted-foreground">{[tx(SCHEDULE_KIND_LABELS[item.kind as ScheduleKind]) ?? '', item.note].filter(Boolean).join(' · ')}</span>
                      </td>
                    </tr>
                  ))}
                </Table>
              </div>
            ))}
          </div>
        </div>
      ))}
      <Removed items={removed.map((item) => `${item.starts_at} ${item.title}`)} />
    </section>
  )
}

const SPOT_TEXT = { cab: 'pri kabíne', doors: 'pri dverách' } as const

function Loading({ data }: { data: SharedLoading }) {
  return (
    <section className="flex flex-col gap-5">
      {data.unplaced.length > 0 && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
          <p className="font-medium text-destructive">{tx('Do plánu sa nedostalo všetko')}</p>
          <ul className="mt-1 list-disc pl-5">
            {data.unplaced.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      {data.vehicles.map((vehicle, index) => {
        const { space, placements } = sharedSpace(vehicle, index)
        return (
          <div key={index} className="flex flex-col gap-2 break-inside-avoid-page">
            <h2 className="flex flex-wrap items-baseline justify-between gap-x-4 font-semibold">
              {vehicle.name}
              <span className="text-sm font-normal text-muted-foreground tabular-nums">
                {vehicle.weight_kg} {vehicle.payload_kg !== null && `${tf('z {0}', vehicle.payload_kg)} `}kg · {placements.length} {tx('ks')}
              </span>
            </h2>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>← {tx('dvere')}</span>
              <span>{tx('kabína')} →</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2 print:grid-cols-2">
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">{tx('Zhora')}</p>
                <LoadDiagram space={space} placements={placements} />
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">{tx('Z boku')}</p>
                <LoadDiagramSide space={space} placements={placements} />
              </div>
            </div>
            <ObstacleLegend obstacles={space.obstacles} />
            <Table head={['#', 'Kus', 'Kam', 'kg']}>
              {placements.map((placement, at) => {
                const spot = vehicle.placements[at].spot
                return (
                  <tr key={placement.id} className="border-t align-top">
                    <td className="px-2 py-1">
                      <span className="inline-flex size-5 items-center justify-center rounded text-[11px] font-semibold text-neutral-900 tabular-nums" style={{ backgroundColor: LOAD_FILLS[at % LOAD_FILLS.length] }}>
                        {at + 1}
                      </span>
                    </td>
                    <td className="px-2 py-1 font-medium">{placement.name}</td>
                    <td className="px-2 py-1">
                      {describePlace(placement, space)}
                      {placement.rotated && tx(', otočený o 90°')}
                      {spot && <span className="block text-xs text-muted-foreground">{tx('má byť')} {tx(SPOT_TEXT[spot])}</span>}
                    </td>
                    <td className="px-2 py-1 tabular-nums">{placement.weightKg}</td>
                  </tr>
                )
              })}
            </Table>
          </div>
        )
      })}
      <p className="text-sm text-muted-foreground">{tx('Nakladajte v uvedenom poradí, od kabíny dozadu. Návrh je výpočet z rozmerov – kontrolujte upevnenie a rozloženie váhy.')}</p>
      {data.note && <p className="text-sm whitespace-pre-line">{data.note}</p>}
    </section>
  )
}

/**
 * Zdieľaný dokument akcie pre externého príjemcu (d/:token) – len na čítanie, bez prihlásenia: hlavička s logom
 * a kontaktom firmy, posledná uložená verzia a zvýraznené zmeny od posledného zobrazenia. Jazyk podľa prehliadača príjemcu (názvy a poznámky od firmy ostávajú, ako ich napísala).
 */
export function SharedDocPage() {
  const { token = '' } = useParams()
  const doc = useQuery({ queryKey: ['shared-doc', token], queryFn: () => fetchSharedDoc(token), retry: false, refetchOnWindowFocus: false, staleTime: Infinity })
  const logoPath = doc.data?.logoPath ?? ''
  const logo = useQuery({ queryKey: ['shared-doc-logo', logoPath], queryFn: () => fetchLogoForDisplay(logoPath), enabled: Boolean(logoPath), retry: false, staleTime: Infinity })

  if (doc.isPending) return <p className="min-h-dvh bg-background p-8 text-center text-sm text-muted-foreground">{tx('Načítavam…')}</p>
  if (doc.isError || !doc.data) {
    return <p className="min-h-dvh bg-background p-8 text-center text-sm text-muted-foreground">{tx('Odkaz sa nenašiel, bol zrušený alebo už neplatí. Kontaktujte toho, kto vám ho poslal.')}</p>
  }
  const data = doc.data
  const style = LOGO_STYLES.includes(data.logoStyle as LogoStyle) ? (data.logoStyle as LogoStyle) : 'auto'
  const when = data.startsOn && data.endsOn ? (data.startsOn === data.endsOn ? formatDate(data.startsOn) : `${formatDate(data.startsOn)} – ${formatDate(data.endsOn)}`) : ''
  const heading = data.docType === 'rack' ? `Rack – ${data.title}` : data.docType === 'stageplot' ? tx('Stage plán') : data.docType === 'synoptic' ? tx('Synoptika') : data.docType === 'rfplan' ? tx('HF frekvenčný plán') : data.docType === 'siteplan' ? tx('Site plán') : data.docType === 'schedule' ? tx('Harmonogram') : data.docType === 'loading' ? tx('Plán nakladania') : 'Input / output list'

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-8 print:max-w-none print:p-0">
        <header className="flex flex-wrap items-start gap-4 border-b pb-4">
          <div className="min-w-0 flex-1">
            {logo.data?.url ? (
              <img src={logo.data.url} alt={data.companyName} className={cn('mb-2 h-12 max-w-56 object-contain object-left', logoClasses(style, logo.data.tone))} />
            ) : (
              <p className="font-medium">{data.companyName}</p>
            )}
            {data.contact && <p className="text-xs whitespace-pre-line text-muted-foreground">{data.contact}</p>}
          </div>
          <button type="button" onClick={() => window.print()} className="inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-sm font-medium hover:bg-muted print:hidden">
            <Printer className="size-4" aria-hidden />{tx('Tlačiť / PDF')}
          </button>
        </header>
        <div>
          <h1 className="text-2xl font-semibold break-words">{heading}</h1>
          {data.event && <p className="mt-1 text-muted-foreground">{[data.event, when, data.venue].filter(Boolean).join(' · ')}</p>}
          <p className="mt-1 text-sm text-muted-foreground">
            {tf('Verzia {0} · uložená {1} · pre: {2}', data.version, formatDateTime(data.savedAt), data.recipient)}
          </p>
          {data.previousVersion !== null && (
            <p className="mt-2 rounded-lg border border-amber-400 bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              {tf('Od vašej poslednej návštevy (verzia {0}) sa dokument zmenil – zmenené a nové riadky sú zvýraznené.', data.previousVersion)}
            </p>
          )}
        </div>
        {data.docType === 'rack' ? (
          <Rack data={data.data} previous={data.previous} names={data.names} />
        ) : data.docType === 'stageplot' ? (
          <StagePlot data={data.data} previous={data.previous} />
        ) : data.docType === 'synoptic' ? (
          <Synoptic data={data.data} previous={data.previous} names={data.names} />
        ) : data.docType === 'rfplan' ? (
          <RfPlan data={data.data} previous={data.previous} names={data.names} />
        ) : data.docType === 'siteplan' ? (
          <SitePlan data={data.data} names={data.names} />
        ) : data.docType === 'schedule' ? (
          <Schedule data={data.data} previous={data.previous} />
        ) : data.docType === 'loading' ? (
          <Loading data={data.data} />
        ) : (
          <IoList data={data.data} previous={data.previous} names={data.names} />
        )}
        <p className="text-xs text-muted-foreground print:hidden">{tf('Dokument je len na čítanie. Pri otázkach kontaktujte {0}.', data.companyName)}</p>
      </main>
    </div>
  )
}
