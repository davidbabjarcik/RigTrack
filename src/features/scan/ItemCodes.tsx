import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Barcode, Trash2 } from 'lucide-react'
import { lazy, Suspense, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useCases } from '@/features/cases/useCases'
import { caseTitle } from '@/features/cases/model'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import type { Equipment } from '@/features/equipment/model'
import { tf, tx } from '@/lib/i18n'
import { isProductCode, isUsableCode, nextUnitWithoutCode, normalizeCode, type ItemCode } from './codes'
import { units } from './inventory'
import { addItemCode, codeKeys, deleteItemCode, useItemCodes } from './codesApi'
import { parseQr } from './qr'

const LiveScanner = lazy(() => import('./LiveScanner').then((module) => ({ default: module.LiveScanner })))

type Props = {
  companyId: string
  canEdit: boolean
  /** Technika (prípadne jeden jej kus), alebo case. */
  target: { equipment: Equipment; unit: number | null } | { caseId: string }
}

/** Čiarové kódy a RFID čipy nalepené na technike alebo case. Pri technike po kusoch dostane každý kus svoj. */
export function ItemCodes({ companyId, canEdit, target }: Props) {
  const queryClient = useQueryClient()
  const [scanning, setScanning] = useState(false)
  const codes = useItemCodes(companyId)
  const cases = useCases(companyId)
  // Na meno veci, ktorá už kód má.
  const all = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId), enabled: scanning })
  // Čipy z RFID čítačky prichádzajú rýchlo za sebou, zoznam z databázy by nestíhal.
  const added = useRef<ItemCode[]>([])
  const remove = useMutation({
    mutationFn: deleteItemCode,
    onSuccess: (_, id) => {
      added.current = added.current.filter((item) => item.id !== id)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: codeKeys.list(companyId) }),
  })

  const equipment = 'equipment' in target ? target.equipment : null
  const focusUnit = 'equipment' in target ? target.unit : null
  const caseId = 'caseId' in target ? target.caseId : null
  const isMine = (item: ItemCode) => (equipment ? item.equipmentId === equipment.id : item.caseId === caseId)
  const byUnit = Boolean(equipment?.trackUnits && equipment.quantity > 1)
  const mine = (codes.data ?? [])
    .filter((item) => isMine(item) && (focusUnit === null || item.unit === null || item.unit === focusUnit))
    .sort((a, b) => (a.unit ?? 0) - (b.unit ?? 0) || a.code.localeCompare(b.code))

  const nameOf = (item: ItemCode) => {
    if (item.caseId) {
      const box = cases.data?.find((candidate) => candidate.id === item.caseId)
      return box ? caseTitle(box) : tx('case v koši')
    }
    const name = all.data?.find((candidate) => candidate.id === item.equipmentId)?.name ?? tx('technika v koši')
    return item.unit ? `${name} #${item.unit}` : name
  }

  const assign = async (text: string): Promise<string> => {
    if (parseQr(text)) return tx('✗ Toto je QR štítok z RigTracku, ten sa priraďovať nemusí.')
    const code = normalizeCode(text)
    if (!isUsableCode(code)) return tx('✗ Kód musí mať 3 až 200 znakov.')
    const saved = codes.data ?? []
    const known = [...saved, ...added.current.filter((item) => !saved.some((other) => other.id === item.id))]
    const holder = known.find((item) => item.code === code)
    if (holder) return tf(isMine(holder) ? 'Tento kód už je uložený: {0}' : '✗ Tento kód už má {0}.', nameOf(holder))
    // Kód výrobku z obalu majú všetky kusy rovnaký, preto patrí celej položke.
    const product = isProductCode(code)
    let unit: number | null = null
    if (equipment && byUnit && !product) {
      unit = focusUnit ?? nextUnitWithoutCode(units(equipment), known.filter(isMine))
      if (unit === null) return tx('✗ Každý kus už svoj kód má.')
    }
    try {
      added.current.push(await addItemCode(companyId, { code, equipmentId: equipment?.id ?? null, unit, caseId }))
    } catch (error) {
      return (error as { code?: string }).code === '23505' ? tx('✗ Tento kód už má iná technika alebo case, možno v koši.') : tx('✗ Kód sa neuložil. Skúste to znova.')
    }
    return unit ? tf('✓ Kus #{0} má kód {1}', unit, code) : tf('✓ Uložené: {0}', code)
  }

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
            onResult={assign}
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
