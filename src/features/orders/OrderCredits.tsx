import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FileUp, Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import type { Equipment } from '@/features/equipment/model'
import { formatDate, formatMoney, todayIso } from '@/lib/format'
import { errorDetail } from '@/lib/supabase/errors'
import { createCredit, deleteCredit } from './api'
import { readInvoiceFiles } from './import/files'
import { toCreditValues } from './import/toFormValues'
import type { CreditItem, CreditValues, OrderCredit, OrderDetail } from './model'
import { tf, tx } from '@/lib/i18n'

type Props = { companyId: string; order: OrderDetail; equipment: Equipment[]; canEdit: boolean }

/** Dobropisy k nákupu: koľko dodávateľ vrátil a za čo. Počty v technike nemenia. */
export function OrderCredits({ companyId, order, equipment, canEdit }: Props) {
  const queryClient = useQueryClient()
  const [adding, setAdding] = useState(false)
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['company', companyId, 'orders'] })
  const remove = useMutation({ mutationFn: (id: string) => deleteCredit(companyId, id), onSettled: refresh })
  if (order.credits.length === 0 && !canEdit) return null

  return (
    <section className="mt-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          {tx('Dobropisy')}
          {order.credits.length > 0 && ` (${order.credits.length})`}
        </h2>
        {canEdit && !adding && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="size-4" aria-hidden />{tx('Pridať dobropis')}
          </Button>
        )}
      </div>
      {adding && <CreditForm companyId={companyId} order={order} onClose={() => setAdding(false)} onSaved={() => refresh().then(() => setAdding(false))} />}
      {order.credits.length > 0 && (
        <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
          {order.credits.map((credit) => (
            <CreditRow
              key={credit.id}
              credit={credit}
              currency={order.currency}
              returned={credit.goodsReturned ? gearOf(credit.items, order, equipment) : []}
              onDelete={canEdit ? () => window.confirm(tx('Odstrániť dobropis? Jeho suma sa znova priráta k cene nákupu.')) && remove.mutate(credit.id) : undefined}
            />
          ))}
        </ul>
      )}
      {remove.isError && <p role="alert" className="mt-2 text-sm text-destructive">{tx('Dobropis sa nepodarilo odstrániť.')}</p>}
    </section>
  )
}

/** Technika z tých položiek nákupu, ktoré sú aj na dobropise. */
function gearOf(items: CreditItem[], order: OrderDetail, equipment: Equipment[]) {
  const codes = new Set(items.map((item) => item.articleNumber).filter(Boolean))
  const ids = new Set(order.lines.filter((line) => codes.has(line.articleNumber)).flatMap((line) => line.equipment.map((link) => link.equipmentId)))
  return equipment.filter((item) => ids.has(item.id))
}

function CreditRow({ credit, currency, returned, onDelete }: { credit: OrderCredit; currency: string; returned: Equipment[]; onDelete?: () => void }) {
  const title = credit.number ? tf('Dobropis {0}', credit.number) : tx('Dobropis')
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium break-words">{title}</p>
        <p className="text-sm text-muted-foreground">
          {[formatDate(credit.creditedOn), credit.goodsReturned === true && tx('tovar vrátený dodávateľovi'), credit.goodsReturned === false && tx('tovar ostal u nás')].filter(Boolean).join(', ')}
        </p>
        {credit.items.length > 0 && (
          <ul className="mt-1 text-sm">
            {credit.items.map((item, index) => (
              <li key={index} className="break-words">
                {item.quantity}× {item.name}
              </li>
            ))}
          </ul>
        )}
        {credit.note && <p className="mt-1 text-sm whitespace-pre-wrap">{credit.note}</p>}
        {returned.length > 0 && (
          <p className="mt-1 text-sm text-muted-foreground">
            {tx('Počty v technike dobropis nemení. Ak je tovar preč, upravte:')}{' '}
            {returned.map((item, index) => (
              <span key={item.id}>
                {index > 0 && ', '}
                <Link to={`/equipment/${item.id}`} className="text-accent hover:underline">{item.name}</Link>
              </span>
            ))}
          </p>
        )}
      </div>
      <span className="shrink-0 font-medium">−{formatMoney(credit.amount, currency)}</span>
      {onDelete && (
        <Button variant="ghost" size="sm" className="-mr-2" aria-label={tf('Odstrániť: {0}', title)} onClick={onDelete}>
          <Trash2 className="size-4" aria-hidden />
        </Button>
      )}
    </li>
  )
}

