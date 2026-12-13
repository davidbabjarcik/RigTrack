import { Camera, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { tx } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/**
 * Odfotenie štítku a výber MAC adresy, ktorú appka na ňom našla (štítky mávajú aj dve – Wi-Fi a LAN).
 * Text sa číta priamo v telefóne, fotka sa nikam neposiela ani neukladá.
 */
export function MacLabelButton({ onPick, className }: { onPick: (mac: string) => void; className?: string }) {
  const [state, setState] = useState<'idle' | 'reading' | 'none' | 'failed'>('idle')
  const [found, setFound] = useState<string[]>([])

  async function read(file: File) {
    setState('reading')
    setFound([])
    try {
      const { readMacsFromImage } = await import('./macLabel')
      const macs = await readMacsFromImage(file)
      if (macs.length === 1) {
        onPick(macs[0])
        setState('idle')
      } else {
        setFound(macs)
        setState(macs.length === 0 ? 'none' : 'idle')
      }
    } catch {
      setState('failed')
    }
  }

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label
        className={cn(
          'inline-flex h-8 cursor-pointer items-center gap-2 self-start rounded-lg border bg-surface px-3 text-sm font-medium hover:bg-muted',
          state === 'reading' && 'pointer-events-none opacity-60',
        )}
      >
        {state === 'reading' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Camera className="size-4" aria-hidden />}
        {state === 'reading' ? tx('Čítam štítok…') : tx('MAC zo štítku')}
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
      {found.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">{tx('Na štítku je viac adries:')}</span>
          {found.map((mac) => (
            <Button
              key={mac}
              size="sm"
              variant="outline"
              className="font-mono"
              onClick={() => {
                onPick(mac)
                setFound([])
              }}
            >
              {mac}
            </Button>
          ))}
        </div>
      )}
      {state === 'none' && <p className="text-sm text-muted-foreground">{tx('Na fotke som MAC adresu nenašiel. Odfoťte štítok zblízka a ostro, alebo ju opíšte.')}</p>}
      {state === 'failed' && <p role="alert" className="text-sm text-destructive">{tx('Štítok sa nepodarilo prečítať. Skúste to znova alebo adresu opíšte.')}</p>}
    </div>
  )
}
