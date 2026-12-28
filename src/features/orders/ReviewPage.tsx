import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, Undo2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { useCompany } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList, setEquipmentQuantity } from '@/features/equipment/api'
import type { Equipment } from '@/features/equipment/model'
import { useEquipmentLookups } from '@/features/equipment/useEquipmentLookups'
import { formatDate } from '@/lib/format'
import { tf, tx } from '@/lib/i18n'
import { can } from '@/lib/permissions'
import { orderKeys, setPurchaseForUs } from './api'
import { reviewItems, type ReviewItem, type ReviewPurchase } from './review'
import { fetchReviewed, fetchReviewSources, markReviewed, reviewKeys, setEquipmentStatus, unmarkReviewed } from './reviewApi'

type Step = { text: string; run: () => Promise<void>; undo: () => Promise<void> }

/** Prejde techniku z nákupov po jednej: máme, máme menej, už nemáme alebo nebolo pre nás. */
export function ReviewPage() {
  const company = useCompany().active!
  const companyId = company.companyId
  const queryClient = useQueryClient()
  const { categories } = useEquipmentLookups(companyId)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const reviewed = useQuery({ queryKey: reviewKeys.reviewed(companyId), queryFn: () => fetchReviewed(companyId), retry: false })
  const sources = useQuery({ queryKey: reviewKeys.sources(companyId), queryFn: () => fetchReviewSources(companyId) })
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [creditedOnly, setCreditedOnly] = useState(false)
  const [skipped, setSkipped] = useState<string[]>([])
  const [last, setLast] = useState<Step | null>(null)
  const items = useMemo(() => reviewItems(equipment.data ?? [], sources.data?.purchases ?? [], sources.data?.credits ?? []), [equipment.data, sources.data])

  const step = useMutation({ mutationFn: (next: Step) => next.run(), onSuccess: (_, next) => setLast(next) })
  const undo = useMutation({ mutationFn: (done: Step) => done.undo(), onSuccess: () => setLast(null) })
  const busy = step.isPending || undo.isPending

  if (equipment.isPending || reviewed.isPending || sources.isPending) return <LoadingBlock />
  if (equipment.isError || reviewed.isError || sources.isError) return <ErrorBlock message={tx('Techniku z nákupov sa nepodarilo načítať. Skúste to znova.')} />

  const done = new Set(reviewed.data)
  const query = search.trim().toLowerCase()
  const waiting = items
    .filter((item) => !done.has(item.equipment.id))
    .filter((item) => !categoryId || item.equipment.categoryId === categoryId)
    .filter((item) => !creditedOnly || item.credited > 0)
    .filter((item) => !query || `${item.equipment.name} ${item.equipment.manufacturer} ${item.equipment.model}`.toLowerCase().includes(query))
  // Odložené prídu na rad až po ostatných, v poradí, v akom sa odložili.
  const current = waiting.find((item) => !skipped.includes(item.equipment.id)) ?? skipped.map((id) => waiting.find((item) => item.equipment.id === id)).find((item) => item !== undefined)
  const finished = items.filter((item) => done.has(item.equipment.id)).length

  // Zoznam techniky sa kvôli jednému kliknutiu nesťahuje znova, stačí upraviť zmenenú položku.
  const patch = (id: string, change: Partial<Equipment>) => {
    queryClient.setQueryData<Equipment[]>(equipmentKeys.list(companyId), (list) => list?.map((item) => (item.id === id ? { ...item, ...change } : item)))
    void queryClient.invalidateQueries({ queryKey: equipmentKeys.detail(companyId, id) })
  }
  const setDone = async (id: string, on: boolean) => {
    await (on ? markReviewed(companyId, id) : unmarkReviewed(companyId, id))
    queryClient.setQueryData<string[]>(reviewKeys.reviewed(companyId), (list) => (on ? [...(list ?? []), id] : (list ?? []).filter((other) => other !== id)))
  }
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: equipmentKeys.list(companyId) }),
      queryClient.invalidateQueries({ queryKey: reviewKeys.sources(companyId) }),
      queryClient.invalidateQueries({ queryKey: orderKeys.list(companyId) }),
    ]).then(() => undefined)

  const keep = (item: Equipment, quantity: number) => {
    const change = async (count: number) => {
      if (item.quantity === quantity) return
      await setEquipmentQuantity(companyId, item.id, count)
      patch(item.id, { quantity: count })
    }
    step.mutate({
      text: tf('{0}: máme {1} ks', item.name, quantity),
      run: async () => {
        await change(quantity)
        await setDone(item.id, true)
      },
      undo: async () => {
        await setDone(item.id, false)
        await change(item.quantity)
      },
    })
  }
  const gone = (item: Equipment) => {
    const change = async (status: Equipment['status']) => {
      await setEquipmentStatus(companyId, item.id, status)
      patch(item.id, { status })
    }
    step.mutate({ text: tf('{0}: už nemáme', item.name), run: () => change('retired'), undo: () => change(item.status) })
  }
  const notOurs = (item: Equipment, purchase: ReviewPurchase) => {
    const change = async (forUs: boolean) => {
      await setPurchaseForUs(purchase.orderId, purchase.orderItemId, { forUs, whom: '', partnerId: null, changeStock: true })
      await refresh()
    }
    step.mutate({ text: tf('{0}: nákup {1} nebol pre nás', item.name, formatDate(purchase.orderedAt)), run: () => change(false), undo: () => change(true) })
  }

  return (
    <>
      <Link to="/orders" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />{tx('Objednávky')}
      </Link>
      <PageHeader title={tx('Upratať techniku z nákupov')} description={tx('Prejdite kúpenú techniku a potvrďte, čo naozaj máte. Kedykoľvek môžete prestať a pokračovať neskôr.')} />

      <p className="mb-3 text-sm text-muted-foreground">{tf('Prejdené: {0}, v tomto výbere ostáva: {1}', finished, waiting.length)}</p>

      {current ? (
        <ReviewCard
          key={current.equipment.id}
          item={current}
          busy={busy}
          canNotOurs={can(company, 'orders.edit') && can(company, 'equipment.delete')}
          onKeep={(quantity) => keep(current.equipment, quantity)}
          onGone={() => gone(current.equipment)}
          onNotOurs={(purchase) => notOurs(current.equipment, purchase)}
          onSkip={waiting.length > 1 ? () => setSkipped((list) => [...list.filter((id) => id !== current.equipment.id), current.equipment.id]) : undefined}
        />
      ) : (
        <p className="rounded-xl border bg-surface p-6 text-center">{items.length === 0 ? tx('Žiadna technika nie je z nákupov.') : tx('V tomto výbere je všetko prejdené.')}</p>
      )}

      {(step.isError || undo.isError) && <p role="alert" className="mt-3 text-sm text-destructive">{tx('Zmena sa nepodarila.')}</p>}
      {last && (
        <div role="status" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-surface px-4 py-2 text-sm">
          <span className="min-w-0 break-words">{last.text}</span>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => undo.mutate(last)}>
            <Undo2 className="size-4" aria-hidden />{tx('Vrátiť späť')}
          </Button>
        </div>
      )}

      <div className="mt-6 mb-3 grid gap-3 sm:grid-cols-2">
        <Field label={tx('Hľadať')} placeholder={tx('Názov, výrobca alebo model')} value={search} onChange={(e) => setSearch(e.target.value)} />
        <SelectField label={tx('Kategória')} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">{tx('Všetky')}</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </SelectField>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4" checked={creditedOnly} onChange={(e) => setCreditedOnly(e.target.checked)} />
        {tx('Len to, čo je na dobropise')}
      </label>
    </>
  )
}

