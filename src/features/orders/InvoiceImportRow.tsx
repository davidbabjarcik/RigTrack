import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { SelectField } from '@/components/ui/field'
import { formatDate, formatMoney } from '@/lib/format'
import { fetchOrdersWithArticles, orderKeys } from './api'
import { articleCodes, canSave, type ImportEntry, type PlannedEntry } from './import/batch'
import { itemsLabel, type OrderSummary } from './model'
import { tf, tx } from '@/lib/i18n'

type Props = {
  companyId: string
  entry: PlannedEntry
  /** Všetky doklady vo výbere a uložené nákupy – ponuka, ku ktorému patrí dobropis. */
  entries: ImportEntry[]
  orders: OrderSummary[]
  error: string
  /** Práve sa ukladá. */
  locked: boolean
  ticked: boolean
  onTick: (value: boolean) => void
  chosen: string
  onChoose: (value: string) => void
  onOpen: () => void
}

function details({ state, document, fileName }: PlannedEntry) {
  if (!document) return ''
  const goods = document.items.filter((item) => item.kind === 'goods')
  return [
    document.date && formatDate(document.date),
    document.type === 'credit' && document.relatedInvoice && tf('k faktúre {0}', document.relatedInvoice),
    itemsLabel(goods.length),
    document.type === 'credit' && document.goodsReturned === true && tx('tovar vrátený'),
    document.type === 'credit' && document.goodsReturned === false && tx('tovar ostal u vás'),
    state === 'stored' && tx('už je v objednávkach'),
    state === 'duplicate' && tf('druhýkrát v tom istom výbere ({0})', fileName),
  ]
    .filter(Boolean)
    .join(', ')
}

/** Jeden doklad v zozname pred uložením. */
export function InvoiceImportRow({ companyId, entry, entries, orders, error, locked, ticked, onTick, chosen, onChoose, onOpen }: Props) {
  const { document, state } = entry
  const title = !document ? entry.fileName : tf(document.type === 'credit' ? 'Dobropis {0}' : 'Faktúra {0}', document.number || entry.fileName)
  const open = state === 'ready' || state === 'check'
  return (
    <li id={entry.id} className="flex items-start gap-3 px-4 py-3">
      {open && (
        <input type="checkbox" className="mt-1 size-4 shrink-0" aria-label={tf('Uložiť: {0}', title)} disabled={locked || !canSave(entry)} checked={ticked} onChange={(event) => onTick(event.target.checked)} />
      )}
      <div className="min-w-0 flex-1">
        <p className="font-medium break-words">{entry.orderId && !open ? <Link to={`/orders/${entry.orderId}`} className="text-accent hover:underline">{title}</Link> : title}</p>
        <p className="text-sm break-words text-muted-foreground">{details(entry)}</p>
        {entry.reason && <p className={state === 'unreadable' ? 'text-sm text-muted-foreground' : 'text-sm text-amber-700 dark:text-amber-300'}>{entry.reason}</p>}
        {error && open && (
          <p role="alert" className="text-sm break-words text-destructive">
            {error}
          </p>
        )}
        {open && document?.type === 'credit' && (chosen || (!entry.orderId && !entry.invoiceEntryId)) && (
          <CreditTarget companyId={companyId} credit={entry} entries={entries} orders={orders} disabled={locked} value={chosen} onChange={onChoose} />
        )}
      </div>
      {document && (
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="font-medium">
            {document.type === 'credit' && '−'}
            {formatMoney(document.total, document.currency)}
          </span>
          {open && document.type === 'invoice' && (
            <button type="button" className="text-sm text-accent hover:underline disabled:opacity-50" disabled={locked} aria-label={tf('Skontrolovať: {0}', title)} onClick={onOpen}>
              {tx('Skontrolovať')}
            </button>
          )}
        </div>
      )}
    </li>
  )
}

/** Ku ktorému nákupu patrí dobropis, na ktorom nie je číslo faktúry alebo faktúra chýba. */
function CreditTarget({ companyId, credit, entries, orders, disabled, value, onChange }: { companyId: string; credit: ImportEntry; entries: ImportEntry[]; orders: OrderSummary[]; disabled: boolean; value: string; onChange: (value: string) => void }) {
  const codes = articleCodes(credit.document!)
  const similar = useQuery({
    queryKey: [...orderKeys.list(companyId), 'with-articles', codes.join(',')],
    queryFn: () => fetchOrdersWithArticles(companyId, codes),
    enabled: codes.length > 0,
  })
  const stored = new Set(orders.map((order) => order.orderNumber))
  const options = [
    ...entries
      .filter(({ document }) => document?.type === 'invoice' && !stored.has(document.number))
      .map(({ id, document }) => ({ value: `entry:${id}`, date: document!.date ?? '', number: document!.number, total: formatMoney(document!.total, document!.currency), same: articleCodes(document!).some((code) => codes.includes(code)) })),
    ...orders.map((order) => ({ value: `order:${order.id}`, date: order.orderedAt, number: order.orderNumber, total: `${order.supplier}, ${formatMoney(order.total, order.currency)}`, same: Boolean(similar.data?.has(order.id)) })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  const group = (label: string, same: boolean) => {
    const found = options.filter((option) => option.same === same)
    if (found.length === 0) return null
    return (
      <optgroup label={label}>
        {found.map((option) => (
          <option key={option.value} value={option.value}>
            {[option.date && formatDate(option.date), option.number, option.total].filter(Boolean).join(', ')}
          </option>
        ))}
      </optgroup>
    )
  }
  return (
    <SelectField label={tx('Ku ktorému nákupu patrí')} className="mt-2 max-w-md" disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{tx('— vyberte —')}</option>
      {group(tx('Nákupy s rovnakým tovarom'), true)}
      {group(tx('Ostatné nákupy'), false)}
    </SelectField>
  )
}
