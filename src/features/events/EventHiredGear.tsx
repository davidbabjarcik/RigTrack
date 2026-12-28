import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { useCompany } from '@/features/companies/company-context'
import { usePartners } from '@/features/partners/api'
import { addEventCost, profitKeys } from '@/features/profit/api'
import { formatDateTime, todayIso } from '@/lib/format'
import { tf, tx } from '@/lib/i18n'
import { can } from '@/lib/permissions'
import { removeEventEquipment, setEventEquipmentQuantity } from './api'
import { addHiredGear, deleteHiredGear, hiredKeys, setHiredMark, useHiredGear, type HiredGear } from './hired'
import type { CompanyEvent } from './model'

/** Predvyplnenie formulára; `replace` = vlastná položka, ktorej chýbajúce kusy sa požičiavajú (`planned` kusov na evente, `free` voľných). */
export type HireDraft = { name: string; quantity: number; replace?: { equipmentId: string; planned: number; free: number } }

type Props = {
  companyId: string
  event: CompanyEvent
  canEdit: boolean
  draft: HireDraft | null
  onDraft: (draft: HireDraft | null) => void
  /** Názvy vlastnej techniky ako našepkávač. */
  names: string[]
  /** Po zmene vlastných položiek eventu. */
  onGearChanged: () => void
}

function stateOf(item: HiredGear) {
  if (item.returnedAt) return tf('Vrátené dodávateľovi {0}, {1}', formatDateTime(item.returnedAt), item.returnedByName)
  if (item.backAt) return tf('Späť z akcie {0}, {1}', formatDateTime(item.backAt), item.backByName)
  if (item.outAt) return tf('Naložené {0}, {1}', formatDateTime(item.outAt), item.outByName)
  return ''
}

/** Technika požičaná od iných firiem na tento event. */
export function EventHiredGear({ companyId, event, canEdit, draft, onDraft, names, onGearChanged }: Props) {
  const queryClient = useQueryClient()
  const hired = useHiredGear(companyId, event.id)
  const [warning, setWarning] = useState('')
  const refresh = () => void queryClient.invalidateQueries({ queryKey: hiredKeys.ofEvent(companyId, event.id) })
  const remove = useMutation({ mutationFn: deleteHiredGear, onSettled: refresh })
  const returned = useMutation({ mutationFn: ({ id, checked }: { id: string; checked: boolean }) => setHiredMark(id, 'returned', checked), onSettled: refresh })

  if (!hired.data) return hired.isError ? <p role="alert" className="mt-4 text-sm text-destructive">{tx('Požičanú techniku sa nepodarilo načítať.')}</p> : null
  if (hired.data.length === 0 && !canEdit) return null
  const started = event.startsOn <= todayIso()

  return (
    <div className="mt-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          {tx('Požičané od iných firiem')}
          {hired.data.length > 0 && ` (${hired.data.length})`}
        </h3>
        {canEdit && !draft && (
          <Button size="sm" variant="outline" onClick={() => onDraft({ name: '', quantity: 1 })}>
            <Plus className="size-4" aria-hidden />{tx('Požičať od inej firmy')}
          </Button>
        )}
      </div>

      {canEdit && draft && (
        <HireForm
          key={draft.replace?.equipmentId ?? ''}
          companyId={companyId}
          event={event}
          draft={draft}
          names={names}
          onCancel={() => onDraft(null)}
          onSaved={(failed) => {
            setWarning(failed.length > 0 ? tf('Požičaná technika je zapísaná, ale nepodarilo sa: {0}. Doplňte to ručne.', failed.join(', ')) : '')
            onDraft(null)
            refresh()
            onGearChanged()
          }}
        />
      )}

      {warning && <p role="alert" className="mb-2 text-sm text-destructive">{warning}</p>}

      {hired.data.length > 0 && (
        <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
          {hired.data.map((item) => (
            <li key={item.id} className="px-4 py-3">
              <div className="flex items-start gap-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium break-words">{item.name}</span>
                  <span className="block text-sm break-words text-muted-foreground">{tf('od: {0}', item.supplier)}</span>
                  {item.note && <span className="block text-sm break-words text-muted-foreground">{item.note}</span>}
                  {stateOf(item) && <span className="block text-sm">{stateOf(item)}</span>}
                </span>
                <span className="shrink-0 font-medium">
                  {item.quantity} {tx('ks')}
                </span>
                {canEdit && (
                  <Button variant="ghost" size="sm" aria-label={tf('Odobrať požičanú techniku: {0}', item.name)} disabled={remove.isPending} onClick={() => remove.mutate(item.id)}>
                    <X className="size-4" aria-hidden />
                  </Button>
                )}
              </div>
              {canEdit && started && (
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4" checked={Boolean(item.returnedAt)} disabled={returned.isPending} onChange={(e) => returned.mutate({ id: item.id, checked: e.target.checked })} />
                  {tx('Vrátené dodávateľovi')}
                </label>
              )}
            </li>
          ))}
        </ul>
      )}

      {(remove.isError || returned.isError) && <p role="alert" className="mt-2 text-sm text-destructive">{tx('Zmena sa nepodarila.')}</p>}
    </div>
  )
}

