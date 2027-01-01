import { isGone } from '@/features/equipment/model'
import { ArrowDown, ArrowUp, BookmarkPlus, ListPlus, Plus, Search, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field, TextareaField } from '@/components/ui/field'
import type { Equipment } from '@/features/equipment/model'
import { discountFor, withDiscount, type DiscountTier } from '@/features/rental/discounts'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'
import { HiredGearForm, type HireContext, type HiredLine } from './HiredGearForm'
import { emptyPart, itemsFromLines, lineTotal, newLine, partCode, partPrice, type OfferLine, type OfferPart, type PriceMode } from './model'
import { tx, tf } from '@/lib/i18n'

type Props = {
  part: OfferPart
  index: number
  subIndex?: number
  equipment: Equipment[]
  defaultDays: number
  /** Stupne zliav za dlhší prenájom z nastavení firmy. */
  tiers: DiscountTier[]
  /** Koľko ešte ostáva z rozpočtu (null = bez rozpočtu). */
  remaining: number | null
  /** Riadky „6 × Názov“ z techniky eventu (ak je ponuka k eventu). */
  eventItems?: string
  /** Technika od iných firiem. */
  hire: HireContext
  onChange: (part: OfferPart) => void
  onRemove: () => void
  onMove: (direction: -1 | 1) => void
  onSaveTemplate?: () => void
}

const money = (value: number) => formatMoney(value, 'EUR')
const MODES: { id: PriceMode; label: string }[] = [
  { id: 'manual', label: 'Cenu napíšem' },
  { id: 'lines', label: 'Z techniky a položiek' },
]

