import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { tf, tx } from '@/lib/i18n'

/** Zapnuté filtre pri zatvorenom paneli; klik na štítok ten jeden vypne. */
export function FilterChips<T extends object>({ chips, onClear, children }: { chips: [label: string, clear: T][]; onClear: (clear: T) => void; children?: ReactNode }) {
  if (chips.length === 0) return null
  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label={tx('Zapnuté filtre')}>
      {chips.map(([label, clear]) => (
        <li key={Object.keys(clear)[0]}>
          <button type="button" className="inline-flex items-center gap-1 rounded-full border bg-surface px-3 py-1 text-sm hover:bg-muted" aria-label={tf('Zrušiť filter: {0}', label)} onClick={() => onClear(clear)}>
            {label}
            <X className="size-3.5 text-muted-foreground" aria-hidden />
          </button>
        </li>
      ))}
      {children && <li>{children}</li>}
    </ul>
  )
}
