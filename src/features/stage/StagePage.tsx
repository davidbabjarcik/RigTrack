import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Plus, Printer, Save, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { CalculatorTabs } from '@/components/layout/ModuleTabs'
import { Button, LinkButton } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { useCompany } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { addEventEquipment, eventKeys, setEventEquipmentQuantity } from '@/features/events/api'
import { isLive } from '@/features/events/model'
import { useEvents } from '@/features/events/useEvents'
import { formatDate, todayIso } from '@/lib/format'
import { can } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { fetchStageConfig, saveEventStagePlan, stageKeys, stagePlanKeys, useEventStagePlan } from './api'
import {
  deckLegs,
  MAX_STAGE_M,
  planStage,
  quantitiesByEquipment,
  SIDE_LABELS,
  sideLength,
  SIDES,
  fillerDecks,
  type Catwalk,
  type Deck,
  type Orientation,
  type Riser,
  type Segment,
  type Side,
  type Stairs,
  type StagePlan,
  type StageRequest,
} from './model'
import { PartIcon, type PartKind } from './PartIcon'
import { DevNotice } from '@/components/feedback/DevNotice'
import { tx, tf } from '@/lib/i18n'

const PX = 44
const GROUP_ICONS: Record<string, PartKind> = {
  Dosky: 'deck',
  Nohy: 'leg',
  Lišty: 'lath',
  Plachta: 'skirt',
  Zábradlie: 'railing',
  Výstuhy: 'diagonal',
  Schody: 'stairs',
  Rizery: 'leg',
  Príslušenstvo: 'accessory',
}

/**
 * Pôdorys pódia zhora: predná hrana (k publiku) dole. Pero dosiek je naznačené hrubšou čiarou
 * na zadnej a pravej hrane každej dosky; lišty zelenou, plachta prerušovane, zábradlie modrou, schody pred hranou.
 */
