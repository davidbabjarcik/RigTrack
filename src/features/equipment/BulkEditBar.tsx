import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/field'
import { staffKeys } from '@/features/staff/api'
import { OwnerSelect } from '@/features/staff/OwnerSelect'
import { tx, tf } from '@/lib/i18n'
import { equipmentKeys, resolveOwner, updateEquipmentFields } from './api'
import type { Lookup } from './model'

/** Hodnota výberu „tento údaj nemeniť“. */
const KEEP = 'keep'

type Props = {
  companyId: string
  /** Označené a práve zobrazené položky – zmena sa dotkne len ich. */
  ids: string[]
  shown: number
  categories: Lookup[]
  locations: Lookup[]
  onSelectAll: () => void
  onClear: () => void
  onClose: () => void
}

/** Lišta hromadnej úpravy: kategória, umiestnenie a vlastník pre viac položiek techniky naraz. */
export function BulkEditBar({ companyId, ids, shown, categories, locations, onSelectAll, onClear, onClose }: Props) {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [category, setCategory] = useState(KEEP)
  const [location, setLocation] = useState(KEEP)
  const [owner, setOwner] = useState(KEEP)
  const save = useMutation({
    mutationFn: async (chosen: string[]) => {
      await updateEquipmentFields(companyId, chosen, {
        ...(category !== KEEP && { category_id: category || null }),
        ...(location !== KEEP && { location_id: location || null }),
        ...(owner !== KEEP && { owner_staff_id: await resolveOwner(companyId, owner) }),
      })
      return chosen.length
    },
    onSuccess: () => {
      setEditing(false)
      setCategory(KEEP)
      setLocation(KEEP)
      setOwner(KEEP)
      onClear()
    },
    // Aj po chybe: časť položiek sa mohla zmeniť. Na načítanie sa nečaká.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: equipmentKeys.list(companyId) })
      // Novému vlastníkovi bez karty sa pri uložení založila.
      void queryClient.invalidateQueries({ queryKey: staffKeys.list(companyId) })
    },
  })
  const nothing = category === KEEP && location === KEEP && owner === KEEP

  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 mt-3 flex max-h-[calc(100dvh-9rem)] flex-col gap-3 overflow-y-auto rounded-xl border bg-surface p-3 shadow-md md:bottom-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="flex-1 text-sm font-medium" role="status">
          {save.isSuccess && ids.length === 0 ? tf('Uložené. Položiek: {0}', save.data) : tf('Označené: {0}', ids.length)}
        </p>
        {ids.length < shown && (
          <Button variant="ghost" size="sm" aria-label={tf('Označiť všetky ({0})', shown)} onClick={onSelectAll}>{tf('Všetky ({0})', shown)}</Button>
        )}
        <Button size="sm" disabled={ids.length === 0} aria-expanded={editing} onClick={() => setEditing(!editing)}>{tx('Zmeniť')}</Button>
        <Button variant="outline" size="sm" onClick={onClose}>{tx('Hotovo')}</Button>
      </div>
      {editing && ids.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <SelectField label={tx('Kategória')} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value={KEEP}>{tx('Nemeniť')}</option>
            <option value="">{tx('Bez kategórie')}</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </SelectField>
          <SelectField label={tx('Umiestnenie')} value={location} onChange={(e) => setLocation(e.target.value)}>
            <option value={KEEP}>{tx('Nemeniť')}</option>
            <option value="">{tx('Bez umiestnenia')}</option>
            {locations.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </SelectField>
          <OwnerSelect companyId={companyId} keepOption={{ value: KEEP, label: tx('Nemeniť') }} value={owner} onChange={(e) => setOwner(e.target.value)} />
          <Button
            className="sm:col-span-3"
            disabled={nothing || save.isPending}
            onClick={() => window.confirm(tf('Naozaj zmeniť údaje? Položiek: {0}. Pôvodné hodnoty sa prepíšu.', ids.length)) && save.mutate(ids)}
          >
            {save.isPending ? tx('Ukladám…') : tf('Uložiť ({0})', ids.length)}
          </Button>
        </div>
      )}
      {save.isError && <p role="alert" className="text-sm text-destructive">{tx('Nepodarilo sa uložiť')}</p>}
    </div>
  )
}