const GOODS = [
  { value: '', label: 'Neuvedené' },
  { value: 'yes', label: 'Tovar sme vrátili' },
  { value: 'no', label: 'Tovar nám ostal (zľava, reklamácia)' },
] as const

function CreditForm({ companyId, order, onClose, onSaved }: { companyId: string; order: OrderDetail; onClose: () => void; onSaved: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [number, setNumber] = useState('')
  const [creditedOn, setCreditedOn] = useState(todayIso())
  const [amount, setAmount] = useState('')
  const [goods, setGoods] = useState<(typeof GOODS)[number]['value']>('')
  const [note, setNote] = useState('')
  const [items, setItems] = useState<CreditItem[]>([])
  const [message, setMessage] = useState('')
  const [reading, setReading] = useState(false)
  const value = Number(amount.trim().replace(',', '.'))
  const amountValid = Number.isFinite(value) && value > 0 && value < 10_000_000
  const valid = amountValid && creditedOn !== ''
  const save = useMutation({
    mutationFn: () => {
      const credit: CreditValues = { number, creditedOn, amount: Math.round(value * 100) / 100, goodsReturned: goods === '' ? null : goods === 'yes', items, note }
      return createCredit(companyId, order.id, credit)
    },
    onSuccess: onSaved,
  })

  async function read(file: File) {
    setReading(true)
    setMessage('')
    const [{ document, problem }] = await readInvoiceFiles([file], () => {}).catch(() => [{ document: null, problem: tx('Súbor sa nepodarilo prečítať. Je to PDF faktúra?') }])
    setReading(false)
    if (!document) return setMessage(problem)
    if (document.type !== 'credit') return setMessage(tx('Toto je faktúra, nie dobropis. Novú faktúru pridáte v objednávkach tlačidlom Pridať.'))
    const read = toCreditValues(document, todayIso())
    setNumber(read.number)
    setCreditedOn(read.creditedOn)
    setAmount(String(read.amount).replace('.', ','))
    setGoods(read.goodsReturned === null ? '' : read.goodsReturned ? 'yes' : 'no')
    setItems(read.items)
    if (document.relatedInvoice && order.orderNumber && document.relatedInvoice !== order.orderNumber.trim()) {
      setMessage(tf('Podľa dokladu patrí k faktúre {0}, toto je nákup {1}. Skontrolujte, či ho pridávate správne.', document.relatedInvoice, order.orderNumber))
    }
  }

  return (
    <form
      className="mb-3 flex flex-col gap-3 rounded-xl border bg-surface p-4"
      onSubmit={(event: FormEvent) => {
        event.preventDefault()
        if (valid) save.mutate()
      }}
    >
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        aria-label={tx('PDF dobropis')}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void read(file)
        }}
      />
      <div>
        <Button variant="outline" size="sm" disabled={reading} onClick={() => input.current?.click()}>
          <FileUp className="size-4" aria-hidden />
          {reading ? tx('Čítam…') : tx('Vyplniť z PDF (Thomann)')}
        </Button>
      </div>
      {message && <p role="alert" className="text-sm text-amber-700 dark:text-amber-300">{message}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label={tx('Číslo dobropisu')} maxLength={80} autoComplete="off" value={number} onChange={(event) => setNumber(event.target.value)} />
        <Field label={tx('Dátum *')} type="date" required value={creditedOn} onChange={(event) => setCreditedOn(event.target.value)} />
        <Field label={tf('Vrátená suma v {0} *', order.currency)} inputMode="decimal" maxLength={12} required error={amount.trim() === '' || amountValid ? undefined : tx('Zadajte sumu, napr. 120,50.')} value={amount} onChange={(event) => setAmount(event.target.value)} />
        <SelectField label={tx('Čo s tovarom')} value={goods} onChange={(event) => setGoods(event.target.value as typeof goods)}>
          {GOODS.map((option) => (
            <option key={option.value} value={option.value}>
              {tx(option.label)}
            </option>
          ))}
        </SelectField>
      </div>
      {items.length > 0 && <p className="text-sm text-muted-foreground">{items.map((item) => `${item.quantity}× ${item.name}`).join(', ')}</p>}
      <Field label={tx('Poznámka (nepovinné)')} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={!valid || save.isPending}>{tx('Uložiť dobropis')}</Button>
        <Button size="sm" variant="ghost" onClick={onClose}>{tx('Zrušiť')}</Button>
      </div>
      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {/order_credits_number_idx|23505/.test(errorDetail(save.error)) ? tx('Dobropis s týmto číslom už pri nákupe je.') : `${tx('Uloženie zlyhalo.')} ${errorDetail(save.error)}`}
        </p>
      )}
    </form>
  )
}