export function StageDrawing({ request, plan, mainId, showLegs = false }: { request: StageRequest; plan: StagePlan; mainId: string; showLegs?: boolean }) {
  const { widthM: w, depthM: d } = request
  // Poradie stavania a nohy: v ktorej doske noha je (rohy bez bodky ležia na nohe suseda).
  const legs = showLegs ? deckLegs([...plan.decks, ...plan.catwalkDecks], plan.firstDeck) : []
  const longest = Math.max(0, ...plan.stairs.map((item) => item.steps * item.stepDepthM), request.catwalk?.lengthM ?? 0)
  const pad = 28 + longest * PX
  const width = w * PX + pad * 2
  const height = d * PX + pad * 2
  const X = (m: number) => pad + m * PX
  const tongueRight = (deck: Deck) => (deck.d === deck.w ? plan.orientation === 'deep' : deck.d > deck.w)
  const Y = (m: number) => pad + (d - m) * PX
  // Úsek hrany ako čiara; posun von z pódia, aby sa plachta a zábradlie neprekrývali s doskami.
  const line = (segment: Segment, shift: number) => {
    const { side, fromM, toM } = segment
    if (side === 'front') return [X(fromM), Y(0) + shift, X(toM), Y(0) + shift]
    if (side === 'back') return [X(fromM), Y(d) - shift, X(toM), Y(d) - shift]
    if (side === 'left') return [X(0) - shift, Y(fromM), X(0) - shift, Y(toM)]
    return [X(w) + shift, Y(fromM), X(w) + shift, Y(toM)]
  }
  const stairRect = (item: StagePlan['stairs'][number]) => {
    const length = item.steps * item.stepDepthM * PX
    const along = item.widthM * PX
    if (item.side === 'front') return { x: X(item.positionM), y: Y(0), width: along, height: length, horizontal: false }
    if (item.side === 'back') return { x: X(item.positionM), y: Y(d) - length, width: along, height: length, horizontal: false }
    if (item.side === 'left') return { x: X(0) - length, y: Y(item.positionM + item.widthM), width: length, height: along, horizontal: true }
    return { x: X(w), y: Y(item.positionM + item.widthM), width: length, height: along, horizontal: true }
  }
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full max-w-xl" role="img" aria-label={tf('Pôdorys pódia {0} × {1} m', w, d)}>
      {[...plan.decks, ...plan.catwalkDecks].map((deck, index) => {
        const x = X(deck.x) + 1.5
        const y = Y(deck.y + deck.d) + 1.5
        const dw = deck.w * PX - 3
        const dh = deck.d * PX - 3
        return (
          <g key={index}>
            <rect x={x} y={y} width={dw} height={dh} rx={3} className={deck.typeId !== mainId ? 'fill-amber-200 stroke-amber-600 dark:fill-amber-900' : 'fill-muted stroke-foreground/50'} strokeWidth={1.5} />
            {/* pero: vzadu (hore) a vpravo pri doskách dlhšou stranou dozadu, inak vzadu a vľavo */}
            <path
              d={tongueRight(deck) ? `M${x + 3} ${y + 3} H${x + dw - 3} V${y + dh - 3}` : `M${x + dw - 3} ${y + 3} H${x + 3} V${y + dh - 3}`}
              className="fill-none stroke-yellow-600"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )
      })}
      {plan.stairs.map((item, index) => {
        const rect = stairRect(item)
        return (
          <g key={`st-${index}`}>
            {Array.from({ length: item.steps }, (_, step) => {
              const part = rect.horizontal ? rect.width / item.steps : rect.height / item.steps
              return rect.horizontal ? (
                <rect key={step} x={rect.x + step * part} y={rect.y} width={part} height={rect.height} className="fill-yellow-200 stroke-yellow-700 dark:fill-yellow-900" strokeWidth={1} />
              ) : (
                <rect key={step} x={rect.x} y={rect.y + step * part} width={rect.width} height={part} className="fill-yellow-200 stroke-yellow-700 dark:fill-yellow-900" strokeWidth={1} />
              )
            })}
          </g>
        )
      })}
      {plan.lathEdges.map((segment, index) => {
        const [x1, y1, x2, y2] = line(segment, 13)
        // Každá lišta zvlášť, s medzerou: vidno, že ide na jednu dosku.
        const gap = 2
        const horizontal = y1 === y2
        return (
          <line
            key={`l-${index}`}
            x1={horizontal ? x1 + gap : x1}
            y1={horizontal ? y1 : y1 - gap}
            x2={horizontal ? x2 - gap : x2}
            y2={horizontal ? y2 : y2 + gap}
            className="stroke-emerald-500"
            strokeWidth={3}
          />
        )
      })}
      {plan.skirtSegments.map((segment, index) => {
        const [x1, y1, x2, y2] = line(segment, 0)
        return <line key={`s-${index}`} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-rose-500" strokeWidth={4} strokeDasharray="6 4" />
      })}
      {plan.railingSegments.map((segment, index) => {
        const [x1, y1, x2, y2] = line(segment, 7)
        return <line key={`r-${index}`} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-sky-600" strokeWidth={5} strokeLinecap="round" />
      })}
      {showLegs &&
        legs.map(({ deck, order, corners }) => {
          const cx = X(deck.x + deck.w / 2)
          const cy = Y(deck.y + deck.d / 2)
          const inset = 8
          const spot = (corner: (typeof corners)[number]) => [
            corner.endsWith('l') ? X(deck.x) + inset : X(deck.x + deck.w) - inset,
            corner.startsWith('f') ? Y(deck.y) - inset : Y(deck.y + deck.d) + inset,
          ]
          return (
            <g key={`n-${order}`}>
              <circle cx={cx} cy={cy - 4} r={10} className={order === 1 ? 'fill-emerald-600' : 'fill-background stroke-foreground/40'} strokeWidth={1} />
              <text x={cx} y={cy} textAnchor="middle" className={cn('text-[11px] font-semibold', order === 1 ? 'fill-white' : 'fill-foreground')}>
                {order}
              </text>
              <text x={cx} y={cy + 17} textAnchor="middle" className="fill-muted-foreground text-[9px]">
                {String(deck.w).replace('.', ',')}×{String(deck.d).replace('.', ',')}
              </text>
              {corners.map((corner) => {
                const [x, y] = spot(corner)
                return <circle key={corner} cx={x} cy={y} r={4.5} className="fill-blue-600 stroke-white" strokeWidth={1} />
              })}
            </g>
          )
        })}
      {!showLegs && plan.firstDeck && (
        <g>
          <circle cx={X(plan.firstDeck.x + plan.firstDeck.w / 2)} cy={Y(plan.firstDeck.y + plan.firstDeck.d / 2)} r={11} className="fill-emerald-600" />
          <text x={X(plan.firstDeck.x + plan.firstDeck.w / 2)} y={Y(plan.firstDeck.y + plan.firstDeck.d / 2) + 4.5} textAnchor="middle" className="fill-white text-[13px] font-semibold">
            1
          </text>
        </g>
      )}
      {plan.risers.map((riser, index) => (
        <g key={`ri-${index}`}>
          <rect
            x={X(riser.xM) + 4}
            y={Y(riser.yM + riser.depthM) + 4}
            width={riser.widthM * PX - 8}
            height={riser.depthM * PX - 8}
            rx={4}
            className="fill-violet-400/30 stroke-violet-500"
            strokeWidth={2.5}
            strokeDasharray={riser.wheels ? '5 3' : undefined}
          />
          <text x={X(riser.xM + riser.widthM / 2)} y={Y(riser.yM + riser.depthM / 2) + 4} textAnchor="middle" className="fill-violet-700 text-[11px] font-semibold dark:fill-violet-200">{tx('Rizer')}{' '}{riser.heightCm}{' '}{tx('cm')}</text>
        </g>
      ))}
      <text x={width / 2} y={height - 6} textAnchor="middle" className="fill-muted-foreground text-[11px]">{tx('predná strana (publikum) ·')}{' '}{w} m
      </text>
      <text x={10} y={height / 2} textAnchor="middle" transform={`rotate(-90 10 ${height / 2})`} className="fill-muted-foreground text-[11px]">
        {d} m
      </text>
    </svg>
  )
}