const inRange = (value: number, max: number) => Number.isInteger(value) && value >= 1 && value <= max

function HireForm({ companyId, event, draft, names, onCancel, onSaved }: {
  companyId: string
  event: CompanyEvent
  draft: HireDraft
  names: string[]
  onCancel: () => void
  onSaved: (failed: string[]) => void
}) {
  const company = useCompany().active!
  const queryClient = useQueryClient()
  const partners = usePartners(companyId)
  const [supplier, setSupplier] = useState('')
  const [name, setName] = useState(draft.name)
  const [quantity, setQuantity] = useState(String(draft.quantity))
  const [note, setNote] = useState('')
  const [price, setPrice] = useState('')
  const partnerList = useId()
  const nameList = useId()
  const count = Number(quantity)
  const amount = price.trim() === '' ? null : Number(price.trim().replace(',', '.'))
  const amountValid = amount === null || (Number.isFinite(amount) && amount > 0 && amount < 1_000_000)
  const valid = supplier.trim() !== '' && name.trim() !== '' && inRange(count, 10000) && amountValid
  // Koľko vlastných kusov ostane na evente: o požičané menej, ale nikdy menej, než je voľných.
  const left = draft.replace ? Math.max(draft.replace.free, draft.replace.planned - (inRange(count, 10000) ? count : 0)) : 0

  const save = useMutation({
    mutationFn: async () => {
      const partner = partners.data?.find((item) => item.name === supplier.trim())
      await addHiredGear(companyId, event.id, { partnerId: partner?.id ?? null, supplier, name, quantity: count, note })
      const failed: string[] = []
      if (draft.replace && left < draft.replace.planned) {
        const { equipmentId } = draft.replace
        await (left > 0 ? setEventEquipmentQuantity(event.id, equipmentId, left) : removeEventEquipment(event.id, equipmentId)).catch(() => failed.push(tx('upraviť počet vlastných kusov')))
      }
      if (amount !== null) {
        const cost = { kind: 'rental' as const, partnerId: partner?.id ?? null, amount, note: `${count}× ${name.trim()} – ${supplier.trim()}`.slice(0, 300) }
        await addEventCost(companyId, event.id, cost).catch(() => failed.push(tx('pridať cenu do nákladov')))
        void queryClient.invalidateQueries({ queryKey: profitKeys.data(companyId) })
      }
      return failed
    },
    onSuccess: onSaved,
  })

  return (
    <form
      className="mb-3 flex flex-col gap-3 rounded-xl border bg-surface p-3"
      onSubmit={(submit: FormEvent) => {
        submit.preventDefault()
        if (valid) save.mutate()
      }}
    >
      <datalist id={partnerList}>
        {(partners.data ?? []).map((partner) => (
          <option key={partner.id} value={partner.name} />
        ))}
      </datalist>
      <datalist id={nameList}>
        {names.map((value) => (
          <option key={value} value={value} />
        ))}
      </datalist>
      <div className="grid gap-3 sm:grid-cols-[2fr_2fr_1fr]">
        <Field label={tx('Od koho')} list={partnerList} maxLength={120} autoFocus required value={supplier} onChange={(e) => setSupplier(e.target.value)} />
        <Field label={tx('Čo požičiavate')} list={nameList} maxLength={120} required value={name} onChange={(e) => setName(e.target.value)} />
        <Field label={tx('Počet')} type="number" inputMode="numeric" min={1} max={10000} required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-[4fr_1fr]">
        <Field label={tx('Poznámka (nepovinné)')} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
        {can(company, 'payouts.manage') && (
          <Field label={tx('Cena spolu v €')} inputMode="decimal" maxLength={10} value={price} error={amountValid ? undefined : tx('Zadajte sumu, napr. 120,50.')} onChange={(e) => setPrice(e.target.value)} />
        )}
      </div>
      {can(company, 'payouts.manage') && price.trim() !== '' && <p className="text-sm text-muted-foreground">{tx('Cena sa pridá do nákladov eventu.')}</p>}
      {draft.replace && (
        <p className="text-sm">
          {left > 0 ? tf('Vlastných ostane na evente {0} ks.', left) : tx('Vlastné kusy tejto techniky sa z eventu odoberú.')}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={save.isPending || !valid}>{tx('Pridať')}</Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>{tx('Zrušiť')}</Button>
      </div>
      {save.isError && <p role="alert" className="text-sm text-destructive">{tx('Zmena sa nepodarila.')}</p>}
    </form>
  )
}
