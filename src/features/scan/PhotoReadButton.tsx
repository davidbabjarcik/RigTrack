import { Camera, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { tf, tx } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = {
  /** Text tlačidla, napr. „MAC zo štítku“. */
  label: string
  /** Čo z fotky vytiahnuť (kandidáti v poradí podľa istoty). */
  read: (photo: File) => Promise<string[]>
  onPick: (value: string) => void
  /** Ako ukázať kandidáta v ponuke. */
  format?: (value: string) => string
  /** Správa, keď sa nič nenašlo. */
  empty: string
  /** Aj pri jednom kandidátovi sa opýtať (napr. stav počítadla – nech ho človek vidí). */
  confirm?: boolean
  /** Len ikona (text tlačidla ostane pre čítačky obrazovky), napr. v riadku kusu. */
  compact?: boolean
  className?: string
}

/**
 * Odfotenie štítku alebo displeja a výber hodnoty, ktorú appka na fotke našla.
 * Text sa číta priamo v telefóne, fotka sa nikam neposiela ani neukladá.
 */
export function PhotoReadButton({ label, read: readValues, onPick, format = (value) => value, empty, confirm = false, compact = false, className }: Props) {
  const [state, setState] = useState<'idle' | 'reading' | 'none' | 'failed'>('idle')
  const [found, setFound] = useState<string[]>([])

  async function read(file: File) {
    setState('reading')
    setFound([])
    try {
      const values = await readValues(file)
      if (values.length === 1 && !confirm) {
        onPick(values[0])
        setState('idle')
      } else {
        setFound(values)
        setState(values.length === 0 ? 'none' : 'idle')
      }
    } catch {
      setState('failed')
    }
  }

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label
        title={compact ? label : undefined}
        className={cn(
          'inline-flex cursor-pointer items-center gap-2 self-start rounded-lg border bg-surface text-sm font-medium hover:bg-muted',
          compact ? 'size-9 justify-center' : 'h-8 px-3',
          state === 'reading' && 'pointer-events-none opacity-60',
        )}
      >
        {state === 'reading' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Camera className="size-4" aria-hidden />}
        <span className={cn(compact && 'sr-only')}>{state === 'reading' ? tx('Čítam fotku…') : label}</span>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          disabled={state === 'reading'}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file && file.type.startsWith('image/') && file.size <= 25 * 1024 * 1024) void read(file)
          }}
        />
      </label>
      {found.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">{tx('Na fotke som našiel:')}</span>
          {found.map((value) => (
            <Button
              key={value}
              size="sm"
              variant="outline"
              className="font-mono"
              aria-label={tf('Použiť {0}', format(value))}
              onClick={() => {
                onPick(value)
                setFound([])
              }}
            >
              {format(value)}
            </Button>
          ))}
        </div>
      )}
      {state === 'none' && <p className="text-sm text-muted-foreground">{empty}</p>}
      {state === 'failed' && <p role="alert" className="text-sm text-destructive">{tx('Fotku sa nepodarilo prečítať. Skúste to znova alebo hodnotu opíšte.')}</p>}
    </div>
  )
}