function SideChoice({ label, sides, onChange }: { label: string; sides: Side[]; onChange: (sides: Side[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {SIDES.map((side) => {
          const on = sides.includes(side)
          return (
            <button
              key={side}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? sides.filter((item) => item !== side) : [...sides, side])}
              className={cn('h-9 rounded-lg border px-3 text-sm font-medium', on ? 'bg-primary text-primary-foreground' : 'bg-surface hover:bg-muted')}
            >
              {tx(SIDE_LABELS[side])}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Rozmer mola či rizera po 0,5 m, aspoň 0,5 m. */
const halfMeters = (text: string) => Math.max(0.5, Math.round((Number(text) || 0.5) * 2) / 2)

/** Rozmer po 0,5 m, od 1 m do maxima. */
const clampSize = (value: number) => (Number.isFinite(value) ? Math.min(MAX_STAGE_M, Math.max(1, Math.round(value * 2) / 2)) : 1)

/** Kalkulačka pódia Nivtec: dosky, nohy, schody, plachty, zábradlie, výstuhy a príslušenstvo; pridanie na event. */
export function StagePage() {
  const company = useCompany().active!
  const companyId = company.companyId
  const queryClient = useQueryClient()
  const [params] = useSearchParams()
  const config = useQuery({ queryKey: stageKeys.config(companyId), queryFn: () => fetchStageConfig(companyId) })
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const events = useEvents(companyId)

  const [widthM, setWidth] = useState(6)
  const [depthM, setDepth] = useState(4)
  const [height, setHeight] = useState<number | null>(null)
  const [orientation, setOrientation] = useState<Orientation>('auto')
  const [skirt, setSkirt] = useState(false)
  const [skirtSides, setSkirtSides] = useState<Side[]>(['front', 'left', 'right'])
  const [railing, setRailing] = useState(false)
  const [railingSides, setRailingSides] = useState<Side[]>(['back', 'left', 'right'])
  const [stairs, setStairs] = useState<Stairs[]>([])
  const [extraDecks, setExtraDecks] = useState<{ deckId: string; count: number }[]>([])
  const [catwalk, setCatwalk] = useState<Catwalk | null>(null)
  const [risers, setRisers] = useState<Riser[]>([])
  const [fillerIds, setFillerIds] = useState<string[] | null>(null)
  const [stairsToTop, setStairsToTop] = useState(false)
  const [stairsRailingSides, setStairsRailingSides] = useState(0)
  const [eventId, setEventId] = useState(params.get('event') ?? '')
  const [showLegs, setShowLegs] = useState(true)
  // Plán uložený k eventu (0095): pri otvorení z eventu (?event=…) sa načíta sám, inak tlačidlom.
  const savedPlan = useEventStagePlan(companyId, eventId)
  const [loadedFor, setLoadedFor] = useState('')
  const applyPlan = (saved: Partial<StageRequest>) => {
    if (saved.widthM) setWidth(saved.widthM)
    if (saved.depthM) setDepth(saved.depthM)
    if (saved.heightCm) setHeight(saved.heightCm)
    if (saved.orientation) setOrientation(saved.orientation)
    setSkirt((saved.skirtSides ?? []).length > 0)
    if ((saved.skirtSides ?? []).length > 0) setSkirtSides(saved.skirtSides!)
    setRailing((saved.railingSides ?? []).length > 0)
    if ((saved.railingSides ?? []).length > 0) setRailingSides(saved.railingSides!)
    setStairs(saved.stairs ?? [])
    setExtraDecks(saved.extraDecks ?? [])
    setCatwalk(saved.catwalk ?? null)
    setRisers(saved.risers ?? [])
    setFillerIds(saved.fillerIds ?? null)
    setStairsToTop(Boolean(saved.stairsToTop))
    setStairsRailingSides(saved.stairsRailingSides ?? 0)
    setLoadedFor(eventId)
  }
  if (savedPlan.data && loadedFor !== eventId && eventId === params.get('event')) applyPlan(savedPlan.data.request)

  const today = todayIso()
  const upcoming = (events.data ?? []).filter((event) => isLive(event) && event.endsOn >= today).sort((a, b) => a.startsOn.localeCompare(b.startsOn))
  const heights = [...new Set((config.data?.legs ?? []).map((leg) => leg.heightCm))].sort((a, b) => a - b)
  const heightCm = height ?? heights.find((value) => value >= 60) ?? heights[0] ?? 60

  const request: StageRequest = {
    widthM: clampSize(widthM),
    depthM: clampSize(depthM),
    heightCm,
    orientation,
    skirtSides: skirt ? skirtSides : [],
    railingSides: railing ? railingSides : [],
    // Plachta sa vešia na lišty: kde je plachta, tam sú automaticky aj lišty.
    lathSides: skirt ? skirtSides : [],
    stairs,
    extraDecks,
    catwalk,
    risers,
    fillerIds: fillerIds ?? undefined,
    stairsToTop,
    stairsRailingSides,
  }
  const plan = config.data ? planStage(request, config.data) : null
  const owned = (equipmentId: string) => equipment.data?.find((item) => item.id === equipmentId)
  const totals = plan ? quantitiesByEquipment(plan.lines) : new Map<string, number>()
  const target = upcoming.find((event) => event.id === eventId)

  const savePlan = useMutation({
    mutationFn: () => saveEventStagePlan(companyId, eventId, request),
    onSuccess: () => setLoadedFor(eventId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: stagePlanKeys.ofEvent(companyId, eventId) }),
  })
  const addToEvent = useMutation({
    mutationFn: async () => {
      if (!target) return
      // Spolu s dielmi sa k eventu uloží aj plán (nákres a zadanie).
      await saveEventStagePlan(companyId, target.id, request).catch(() => {})
      for (const [equipmentId, quantity] of totals) {
        if (!target.equipment.some((item) => item.equipmentId === equipmentId)) await addEventEquipment(companyId, target.id, equipmentId)
        await setEventEquipmentQuantity(target.id, equipmentId, quantity)
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: eventKeys.list(companyId) }),
  })

  if (config.isPending || equipment.isPending) return <LoadingBlock />
  if (config.isError) return <ErrorBlock message={tx('Nastavenie pódia sa nepodarilo načítať. Táto časť databázy ešte nie je pripravená – kontaktujte vývojára aplikácie.')} />
  if (!plan) return null

  const unassigned = plan.lines.some((line) => !line.equipmentId)
  const stepDeck = config.data.decks.find((item) => item.id === config.data.stairs.stepDeckId)
  const stepWidth = stepDeck ? Math.max(stepDeck.widthM, stepDeck.depthM) : 1
  const triangles = config.data.decks.filter((item) => item.triangle)
  const groups = [...new Set(plan.lines.map((line) => line.group))]

  return (
    <>
      <CalculatorTabs />
      <PageHeader
        title={tx('Pódium')}
        description={tf('Kalkulačka pódia {0}', config.data.name)}
        action={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden />{tx('Tlačiť / PDF')}</Button>
            {can(company, 'lookups.manage') && (
              <LinkButton to="/settings?tab=stage" variant="outline">{tx('Nastavenie Nivtec')}</LinkButton>
            )}
          </div>
        }
      />
      <DevNotice className="mb-4 print:hidden" />

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr] print:block">
        <div className="flex flex-col gap-4 print:hidden">
          <div className="grid grid-cols-2 gap-3">
            <Field label={tx('Šírka (m)')} type="number" min={1} max={MAX_STAGE_M} step={0.5} value={widthM} onChange={(event) => setWidth(Number(event.target.value))} />
            <Field label={tx('Hĺbka (m)')} type="number" min={1} max={MAX_STAGE_M} step={0.5} value={depthM} onChange={(event) => setDepth(Number(event.target.value))} />
          </div>
          {heights.length > 0 ? (
            <SelectField label={tx('Výška pódia')} value={heightCm} onChange={(event) => setHeight(Number(event.target.value))}>
              {heights.map((value) => (
                <option key={value} value={value}>
                  {value}{' '}{tx('cm')}</option>
              ))}
            </SelectField>
          ) : (
            <Field label={tx('Výška pódia (cm)')} type="number" min={1} value={heightCm} onChange={(event) => setHeight(Number(event.target.value))} />
          )}
          {config.data && fillerDecks(config.data).length > 0 && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">{tx('Menšie dosky na doplnenie')}</legend>
              <div className="flex flex-wrap gap-2">
                {fillerDecks(config.data).map((deck) => {
                  const chosen = fillerIds === null || fillerIds.includes(deck.id)
                  const all = fillerDecks(config.data!).map((item) => item.id)
                  return (
                    <button
                      key={deck.id}
                      type="button"
                      aria-pressed={chosen}
                      onClick={() => {
                        const current = fillerIds ?? all
                        setFillerIds(chosen ? current.filter((id) => id !== deck.id) : [...current, deck.id])
                      }}
                      className={cn('h-9 rounded-lg border px-3 text-sm font-medium', chosen ? 'bg-primary text-primary-foreground' : 'bg-surface hover:bg-muted')}
                    >
                      {deck.label ? tx(deck.label) : `${deck.widthM} × ${deck.depthM} m`}
                    </button>
                  )
                })}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{tx('Napr. pri šírke 5,5 m: len 2 × 0,5 m alebo len 1 × 0,5 m. Ďalšie rozmery pridáte v Nastaveniach → Nivtec.')}</p>
            </fieldset>
          )}
          <SelectField label={tx('Otočenie dosiek')} value={orientation} onChange={(event) => setOrientation(event.target.value as Orientation)}>
            <option value="auto">{tx('Automaticky (najmenej dosiek 1 × 1)')}</option>
            <option value="wide">{tx('Dlhšou stranou dopredu')}</option>
            <option value="deep">{tx('Dlhšou stranou dozadu')}</option>
          </SelectField>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="size-4" checked={skirt} onChange={(event) => setSkirt(event.target.checked)} />{tx('Chcem plachtu')}</label>
          {skirt && <SideChoice label={tx('Plachta na stranách (lišty na ňu sa pridajú samy)')} sides={skirtSides} onChange={setSkirtSides} />}
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="size-4" checked={railing} onChange={(event) => setRailing(event.target.checked)} />{tx('Chcem zábradlie')}</label>
          {railing && <SideChoice label={tx('Zábradlie na stranách')} sides={railingSides} onChange={setRailingSides} />}

          <fieldset className="flex flex-col gap-2 rounded-xl border p-3">
            <legend className="px-1 text-sm font-medium">{tx('Schody')}{stepDeck ? tf(' (stupne {0})', stepDeck.label ? tx(stepDeck.label) : `${stepDeck.widthM} × ${stepDeck.depthM} m`) : ''}
            </legend>
            {stairs.map((item, index) => (
              <div key={index} className="grid grid-cols-[1fr_6rem_auto] items-end gap-2">
                <SelectField
                  label={tx('Strana')}
                  value={item.side}
                  onChange={(event) => setStairs(stairs.map((other, i) => (i === index ? { ...other, side: event.target.value as Side, positionM: 0 } : other)))}
                >
                  {SIDES.map((side) => (
                    <option key={side} value={side}>
                      {tx(SIDE_LABELS[side])}
                    </option>
                  ))}
                </SelectField>
                <Field
                  label={item.side === 'front' || item.side === 'back' ? tx('Od ľava (m)') : tx('Od predu (m)')}
                  type="number"
                  min={0}
                  max={sideLength(item.side, request.widthM, request.depthM) - stepWidth}
                  step={0.5}
                  value={item.positionM}
                  onChange={(event) => setStairs(stairs.map((other, i) => (i === index ? { ...other, positionM: Number(event.target.value) || 0 } : other)))}
                />
                <Button variant="ghost" aria-label={tf('Odobrať schody {0}', index + 1)} onClick={() => setStairs(stairs.filter((_, i) => i !== index))}>
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" className="self-start" onClick={() => setStairs([...stairs, { side: 'front', positionM: 0 }])}>
              <Plus className="size-4" aria-hidden />{tx('Pridať schody')}</Button>
            {stairs.length > 0 && (
              <>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4" checked={stairsToTop} onChange={(event) => setStairsToTop(event.target.checked)} />{tx('Posledný stupeň na úrovni pódia (inak o 20 cm nižšie)')}</label>
                <SelectField label={tx('Zábradlie na schodoch')} value={stairsRailingSides} onChange={(event) => setStairsRailingSides(Number(event.target.value))}>
                  <option value={0}>{tx('bez zábradlia')}</option>
                  <option value={1}>{tx('z jednej strany')}</option>
                  <option value={2}>{tx('z oboch strán')}</option>
                </SelectField>
              </>
            )}
          </fieldset>

          <fieldset className="flex flex-col gap-2 rounded-xl border p-3">
            <legend className="px-1 text-sm font-medium">{tx('Molo')}</legend>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4"
                checked={catwalk !== null}
                onChange={(event) =>
                  setCatwalk(event.target.checked ? { side: 'front', positionM: Math.max(0, Math.floor(request.widthM / 2) - 1), widthM: 2, lengthM: 4, skirt: false } : null)
                }
              />{tx('Chcem molo (výbežok z pódia v rovnakej výške)')}</label>
            {catwalk && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <SelectField label={tx('Strana')} value={catwalk.side} onChange={(event) => setCatwalk({ ...catwalk, side: event.target.value as Side, positionM: 0 })}>
                    {SIDES.map((side) => (
                      <option key={side} value={side}>
                        {tx(SIDE_LABELS[side])}
                      </option>
                    ))}
                  </SelectField>
                  <Field
                    label={catwalk.side === 'front' || catwalk.side === 'back' ? tx('Od ľava (m)') : tx('Od predu (m)')}
                    type="number"
                    min={0}
                    step={0.5}
                    value={catwalk.positionM}
                    onChange={(event) => setCatwalk({ ...catwalk, positionM: Number(event.target.value) || 0 })}
                  />
                  <Field label={tx('Šírka (m)')} type="number" min={0.5} step={0.5} value={catwalk.widthM} onChange={(event) => setCatwalk({ ...catwalk, widthM: halfMeters(event.target.value) })} />
                  <Field label={tx('Dĺžka (m)')} type="number" min={0.5} step={0.5} value={catwalk.lengthM} onChange={(event) => setCatwalk({ ...catwalk, lengthM: halfMeters(event.target.value) })} />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4" checked={catwalk.skirt} onChange={(event) => setCatwalk({ ...catwalk, skirt: event.target.checked })} />{tx('Plachta okolo mola')}</label>
              </>
            )}
          </fieldset>

          <fieldset className="flex flex-col gap-2 rounded-xl border p-3">
            <legend className="px-1 text-sm font-medium">{tx('Rizery')}</legend>
            {risers.map((riser, index) => {
              const change = (patch: Partial<Riser>) => setRisers(risers.map((other, i) => (i === index ? { ...other, ...patch } : other)))
              return (
                <div key={index} className="flex flex-col gap-2 rounded-lg border p-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{tx('Rizer')}{' '}{index + 1}</span>
                    <Button variant="ghost" size="sm" aria-label={tf('Odobrať rizer {0}', index + 1)} onClick={() => setRisers(risers.filter((_, i) => i !== index))}>
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label={tx('Šírka (m)')} type="number" min={0.5} step={0.5} value={riser.widthM} onChange={(event) => change({ widthM: halfMeters(event.target.value) })} />
                    <Field label={tx('Hĺbka (m)')} type="number" min={0.5} step={0.5} value={riser.depthM} onChange={(event) => change({ depthM: halfMeters(event.target.value) })} />
                    <SelectField label={tx('Výška')} value={riser.heightCm} onChange={(event) => change({ heightCm: Number(event.target.value) })}>
                      {(heights.length > 0 ? heights : [20, 40, 60]).map((value) => (
                        <option key={value} value={value}>
                          {value}{' '}{tx('cm')}</option>
                      ))}
                    </SelectField>
                    <SelectField label={tx('Uloženie')} value={riser.wheels ? 'wheels' : 'fixed'} onChange={(event) => change({ wheels: event.target.value === 'wheels' })}>
                      <option value="fixed">{tx('Pevný na nohách')}</option>
                      <option value="wheels">{tx('Na kolieskach')}</option>
                    </SelectField>
                    <Field label={tx('Od ľava (m)')} type="number" min={0} step={0.5} value={riser.xM} onChange={(event) => change({ xM: Number(event.target.value) || 0 })} />
                    <Field label={tx('Od predu (m)')} type="number" min={0} step={0.5} value={riser.yM} onChange={(event) => change({ yM: Number(event.target.value) || 0 })} />
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="size-4" checked={riser.skirt} onChange={(event) => change({ skirt: event.target.checked })} />{tx('Plachta okolo rizera')}</label>
                </div>
              )
            })}
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() =>
                setRisers([
                  ...risers,
                  {
                    widthM: 2,
                    depthM: 2,
                    heightCm: heights.find((value) => value >= 40 && value < heightCm) ?? heights[0] ?? 40,
                    wheels: false,
                    skirt: true,
                    xM: Math.max(0, Math.floor(request.widthM / 2) - 1),
                    yM: Math.max(0, request.depthM - 2),
                  },
                ])
              }
            >
              <Plus className="size-4" aria-hidden />
              {risers.length === 0 ? tx('Pridať rizer') : tx('Pridať ďalší rizer')}
            </Button>
          </fieldset>

          {triangles.length > 0 && (
            <fieldset className="flex flex-col gap-2 rounded-xl border p-3">
              <legend className="px-1 text-sm font-medium">{tx('Dosky navyše (trojuholníky a pod.)')}</legend>
              {extraDecks.map((extra, index) => (
                <div key={index} className="grid grid-cols-[1fr_5rem_auto] items-end gap-2">
                  <SelectField
                    label={tx('Doska')}
                    value={extra.deckId}
                    onChange={(event) => setExtraDecks(extraDecks.map((other, i) => (i === index ? { ...other, deckId: event.target.value } : other)))}
                  >
                    {triangles.map((deck) => (
                      <option key={deck.id} value={deck.id}>
                        {tx(deck.label)}
                      </option>
                    ))}
                  </SelectField>
                  <Field
                    label={tx('Počet')}
                    type="number"
                    min={1}
                    value={extra.count}
                    onChange={(event) => setExtraDecks(extraDecks.map((other, i) => (i === index ? { ...other, count: Math.max(0, Math.floor(Number(event.target.value) || 0)) } : other)))}
                  />
                  <Button variant="ghost" aria-label={tf('Odobrať dosku navyše {0}', index + 1)} onClick={() => setExtraDecks(extraDecks.filter((_, i) => i !== index))}>
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </div>
              ))}
              <Button variant="outline" size="sm" className="self-start" onClick={() => setExtraDecks([...extraDecks, { deckId: triangles[0].id, count: 1 }])}>
                <Plus className="size-4" aria-hidden />{tx('Pridať dosku navyše')}</Button>
            </fieldset>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="rounded-xl border bg-surface p-3">
            <label className="mb-2 flex items-center gap-2 text-sm print:hidden">
              <input type="checkbox" className="size-4" checked={showLegs} onChange={(event) => setShowLegs(event.target.checked)} />{tx('Ukázať poradie dosiek a nohy')}</label>
            <StageDrawing request={request} plan={plan} mainId={config.data.decks.find((item) => !item.triangle)?.id ?? ''} showLegs={showLegs} />
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>
                {request.widthM} × {request.depthM} m = {request.widthM * request.depthM}{' '}{tx('m², výška')}{' '}{heightCm}{' '}{tx('cm')}</span>
              <span className="text-yellow-700 dark:text-yellow-300">{tx('━ pero dosky')}</span>
              <span className="text-emerald-600">{tx('● 1 – tu začať stavať')}{showLegs && tx(', ďalej podľa čísel')}</span>
              {showLegs && <span className="text-blue-600">{tx('● noha')}</span>}
              <span className="text-amber-700 dark:text-amber-300">{tx('■ menšia doska')}</span>
              {plan.lathEdges.length > 0 && <span className="text-emerald-600">{tx('━ lišty')}</span>}
              {plan.risers.length > 0 && <span className="text-violet-600 dark:text-violet-300">{tx('▭ rizer (prerušovane na kolieskach)')}</span>}
              {plan.skirtMeters > 0 && <span className="text-rose-600">{tx('- - plachta')}{' '}{plan.skirtMeters} m</span>}
              {plan.railingMeters > 0 && <span className="text-sky-700 dark:text-sky-300">{tx('━ zábradlie')}{' '}{plan.railingMeters} m</span>}
            </p>
          </div>

          {plan.warnings.map((warning) => (
            <p key={warning} role="alert" className="flex items-start gap-2 rounded-xl border border-amber-400/50 bg-amber-100/60 p-3 text-sm dark:bg-amber-950/40">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
              {warning}
            </p>
          ))}

          <div className="overflow-x-auto rounded-xl border bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="px-4 py-2 font-medium">{tx('Diel')}</th>
                  <th className="px-4 py-2 text-right font-medium">{tx('Treba')}</th>
                  <th className="px-4 py-2 text-right font-medium">{tx('Máme')}</th>
                </tr>
              </thead>
              {groups.map((group) => (
                <tbody key={group} className="divide-y border-b last:border-b-0">
                  <tr className="bg-muted/50">
                    <th colSpan={3} className="px-4 py-1.5 text-left text-xs font-medium text-muted-foreground">
                      <span className="inline-flex items-center gap-2">
                        <PartIcon kind={GROUP_ICONS[group] ?? 'accessory'} className="size-5" />
                        {group}
                      </span>
                    </th>
                  </tr>
                  {plan.lines
                    .filter((line) => line.group === group)
                    .map((line) => {
                      const item = line.equipmentId ? owned(line.equipmentId) : undefined
                      const need = line.equipmentId ? (totals.get(line.equipmentId) ?? line.quantity) : line.quantity
                      const short = item ? item.quantity < need : false
                      return (
                        <tr key={line.key}>
                          <td className="px-4 py-2">
                            <span className="font-medium">{tx(line.label)}</span>
                            {item && (
                              <Link to={`/equipment/${item.id}`} className="block text-xs text-muted-foreground hover:underline">
                                {item.name}
                              </Link>
                            )}
                          </td>
                          <td className="px-4 py-2 text-right font-semibold tabular-nums">{line.quantity}</td>
                          <td className={cn('px-4 py-2 text-right tabular-nums', short && 'font-semibold text-destructive')}>
                            {item ? (
                              <span className="inline-flex items-center gap-1">
                                {item.quantity}
                                {!short && <CheckCircle2 className="size-4 text-emerald-600" aria-label={tx('stačí')} />}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              ))}
            </table>
          </div>
          {unassigned && (
            <p className="text-sm text-muted-foreground">{tx('Diely bez techniky sa len rátajú. Priraďte ich v Nastaveniach → Nivtec, potom ich kalkulačka skontroluje a pridá na event.')}</p>
          )}

          {can(company, 'events.edit') && (
            <div className="flex flex-col gap-3 rounded-xl border bg-surface p-4 print:hidden">
              <div className="flex flex-wrap items-end gap-3">
                <SelectField label={tx('Event')} className="min-w-56 flex-1" value={eventId} onChange={(event) => setEventId(event.target.value)}>
                  <option value="">{tx('— vyberte event —')}</option>
                  {upcoming.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.name} ({formatDate(event.startsOn)})
                    </option>
                  ))}
                </SelectField>
                <Button variant="outline" disabled={!target || savePlan.isPending} onClick={() => savePlan.mutate()}>
                  <Save className="size-4" aria-hidden />
                  {savePlan.isPending ? tx('Ukladám…') : tx('Uložiť plán k eventu')}
                </Button>
                {totals.size > 0 && (
                  <Button
                    disabled={!target || addToEvent.isPending}
                    onClick={() => {
                      if (window.confirm(tf('Pridať diely pódia na event „{0}“? Počty techniky, ktorá už na evente je, sa nastavia na vypočítané.', target!.name))) addToEvent.mutate()
                    }}
                  >
                    {addToEvent.isPending ? tx('Pridávam…') : tx('Pridať diely na event')}
                  </Button>
                )}
              </div>
              {savedPlan.data && loadedFor !== eventId && (
                <p className="flex flex-wrap items-center gap-2 text-sm">{tx('K eventu je uložený plán')}{' '}{savedPlan.data.request.widthM} × {savedPlan.data.request.depthM} m ({formatDate(savedPlan.data.updatedAt.slice(0, 10))}).
                  <Button size="sm" variant="outline" onClick={() => applyPlan(savedPlan.data!.request)}>{tx('Načítať uložený plán')}</Button>
                </p>
              )}
              {savePlan.isSuccess && <p role="status" className="text-sm text-muted-foreground">{tx('Plán je uložený k eventu – nájdete ho v detaile eventu.')}</p>}
              {savePlan.isError && <p role="alert" className="text-sm text-destructive">{tx('Plán sa nepodarilo uložiť. Táto časť databázy ešte nemusí byť pripravená (migrácia 0095).')}</p>}
              {addToEvent.isSuccess && target && (
                <p role="status" className="text-sm">{tx('Pridané aj s plánom.')}{' '}
                  <Link to={`/events/${target.id}`} className="font-medium text-accent hover:underline">{tx('Otvoriť event')}</Link>
                </p>
              )}
              {addToEvent.isError && (
                <p role="alert" className="text-sm text-destructive">{tx('Pridanie zlyhalo. Možno už nie je dosť voľných kusov v termíne eventu.')}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
