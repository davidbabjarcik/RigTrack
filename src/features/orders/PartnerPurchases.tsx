import { useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate, formatMoney } from '@/lib/format'
import { fetchOrders, orderKeys } from './api'
import { formatTotals, othersOf } from './model'
import { tf, tx } from '@/lib/i18n'

/** Čo firma kúpila pre tento kontakt alebo jeho ľudí. */
export function PartnerPurchases({ companyId, partnerId }: { companyId: string; partnerId: string }) {
  const orders = useQuery({ queryKey: orderKeys.list(companyId), queryFn: () => fetchOrders(companyId), retry: false })
  const rows = (orders.data ?? []).flatMap((order) => othersOf(order).filter((share) => share.partnerId === partnerId).map((share) => ({ order, share })))
  if (rows.length === 0) return null
  const totals: Record<string, number> = {}
  for (const { order, share } of rows) totals[order.currency] = (totals[order.currency] ?? 0) + share.amount

  return (
    <section className="mt-6">
      <h2 className="mb-2 text-sm font-medium text-muted-foreground">{tf('Nákupy pre nich ({0}), spolu {1}', rows.length, formatTotals(totals))}</h2>
      <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
        {rows.map(({ order, share }, index) => (
          <li key={index}>
            <Link to={`/orders/${order.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{share.whom}</span>
                <span className="block truncate text-sm text-muted-foreground">
                  {[formatDate(order.orderedAt), order.supplier, order.forUs !== false && tx('časť nákupu')].filter(Boolean).join(', ')}
                </span>
              </span>
              <span className="shrink-0 font-medium">{formatMoney(share.amount, order.currency)}</span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
