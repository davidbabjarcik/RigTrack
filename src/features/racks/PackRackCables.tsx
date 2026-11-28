import { useQuery } from '@tanstack/react-query'
import { Cable as CableIcon, Check } from 'lucide-react'
import { useState } from 'react'
import { tf, tx } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { fetchRacks, rackKeys } from './api'
import { eventCables } from './links'

const storageKey = (eventId: string) => `rigtrack.packCables.${eventId}`
const readTicks = (eventId: string): string[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey(eventId)) ?? '[]')
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

/**
 * Káble z rackov akcie v pack liste: súhrn podľa typu a dĺžky na zbalenie.
 * Odškrtnutie sa pamätá len v tomto zariadení (káble nemajú vlastné kusy v sklade).
 */
export function PackRackCables({ companyId, eventId, enabled }: { companyId: string; eventId: string; enabled: boolean }) {
  const racks = useQuery({ queryKey: rackKeys.list(companyId), queryFn: () => fetchRacks(companyId), enabled, retry: false })
  const [ticks, setTicks] = useState<string[]>(() => readTicks(eventId))
  const cables = eventCables(racks.data ?? [], eventId)
  if (cables.total.length === 0) return null
  const toggle = (key: string) => {
    const next = ticks.includes(key) ? ticks.filter((item) => item !== key) : [...ticks, key]
    setTicks(next)
    try {
      localStorage.setItem(storageKey(eventId), JSON.stringify(next))
    } catch {
      // Bez úložiska sa odškrtnutie len nezapamätá.
    }
  }
  return (
    <section className="mt-4" aria-label={tx('Káble z rackov')}>
      <h2 className="mb-1 flex items-center gap-2 font-semibold">
        <CableIcon className="size-4" aria-hidden />
        {tf('Káble z rackov ({0})', cables.count)}
      </h2>
      <p className="mb-2 text-sm text-muted-foreground">{tf('Racky: {0}', cables.racks.join(', '))}</p>
      <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
        {cables.total.map((row) => {
          const checked = ticks.includes(row.key)
          return (
            <li key={row.key}>
              <button type="button" onClick={() => toggle(row.key)} aria-pressed={checked} className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left hover:bg-muted">
                <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-md border-2', checked ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-muted-foreground/40')}>
                  {checked && <Check className="size-5" aria-hidden />}
                </span>
                <span className={cn('font-medium', checked && 'text-muted-foreground line-through')}>{row.text(tx)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-1 text-xs text-muted-foreground">{tx('Odškrtnutie káblov sa pamätá len v tomto zariadení.')}</p>
    </section>
  )
}
