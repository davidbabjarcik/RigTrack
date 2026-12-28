import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Barcode, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { useCompany } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { isGone, type Equipment } from '@/features/equipment/model'
import { useEquipmentLookups } from '@/features/equipment/useEquipmentLookups'
import { tf, tx } from '@/lib/i18n'
import { codesByUnit, useAssignCode } from './assignCode'
import { isLabelCode } from './codes'
import { codeKeys } from './codesApi'
import { LiveScanner } from './LiveScanner'
import { parseQr } from './qr'

/** Hromadné priradenie: vyberiete viac druhov techniky a kódy či čipy im priraďujete za sebou, bez otvárania každej položky. */
export function BulkCodesPage() {
  const company = useCompany().active!
  const companyId = company.companyId
  const queryClient = useQueryClient()
  const { categories } = useEquipmentLookups(companyId)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const [scanning, setScanning] = useState(false)
  const { codes, known, assign } = useAssignCode(companyId, true)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [withoutOnly, setWithoutOnly] = useState(true)
  // Poradie, v akom sa bude skenovať.
  const [chosen, setChosen] = useState<string[]>([])
  const [activeId, setActiveId] = useState('')

  const counts = useMemo(() => {
    const result = new Map<string, number>()
    for (const item of known) if (item.equipmentId && !isLabelCode(item.code)) result.set(item.equipmentId, (result.get(item.equipmentId) ?? 0) + 1)
    return result
  }, [known])

  if (equipment.isPending || codes.isPending) return <LoadingBlock />
  if (equipment.isError || codes.isError) return <ErrorBlock message={tx('Techniku alebo kódy sa nepodarilo načítať. Skúste to znova.')} />

  const pieceOf = (id: string) => equipment.data.find((item) => item.id === id)
  const picked = chosen.map(pieceOf).filter((item): item is Equipment => item !== undefined)
  const active = picked.find((item) => item.id === activeId) ?? picked[0]
  const at = active ? picked.indexOf(active) : -1
  const query = search.trim().toLowerCase()
  const visible = equipment.data
    .filter((item) => !isGone(item.status))
    .filter((item) => !categoryId || item.categoryId === categoryId)
    .filter((item) => !withoutOnly || !counts.has(item.id) || chosen.includes(item.id))
    .filter((item) => !query || `${item.name} ${item.manufacturer} ${item.model}`.toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name, 'sk', { numeric: true }))
  const addable = visible.filter((item) => !chosen.includes(item.id))
  const status = (item: Equipment) => tf('Kódy: {0}, kusy: {1}', counts.get(item.id) ?? 0, item.quantity)
  const toggle = (id: string) => setChosen((list) => (list.includes(id) ? list.filter((other) => other !== id) : [...list, id]))

  const onScan = async (text: string): Promise<string> => {
    // QR štítok z RigTracku prepne na svoju techniku, aj keď ešte nebola vybraná.
    const label = parseQr(text)
    if (label?.kind === 'equipment') {
      const piece = pieceOf(label.id)
      if (!piece) return tx('✗ Toto v evidencii nie je.')
      setChosen((list) => (list.includes(piece.id) ? list : [...list, piece.id]))
      setActiveId(piece.id)
      return tf('Teraz skenujete: {0}', piece.name)
    }
    return active ? assign(text, { equipment: active, unit: null }) : tx('✗ Najprv vyberte techniku.')
  }

  return (
    <>
      <PageHeader
        title={tx('Hromadné priradenie kódov')}
        description={tx('Vyberte viac druhov techniky a priraďujte im čiarové kódy alebo RFID čipy za sebou.')}
        action={
          <Button
            disabled={picked.length === 0}
            onClick={() => {
              setActiveId(active?.id ?? '')
              setScanning(true)
            }}
          >
            <Barcode className="size-4" aria-hidden />{tx('Začať skenovať')}
          </Button>
        }
      />

      <section className="mb-5">
        <h2 className="mb-2 text-sm font-medium">{tf('Vybrané ({0})', picked.length)}</h2>
        {picked.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tx('Vyberte techniku zo zoznamu nižšie. Skenovať budete v poradí, v akom ju vyberiete.')}</p>
        ) : (
          <ol className="divide-y rounded-xl border bg-surface text-sm">
            {picked.map((item, index) => (
              <li key={item.id} className="flex items-center gap-3 px-3 py-2">
                <span className="w-6 shrink-0 text-right text-muted-foreground tabular-nums">{index + 1}.</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium break-words">{item.name}</span>
                  <span className="block text-muted-foreground">{status(item)}</span>
                </span>
                <Button variant="ghost" size="sm" aria-label={tf('Odobrať zo zoznamu: {0}', item.name)} onClick={() => toggle(item.id)}>
                  <X className="size-4" aria-hidden />
                </Button>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section>
        <div className="mb-3 grid gap-3 sm:grid-cols-2">
          <Field label={tx('Hľadať')} placeholder={tx('Názov, výrobca alebo model')} value={search} onChange={(e) => setSearch(e.target.value)} />
          <SelectField label={tx('Kategória')} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">{tx('Všetky')}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </SelectField>
        </div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4" checked={withoutOnly} onChange={(e) => setWithoutOnly(e.target.checked)} />
            {tx('Len technika bez kódu')}
          </label>
          {addable.length > 0 && (
            <Button size="sm" variant="outline" onClick={() => setChosen((list) => [...list, ...addable.map((item) => item.id)])}>
              {tf('Vybrať zobrazené ({0})', addable.length)}
            </Button>
          )}
        </div>
        {visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tx('Nič sa nenašlo.')}</p>
        ) : (
          <ul className="max-h-[28rem] divide-y overflow-y-auto rounded-xl border bg-surface text-sm">
            {visible.map((item) => (
              <li key={item.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-muted">
                  <input type="checkbox" className="size-4 shrink-0" checked={chosen.includes(item.id)} onChange={() => toggle(item.id)} />
                  <span className="min-w-0 flex-1 break-words">{item.name}</span>
                  <span className="shrink-0 text-muted-foreground">{status(item)}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      {scanning && active && (
        <LiveScanner
          title={tx('Priradiť kódy')}
          hint={codesByUnit(active) ? tx('Skenujte kusy za sebou. Každý kód dostane ďalší kus, ktorý ešte svoj nemá.') : tx('Skenujte kódy alebo čipy za sebou. Všetky dostane táto technika.')}
          onResult={onScan}
          onClose={() => {
            setScanning(false)
            void queryClient.invalidateQueries({ queryKey: codeKeys.list(companyId) })
          }}
          footer={(busy) => (
            <div className="mx-auto flex w-full max-w-md items-center gap-2 px-4 pb-3">
              <Button variant="outline" className="bg-black text-white" aria-label={tx('Predošlá technika')} disabled={busy || at <= 0} onClick={() => setActiveId(picked[at - 1].id)}>
                <ChevronLeft className="size-4" aria-hidden />
              </Button>
              <div className="min-w-0 flex-1 text-center" aria-live="polite">
                <p className="font-medium break-words">{active.name}</p>
                <p className="text-sm text-white/80">
                  {busy ? tx('Ukladám…') : status(active)} ({at + 1}/{picked.length})
                </p>
              </div>
              <Button variant="outline" className="bg-black text-white" aria-label={tx('Ďalšia technika')} disabled={busy || at >= picked.length - 1} onClick={() => setActiveId(picked[at + 1].id)}>
                <ChevronRight className="size-4" aria-hidden />
              </Button>
            </div>
          )}
        />
      )}
    </>
  )
}
