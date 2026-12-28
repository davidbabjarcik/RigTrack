import { ScanLine } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useCompany } from '@/features/companies/company-context'
import { useT, tx } from '@/lib/i18n'
import { useScanTarget } from './codesApi'
import { qrPath } from './qr'

// Skener (kamera, dekódovanie QR) sa načíta až po ťuknutí na Skenovať.
const LiveScanner = lazy(() => import('./LiveScanner').then((module) => ({ default: module.LiveScanner })))

/** „Skenovať“: QR, čiarový kód alebo čip otvorí detail techniky alebo case. */
export function ScanButton({ label = tx('Skenovať'), compact = false }: { label?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" className={compact ? 'max-sm:px-3' : undefined} onClick={() => setOpen(true)}>
        <ScanLine className="size-4" aria-hidden />
        {/* compact: na mobile len ikona (text ostane pre čítačky), aby sa tlačidlá zmestili do riadku. */}
        <span className={compact ? 'max-sm:sr-only' : undefined}>{label}</span>
      </Button>
      {open && (
        <Suspense fallback={null}>
          <OpenScanner onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  )
}

/** Kódy firmy sa načítajú až po otvorení skenera. */
function OpenScanner({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const t = useT()
  const scan = useScanTarget(useCompany().active!.companyId)
  return (
    <LiveScanner
      title={t('Skenovať štítok', 'Scan a label')}
      onClose={onClose}
      onResult={(text) => {
        const target = scan.resolve(text)
        if (!target) return scan.unknown
        onClose()
        navigate(qrPath(target))
      }}
    />
  )
}