/** Jedna časť ponuky (A, B… alebo A1, A2): texty, cena ručne alebo zo zoznamu techniky a vlastných položiek. */
export function PartEditor({ part, index, subIndex, equipment, defaultDays, tiers, remaining, eventItems, hire, onChange, onRemove, onMove, onSaveTemplate }: Props) {
  const [search, setSearch] = useState('')
  const [itemSearch, setItemSearch] = useState('')
  const set = (patch: Partial<OfferPart>) => onChange({ ...part, ...patch })
  const setLine = (id: string, patch: Partial<OfferLine>) => set({ lines: part.lines.map((line) => (line.id === id ? { ...line, ...patch } : line)) })
  const code = partCode(index, subIndex)
  const price = partPrice(part)
  const showDiscount = tiers.length > 0 || part.lines.some((line) => line.discountPct)
  // Zľava sa pri technike mení s počtom dní, kým ju človek neprepíše na inú.
  const setDays = (line: OfferLine, days: number) => {
    const automatic = line.equipmentId !== null && (line.discountPct ?? 0) === discountFor(tiers, line.days)
    setLine(line.id, automatic ? { days, discountPct: discountFor(tiers, days) || undefined } : { days })
  }
  const query = search.trim().toLowerCase()
  const found = query
    ? equipment
        .filter((item) => !isGone(item.status) && `${item.name} ${item.manufacturer} ${item.model}`.toLowerCase().includes(query))
        .slice(0, 8)
    : []
  const addGear = (item: Equipment) => {
    const existing = part.lines.find((line) => line.equipmentId === item.id)
    if (existing) setLine(existing.id, { quantity: existing.quantity + 1 })
    else set({ lines: [...part.lines, newLine({ equipmentId: item.id, label: [item.manufacturer, item.model].filter(Boolean).join(' ') || item.name, days: defaultDays, unitPrice: item.rentalPrice ?? 0, discountPct: discountFor(tiers, defaultDays) || undefined })] })
    setSearch('')
  }
  const addHired = (item: HiredLine) => {
    const line = newLine({ label: item.name, quantity: item.quantity, days: defaultDays, unitPrice: item.unitPrice })
    hire.onFrom(line.id, item.from)
    set({ lines: [...part.lines, line] })
  }
  const isSub = subIndex !== undefined
  // Zoznam (odrážky) sa dá klikať z vlastnej techniky: „2 × Názov“, ďalší klik pridá kus.
  const itemQuery = itemSearch.trim().toLowerCase()
  const itemFound = itemQuery
    ? equipment.filter((item) => !isGone(item.status) && `${item.name} ${item.manufacturer} ${item.model}`.toLowerCase().includes(itemQuery)).slice(0, 8)
    : []
  const addItem = (item: Equipment) => {
    const label = [item.manufacturer, item.model].filter(Boolean).join(' ') || item.name
    const rows = part.items.split('\n').filter((row) => row.trim())
    const index = rows.findIndex((row) => row.replace(/^\s*\d+\s*×\s*/, '').trim() === label)
    if (index >= 0) {
      const count = Number(/^\s*(\d+)\s*×/.exec(rows[index])?.[1] ?? 1)
      rows[index] = `${count + 1} × ${label}`
    } else rows.push(`1 × ${label}`)
    set({ items: rows.join('\n') })
    setItemSearch('')
  }

  return (
    <div className={cn('flex flex-col gap-3 rounded-xl border p-4', isSub ? 'bg-background' : 'bg-surface')}>
      <div className="flex items-center gap-2">
        <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-accent/15 px-2 text-sm font-semibold text-accent">{code}</span>
        <Field label={tf('Názov časti {0}', code)} hideLabel className="flex-1" placeholder={isSub ? tx('napr. Ozvučenie') : tx('napr. Kompletné technické zabezpečenie')} maxLength={160} value={part.title} onChange={(e) => set({ title: e.target.value })} />
        <Button variant="ghost" size="sm" aria-label={tf('Posunúť {0} vyššie', code)} onClick={() => onMove(-1)}>
          <ArrowUp className="size-4" aria-hidden />
        </Button>
        <Button variant="ghost" size="sm" aria-label={tf('Posunúť {0} nižšie', code)} onClick={() => onMove(1)}>
          <ArrowDown className="size-4" aria-hidden />
        </Button>
        {onSaveTemplate && (
          <Button variant="ghost" size="sm" title={tx('Uložiť ako šablónu')} aria-label={tf('Uložiť {0} ako šablónu', code)} onClick={onSaveTemplate}>
            <BookmarkPlus className="size-4" aria-hidden />
          </Button>
        )}
        <Button variant="ghost" size="sm" aria-label={tf('Odstrániť {0}', code)} onClick={() => window.confirm(tf('Odstrániť časť {0}?', code)) && onRemove()}>
          <Trash2 className="size-4" aria-hidden />
        </Button>
      </div>

      <TextareaField label={tx('Popis')} rows={2} maxLength={2000} placeholder={tx('Čo časť obsahuje – jedna-dve vety pre klienta.')} value={part.description} onChange={(e) => set({ description: e.target.value })} />
      <div>
        <TextareaField label={tx('Zoznam (jeden riadok = jedna odrážka)')} rows={3} maxLength={4000} placeholder={tx('napr.\n4 × Reprobox\n2 × Subwoofer')} value={part.items} onChange={(e) => set({ items: e.target.value })} />
        <div className="relative mt-1">
          <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" aria-hidden />
          <Field label={tx('Pridať do zoznamu z našej techniky')} hideLabel placeholder={tx('Pridať do zoznamu z našej techniky – hľadať…')} className="[&_input]:h-10 [&_input]:pl-9" value={itemSearch} onChange={(e) => setItemSearch(e.target.value)} />
        </div>
        {itemFound.length > 0 && (
          <ul className="mt-1 divide-y rounded-lg border text-sm">
            {itemFound.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => addItem(item)} className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-muted">
                  <Plus className="size-4 text-accent" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{item.name}</span>
                  <span className="text-xs text-muted-foreground">{item.quantity}{' '}{tx('ks')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-1 flex flex-wrap gap-2">
          {part.lines.length > 0 && (
            <button type="button" className="inline-flex items-center gap-1 text-xs text-accent hover:underline" onClick={() => set({ items: itemsFromLines(part.lines) })}>
              <ListPlus className="size-3.5" aria-hidden />{tx('Vyplniť z riadkov ceny')}</button>
          )}
          {eventItems && (
            <button type="button" className="inline-flex items-center gap-1 text-xs text-accent hover:underline" onClick={() => set({ items: [part.items.trim(), eventItems].filter(Boolean).join('\n') })}>
              <ListPlus className="size-3.5" aria-hidden />{tx('Pridať techniku z eventu')}</button>
          )}
        </div>
      </div>
      <Field label={tx('Cena zahŕňa')} maxLength={300} placeholder={tx('napr. dopravu, montáž, demontáž a obsluhu')} value={part.includes} onChange={(e) => set({ includes: e.target.value })} />

      <div className="rounded-lg border p-3">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{tx('Cena')}{' '}{code}</span>
          <div role="radiogroup" className="flex gap-1 rounded-lg bg-muted p-1">
            {MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                role="radio"
                aria-checked={part.priceMode === mode.id}
                onClick={() => set({ priceMode: mode.id })}
                className={cn('rounded-md px-2.5 py-1 text-xs font-medium', part.priceMode === mode.id ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
              >
                {tx(mode.label)}
              </button>
            ))}
          </div>
          <span className="ml-auto text-sm font-semibold tabular-nums">{price === null ? part.priceNote || '—' : money(price)}</span>
        </div>

        {part.priceMode === 'manual' ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <Field
              label={tx('Suma (€)')}
              type="number"
              min={0}
              step="0.01"
              value={part.price ?? ''}
              onChange={(e) => set({ price: e.target.value === '' ? null : Math.max(0, Number(e.target.value)) })}
            />
            <Field label={tx('Alebo text namiesto ceny')} placeholder={tx('napr. podľa dopytu')} maxLength={120} value={part.priceNote} onChange={(e) => set({ priceNote: e.target.value })} />
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {part.lines.length > 0 && (
              <div className="overflow-x-auto">
                <table className={cn('w-full text-sm', showDiscount ? 'min-w-[39rem]' : 'min-w-[34rem]')}>
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="pb-1 font-medium">{tx('Položka')}</th>
                      <th className="w-16 pb-1 font-medium">{tx('Ks')}</th>
                      <th className="w-16 pb-1 font-medium">{tx('Dni')}</th>
                      <th className="w-24 pb-1 font-medium">{tx('€ / ks / deň')}</th>
                      {showDiscount && <th className="w-20 pb-1 font-medium">{tx('Zľava %')}</th>}
                      <th className="w-24 pb-1 text-right font-medium">{tx('Spolu')}</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody>
                    {part.lines.map((line) => (
                      <tr key={line.id} className="align-top">
                        <td className="pr-1 pb-1">
                          <input aria-label={tx('Položka')} className="h-8 w-full rounded-md border bg-background px-2" value={line.label} maxLength={160} onChange={(e) => setLine(line.id, { label: e.target.value })} />
                          {hire.from[line.id] && (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2 pt-1 text-xs text-muted-foreground">
                              <span>{tf('od: {0}', hire.from[line.id].supplier)}</span>
                              <label className="flex items-center gap-1">
                                {tx('platíte € / ks / deň')}
                                <input
                                  aria-label={tf('Koľko platíte za {0}', line.label)}
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  className="h-7 w-20 rounded-md border bg-background px-1.5 text-right text-foreground"
                                  value={hire.from[line.id].cost ?? ''}
                                  onChange={(e) => hire.onFrom(line.id, { ...hire.from[line.id], cost: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value) || 0) })}
                                />
                              </label>
                            </div>
                          )}
                        </td>
                        <td className="pr-1 pb-1">
                          <input aria-label={tx('Kusov')} type="number" min={0} className="h-8 w-full rounded-md border bg-background px-1.5 text-right" value={line.quantity} onChange={(e) => setLine(line.id, { quantity: Math.max(0, Number(e.target.value) || 0) })} />
                        </td>
                        <td className="pr-1 pb-1">
                          <input aria-label={tx('Dní')} type="number" min={0} className="h-8 w-full rounded-md border bg-background px-1.5 text-right" value={line.days} onChange={(e) => setDays(line, Math.max(0, Number(e.target.value) || 0))} />
                        </td>
                        <td className="pr-1 pb-1">
                          <input aria-label={tx('Cena za kus a deň')} type="number" min={0} step="0.01" className="h-8 w-full rounded-md border bg-background px-1.5 text-right" value={line.unitPrice} onChange={(e) => setLine(line.id, { unitPrice: Math.max(0, Number(e.target.value) || 0) })} />
                        </td>
                        {showDiscount && (
                          <td className="pr-1 pb-1">
                            <input aria-label={tx('Zľava v %')} type="number" min={0} max={100} step="0.01" className="h-8 w-full rounded-md border bg-background px-1.5 text-right" value={line.discountPct ?? ''} onChange={(e) => setLine(line.id, { discountPct: Math.min(100, Math.max(0, Number(e.target.value) || 0)) || undefined })} />
                          </td>
                        )}
                        <td className="pt-1.5 pb-1 text-right tabular-nums">{money(lineTotal(line))}</td>
                        <td className="pb-1 text-right">
                          <button type="button" aria-label={tf('Odobrať {0}', line.label)} className="rounded p-1 text-muted-foreground hover:bg-muted" onClick={() => set({ lines: part.lines.filter((item) => item.id !== line.id) })}>
                            <X className="size-4" aria-hidden />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" aria-hidden />
              <Field label={tx('Pridať techniku zo skladu')} hideLabel placeholder={tx('Pridať techniku zo skladu – hľadať názov…')} className="[&_input]:pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            {found.length > 0 && (
              <ul className="divide-y rounded-lg border text-sm">
                {found.map((item) => {
                  const cost = withDiscount((item.rentalPrice ?? 0) * defaultDays, discountFor(tiers, defaultDays))
                  const over = remaining !== null && cost > remaining
                  return (
                    <li key={item.id}>
                      <button type="button" onClick={() => addGear(item)} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-muted">
                        <Plus className="size-4 text-accent" aria-hidden />
                        <span className="min-w-0 flex-1 truncate">{item.name}</span>
                        <span className={cn('text-xs tabular-nums', over ? 'text-destructive' : 'text-muted-foreground')}>
                          {item.rentalPrice ? tf('{0} / deň{1}', money(item.rentalPrice), over ? tx(' · nad rozpočet') : '') : tx('bez ceny prenájmu')}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            <Button variant="outline" size="sm" className="self-start" onClick={() => set({ lines: [...part.lines, newLine({ days: 1 })] })}>
              <Plus className="size-4" aria-hidden />{tx('Vlastná položka (doprava, technik…)')}</Button>
            <HiredGearForm hire={hire} onAdd={addHired} />
          </div>
        )}
      </div>

      {!isSub && (
        <PartChildren
          part={part}
          index={index}
          equipment={equipment}
          defaultDays={defaultDays}
          tiers={tiers}
          remaining={remaining}
          eventItems={eventItems}
          hire={hire}
          onChange={(parts) => set({ parts })}
        />
      )}
    </div>
  )
}

/** Podčasti A1, A2… s tlačidlom na pridanie. */
function PartChildren({ part, index, equipment, defaultDays, tiers, remaining, eventItems, hire, onChange }: { part: OfferPart; index: number; equipment: Equipment[]; defaultDays: number; tiers: DiscountTier[]; remaining: number | null; eventItems?: string; hire: HireContext; onChange: (parts: OfferPart[]) => void }) {
  const move = (from: number, direction: -1 | 1) => {
    const to = from + direction
    if (to < 0 || to >= part.parts.length) return
    const next = [...part.parts]
    ;[next[from], next[to]] = [next[to], next[from]]
    onChange(next)
  }
  return (
    <div className="flex flex-col gap-3 border-l pl-3">
      {part.parts.map((child, subIndex) => (
        <PartEditor
          key={child.id}
          part={child}
          index={index}
          subIndex={subIndex}
          equipment={equipment}
          defaultDays={defaultDays}
          tiers={tiers}
          remaining={remaining}
          eventItems={eventItems}
          hire={hire}
          onChange={(next) => onChange(part.parts.map((item) => (item.id === child.id ? next : item)))}
          onRemove={() => onChange(part.parts.filter((item) => item.id !== child.id))}
          onMove={(direction) => move(subIndex, direction)}
        />
      ))}
      <Button variant="ghost" size="sm" className="self-start" onClick={() => onChange([...part.parts, emptyPart()])}>
        <Plus className="size-4" aria-hidden />{tx('Pridať podčasť')}{' '}{partCode(index, part.parts.length)}
      </Button>
    </div>
  )
}