function ReviewCard({ item, busy, canNotOurs, onKeep, onGone, onNotOurs, onSkip }: {
  item: ReviewItem
  busy: boolean
  canNotOurs: boolean
  onKeep: (quantity: number) => void
  onGone: () => void
  onNotOurs: (purchase: ReviewPurchase) => void
  onSkip?: () => void
}) {
  const { equipment, purchases, credited } = item
  const [quantity, setQuantity] = useState(String(Math.max(1, equipment.quantity - Math.max(1, credited))))
  const count = Number(quantity)
  // Kusy s číslami treba odobrať konkrétne, to sa robí v detaile techniky.
  const numbered = equipment.trackUnits && equipment.quantity > 1
  const valid = Number.isInteger(count) && count >= 1 && count < equipment.quantity
  return (
    <section aria-label={equipment.name} className="rounded-xl border bg-surface p-4">
      <h2 className="text-lg font-semibold break-words">
        <Link to={`/equipment/${equipment.id}`} className="hover:underline">{equipment.name}</Link>
      </h2>
      <p className="text-sm text-muted-foreground">{tf('V technike: {0} ks', equipment.quantity)}</p>
      {credited > 0 && <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">{tf('Na dobropise: {0} ks. Pravdepodobne sa vrátili.', credited)}</p>}

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <Button disabled={busy} onClick={() => onKeep(equipment.quantity)}>
          <Check className="size-4" aria-hidden />{equipment.quantity === 1 ? tx('Máme') : tf('Máme všetkých {0}', equipment.quantity)}
        </Button>
        <Button variant="outline" disabled={busy} onClick={onGone}>{tx('Už nemáme')}</Button>
        {onSkip && <Button variant="ghost" disabled={busy} onClick={onSkip}>{tx('Neskôr')}</Button>}
      </div>
      {equipment.quantity > 1 &&
        (numbered ? (
          <p className="mt-3 text-sm text-muted-foreground">{tx('Kusy majú čísla. Ak ich máte menej, odoberte ich v detaile techniky.')}</p>
        ) : (
          <form
            className="mt-3 flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              if (valid && !busy) onKeep(count)
            }}
          >
            <Field label={tx('Máme menej, počet kusov')} type="number" inputMode="numeric" min={1} max={equipment.quantity - 1} className="w-52" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            <Button type="submit" variant="outline" disabled={busy || !valid}>{tx('Uložiť počet')}</Button>
          </form>
        ))}

      <h3 className="mt-5 mb-1 text-sm font-medium text-muted-foreground">{tx('Nákupy')}</h3>
      <ul className="divide-y rounded-lg border text-sm">
        {purchases.map((purchase) => (
          <li key={purchase.orderItemId} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <Link to={`/orders/${purchase.orderId}`} className="min-w-0 hover:underline">
              {tf('{0}, {1}: {2} ks', formatDate(purchase.orderedAt), purchase.supplier, purchase.quantity)}
            </Link>
            {canNotOurs && !purchase.linked && (
              <Button size="sm" variant="ghost" disabled={busy} aria-label={tf('Nákup {0} nebol pre nás', formatDate(purchase.orderedAt))} onClick={() => onNotOurs(purchase)}>{tx('Nebolo pre nás')}</Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
