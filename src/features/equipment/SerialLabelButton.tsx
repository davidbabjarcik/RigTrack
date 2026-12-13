import { PhotoReadButton } from '@/features/scan/PhotoReadButton'
import { tx } from '@/lib/i18n'

/** Sériové číslo zo štítku (text za „S/N“, „Serial No.“ alebo čiarový kód). Fotka sa číta v zariadení. */
export function SerialLabelButton({ onPick, label, compact, className }: { onPick: (serial: string) => void; label?: string; compact?: boolean; className?: string }) {
  return (
    <PhotoReadButton
      label={label ?? tx('Sériové číslo zo štítku')}
      compact={compact}
      read={async (photo) => {
        const [{ readPhoto }, { findSerials }] = await Promise.all([import('@/features/scan/photoText'), import('@/features/scan/labelText')])
        const { codes, text } = await readPhoto(photo)
        return findSerials(text, codes)
      }}
      onPick={onPick}
      empty={tx('Na fotke som sériové číslo nenašiel. Odfoťte štítok s popisom „S/N“ alebo „Serial“ zblízka, alebo ho opíšte.')}
      className={className}
    />
  )
}
