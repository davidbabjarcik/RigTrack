import { PhotoReadButton } from '@/features/scan/PhotoReadButton'
import { tx } from '@/lib/i18n'

/** MAC zo štítku (štítky mávajú aj dve – Wi-Fi a LAN). Fotka sa číta v zariadení. */
export function MacLabelButton({ onPick, className }: { onPick: (mac: string) => void; className?: string }) {
  return (
    <PhotoReadButton
      label={tx('MAC zo štítku')}
      read={async (photo) => (await import('./macLabel')).readMacsFromImage(photo)}
      onPick={onPick}
      empty={tx('Na fotke som MAC adresu nenašiel. Odfoťte štítok zblízka a ostro, alebo ju opíšte.')}
      className={className}
    />
  )
}
