import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Barcode, Trash2 } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Button } from '@/components/ui/button'
import { tf, tx } from '@/lib/i18n'
import { codesByUnit, useAssignCode, type CodeTarget } from './assignCode'
import type { ItemCode } from './codes'
import { codeKeys, deleteItemCode } from './codesApi'

const LiveScanner = lazy(() => import('./LiveScanner').then((module) => ({ default: module.LiveScanner })))

type Props = {
  companyId: string
  canEdit: boolean
  target: CodeTarget
}

/** Čiarové kódy a RFID čipy nalepené na technike alebo case. Pri technike po kusoch dostane každý kus svoj. */
export function ItemCodes({ companyId, canEdit, target }: Props) {
  const queryClient = useQueryClient()
  const [scanning, setScanning] = useState(false)
  const { codes, assign, forget } = useAssignCode(companyId, scanning)
  const remove = useMutation({
    mutationFn: deleteItemCode,
    onSuccess: (_, id) => forget(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: codeKeys.list(companyId) }),
  })

  const equipment = 'equipment' in target ? target.equipment : null
  const focusUnit = 'equipment' in target ? target.unit : null
  const caseId = 'caseId' in target ? target.caseId : null
  const isMine = (item: ItemCode) => (equipment ? item.equipmentId === equipment.id : item.caseId === caseId)
  const byUnit = equipment !== null && codesByUnit(equipment)
  const mine = (codes.data ?? [])
    .filter((item) => isMine(item) && (focusUnit === null || item.unit === null || item.unit === focusUnit))
    .sort((a, b) => (a.unit ?? 0) - (b.unit ?? 0) || a.code.localeCompare(b.code))

  const scan = (text: string) => assign(text, equipment ? { equipment, unit: focusUnit } : { caseId: caseId! })

  if (codes.isError || (mine.length === 0 && !canEdit)) return null
  const hint = !equipment
    ? tx('Naskenujte kód alebo čip, ktorý už na case je. Skener ho potom spozná rovnako ako QR štítok.')
    : byUnit && focusUnit === null
      ? tx('Skenujte kusy za sebou. Každý kód dostane ďalší kus, ktorý ešte svoj nemá.')
      : tx('Naskenujte kód alebo čip, ktorý už na technike je. Skener ho potom spozná rovnako ako QR štítok.')

  return (
    <section className="mt-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          {tx('Čiarové kódy a RFID')}
          {mine.length > 0 && ` (${mine.length})`}
        </h2>
        {canEdit && (
          <Button size="sm" variant="outline" disabled={codes.isPending} onClick={() => setScanning(true)}>
            <Barcode className="size-4" aria-hidden />{tx('Priradiť kód')}
          </Button>
        )}
      </div>
      {mine.length === 0 ? (
        <p className="text-sm text-muted-foreground">{hint}</p>
      ) : (
        <ul className="max-h-80 divide-y overflow-y-auto rounded-xl border bg-surface">
          {mine.map((item) => (
            <li key={item.id} className="flex items-center gap-3 px-4 py-2">
              {byUnit && <span className="w-24 shrink-0 text-sm text-muted-foreground">{item.unit ? tf('Kus #{0}', item.unit) : tx('Celá položka')}</span>}
              <span className="min-w-0 flex-1 font-mono text-sm break-all">{item.code}</span>
              {canEdit && (
                <Button variant="ghost" size="sm" className="-mr-2" aria-label={tf('Odstrániť kód {0}', item.code)} disabled={remove.isPending} onClick={() => window.confirm(tf('Odstrániť kód {0}? Skener ho prestane poznať.', item.code)) && remove.mutate(item.id)}>
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {remove.isError && <p role="alert" className="mt-2 text-sm text-destructive">{tx('Kód sa nepodarilo odstrániť.')}</p>}
      {scanning && (
        <Suspense fallback={null}>
          <LiveScanner
            title={tx('Priradiť kód')}
            hint={hint}
            onResult={scan}
            onClose={() => {
              setScanning(false)
              void queryClient.invalidateQueries({ queryKey: codeKeys.list(companyId) })
            }}
          />
        </Suspense>
      )}
    </section>
  )
}
