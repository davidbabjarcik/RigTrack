import { useQuery } from '@tanstack/react-query'
import { ChartColumn, ChevronRight, ListChecks, Plus, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { OrdersTabs } from '@/components/layout/ModuleTabs'
import { Button, LinkButton } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { FilterChips } from '@/components/ui/FilterChips'
import { memberName, useMembers } from '@/features/companies/useMembers'
import { useCompany } from '@/features/companies/company-context'
import { RestockList } from '@/features/equipment/RestockList'
import { formatDate, formatMoney } from '@/lib/format'
import { can } from '@/lib/permissions'
import { useLinkedFilter } from '@/lib/useLinkedFilter'
import { fetchOrders, orderKeys } from './api'
import {
  filterOrders,
  formatTotals,
  itemsLabel,
  netTotal,
  NO_ORDER_FILTER,
  ORDER_FLAG_LABELS,
  ORDER_FLAGS,
  ORDER_LINK_KEYS,
  ORDER_SORT_LABELS,
  ORDER_SORTS,
  orderFilterFromLink,
  orderStats,
  othersOf,
  SOURCE_LABELS,
  supplierKey,
  supplierNames,
  type OrderFilter,
  type OrderSummary,
} from './model'
import { OrderLineSearch } from './OrderLineSearch'
import { SupplierBadge } from './SupplierBadge'
import { PhotoThumb } from '@/features/equipment/PhotoThumb'
import { usePhotoThumbs } from '@/features/equipment/usePhotoThumbs'
import { tx, tf } from '@/lib/i18n'

const FILTER_KEY = 'rigtrack.orders.filter'

function savedFilter(): OrderFilter {
  try {
    const saved = sessionStorage.getItem(FILTER_KEY)
    return saved ? { ...NO_ORDER_FILTER, ...(JSON.parse(saved) as OrderFilter) } : NO_ORDER_FILTER
  } catch {
    return NO_ORDER_FILTER
  }
}

export function OrdersListPage() {
  const company = useCompany().active!
  const allowed = can(company, 'orders.view')
  const members = useMembers(company.companyId)
  const { filter, setFilter } = useLinkedFilter(orderFilterFromLink, savedFilter, ORDER_LINK_KEYS)
  const set = (patch: Partial<OrderFilter>) => setFilter((current) => ({ ...current, ...patch }))
  const [more, setMore] = useState(false)
  useEffect(() => {
    try {
      sessionStorage.setItem(FILTER_KEY, JSON.stringify(filter))
    } catch {
      // Bez úložiska sa filter len nezapamätá.
    }
  }, [filter])
  const orders = useQuery({
    queryKey: orderKeys.list(company.companyId),
    queryFn: () => fetchOrders(company.companyId),
    enabled: allowed,
  })
  const thumbs = usePhotoThumbs(
    company.companyId,
    (orders.data ?? []).map((order) => order.photoPath),
  )

  const all = orders.data ?? []
  const visible = filterOrders(all, filter)
  const suppliers = supplierNames(all)
  const years = [...new Set(all.map((order) => order.orderedAt.slice(0, 4)))].sort().reverse()
  const orderers = [...new Set(all.map((order) => order.orderedBy).filter((id): id is string => Boolean(id)))]
  const filtered = JSON.stringify({ ...filter, sort: '' }) !== JSON.stringify({ ...NO_ORDER_FILTER, sort: '' })
  const supplier = suppliers.find((name) => supplierKey(name) === supplierKey(filter.supplier)) ?? ''
  // Čo je nastavené pod tlačidlom Filter.
  const active: [string, Partial<OrderFilter>][] = [
    ...(filter.orderedBy ? [[memberName(members.data, filter.orderedBy) || tx('bývalý člen'), { orderedBy: '' }]] : []),
    ...(filter.forWhom ? [[tx(filter.forWhom === 'us' ? 'Pre nás' : 'Nie pre nás'), { forWhom: '' }]] : []),
    ...(filter.supplier ? [[supplier || filter.supplier, { supplier: '' }]] : []),
    ...(filter.source ? [[tx(SOURCE_LABELS[filter.source]), { source: '' }]] : []),
    ...(filter.year ? [[filter.year, { year: '' }]] : []),
    ...(filter.flag ? [[tx(ORDER_FLAG_LABELS[filter.flag]), { flag: '' }]] : []),
  ] as [string, Partial<OrderFilter>][]
  const sums = orderStats(visible)

  if (!allowed) {
    return (
      <>
        <PageHeader title={tx('Objednávky')} />
        <ErrorBlock message={tx('Objednávky a nákupné ceny vidí iba admin a skladník.')} />
      </>
    )
  }

  return (
    <>
      <OrdersTabs />
      <PageHeader
        title={tx('Objednávky')}
        description={tx('Nákupy techniky a ich položky')}
        action={
          <div className="flex flex-wrap justify-end gap-2">
            <LinkButton to="/orders/stats" variant="outline">
              <ChartColumn className="size-4" aria-hidden />{tx('Štatistiky')}</LinkButton>
            {can(company, 'equipment.edit') && (orders.data?.length ?? 0) > 0 && (
              <LinkButton to="/orders/review" variant="outline">
                <ListChecks className="size-4" aria-hidden />{tx('Upratať techniku')}</LinkButton>
            )}
            <LinkButton to="/orders/new">
              <Plus className="size-4" aria-hidden />{tx('Pridať')}</LinkButton>
          </div>
        }
      />

      <RestockList companyId={company.companyId} />

      <OrderLineSearch companyId={company.companyId} />

      {all.length > 0 && (
        <div className="mb-4 flex flex-col gap-3">
          <Field
            label={tx('Hľadať v objednávkach')}
            hideLabel
            type="search"
            placeholder={tx('Hľadať objednávku: dodávateľ, číslo, poznámka, pre koho')}
            value={filter.search}
            onChange={(e) => set({ search: e.target.value })}
          />
          <div className="flex flex-wrap items-end gap-2">
            <Button variant="outline" size="sm" aria-expanded={more} onClick={() => setMore(!more)}>
              <SlidersHorizontal className="size-4" aria-hidden />{tx('Filter')}{active.length > 0 && ` (${active.length})`}
            </Button>
            <SelectField label={tx('Triediť')} hideLabel className="w-60" value={filter.sort} onChange={(e) => set({ sort: e.target.value as OrderFilter['sort'] })}>
              {ORDER_SORTS.map((sort) => (
                <option key={sort} value={sort}>
                  {tx(ORDER_SORT_LABELS[sort])}
                </option>
              ))}
            </SelectField>
          </div>
          {more && (
            <div className="grid gap-3 rounded-xl border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-3">
              <SelectField label={tx('Objednal')} value={filter.orderedBy} onChange={(e) => set({ orderedBy: e.target.value })}>
                <option value="">{tx('Ktokoľvek')}</option>
                {orderers.map((id) => (
                  <option key={id} value={id}>
                    {memberName(members.data, id) || tx('bývalý člen')}
                  </option>
                ))}
              </SelectField>
              <SelectField label={tx('Pre koho')} value={filter.forWhom} onChange={(e) => set({ forWhom: e.target.value as OrderFilter['forWhom'] })}>
                <option value="">{tx('Všetky')}</option>
                <option value="us">{tx('Pre nás')}</option>
                <option value="others">{tx('Nie pre nás')}</option>
              </SelectField>
              <SelectField label={tx('Obchod')} value={supplier} onChange={(e) => set({ supplier: e.target.value })}>
                <option value="">{tx('Všetky obchody')}</option>
                {suppliers.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </SelectField>
              <SelectField label={tx('Zdroj')} value={filter.source} onChange={(e) => set({ source: e.target.value as OrderFilter['source'] })}>
                <option value="">{tx('Obchod aj bazár')}</option>
                <option value="shop">{SOURCE_LABELS.shop}</option>
                <option value="marketplace">{SOURCE_LABELS.marketplace}</option>
              </SelectField>
              <SelectField label={tx('Rok')} value={filter.year} onChange={(e) => set({ year: e.target.value })}>
                <option value="">{tx('Všetky roky')}</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </SelectField>
              <SelectField label={tx('Iné')} value={filter.flag} onChange={(e) => set({ flag: e.target.value as OrderFilter['flag'] })}>
                <option value="">{tx('Bez ohľadu')}</option>
                {ORDER_FLAGS.map((flag) => (
                  <option key={flag} value={flag}>
                    {tx(ORDER_FLAG_LABELS[flag])}
                  </option>
                ))}
              </SelectField>
            </div>
          )}
          {!more && <FilterChips chips={active} onClear={set} />}
          <p className="text-sm text-muted-foreground">
            {visible.length} z {all.length}{' '}{tx('· pre nás')}{' '}{formatTotals(sums.totals)}
            {Object.keys(sums.forOthers).length > 0 && tf(' · nie pre nás {0}', formatTotals(sums.forOthers))}
            {filtered && (
              <button type="button" className="ml-3 text-accent hover:underline" onClick={() => setFilter({ ...NO_ORDER_FILTER, sort: filter.sort })}>{tx('Zrušiť filter')}</button>
            )}
          </p>
        </div>
      )}

      {orders.isPending ? (
        <LoadingBlock />
      ) : orders.isError ? (
        <ErrorBlock message={tx('Objednávky sa nepodarilo načítať.')} onRetry={() => void orders.refetch()} />
      ) : all.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-surface px-6 py-16 text-center">
          <p className="font-medium">{tx('Zatiaľ tu nie je žiadna objednávka')}</p>
          <p className="mt-1 text-sm text-muted-foreground">{tx('Začnite tlačidlom Pridať. Faktúry a dobropisy z Thomannu sa dajú nahrať aj viaceré naraz.')}</p>
        </div>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
          {visible.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted-foreground">{tx('Filtru nič nezodpovedá.')}</li>}
          {visible.map((order) => (
            <li key={order.id}>
              <Link to={`/orders/${order.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-muted">
                {order.photoPath ? <PhotoThumb url={thumbs[order.photoPath]} /> : <SupplierBadge supplier={order.supplier} source={order.source} />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{order.supplier}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {[
                      formatDate(order.orderedAt),
                      order.source === 'marketplace' ? [tx('bazár'), order.seller].filter(Boolean).join(': ') : order.orderNumber,
                      itemsLabel(order.itemCount),
                      order.orderedBy && memberName(members.data, order.orderedBy),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                  <OrderLabels order={order} />
                </span>
                <span className="shrink-0 font-medium">{formatMoney(netTotal(order), order.currency)}</span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/** Čím sa nákup líši od bežného: pre koho bol, čo sa z neho vrátilo, že nie je v technike alebo nemá faktúru. */
function OrderLabels({ order }: { order: OrderSummary }) {
  const others = othersOf(order)
  if (others.length === 0 && !order.credited && order.addToStock !== false && order.hasInvoice !== false) return null
  const names = others.map((share) => share.whom).filter(Boolean).join(', ')
  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {others.length > 0 && (
        <span className="rounded-md bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">
          {order.forUs === false ? tx('nie pre nás') : tx('časť nie pre nás')}
          {names && `: ${names}`}
        </span>
      )}
      {Boolean(order.credited) && <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{tf('dobropis −{0}', formatMoney(order.credited!, order.currency))}</span>}
      {order.addToStock === false && <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{tx('nie do techniky')}</span>}
      {order.hasInvoice === false && <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{tx('bez faktúry')}</span>}
    </span>
  )
}
