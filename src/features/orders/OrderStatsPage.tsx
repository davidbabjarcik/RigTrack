import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { OrdersTabs } from '@/components/layout/ModuleTabs'
import { SelectField } from '@/components/ui/field'
import { useCompany } from '@/features/companies/company-context'
import { memberName, useMembers } from '@/features/companies/useMembers'
import { fetchOrders, orderKeys } from './api'
import { formatTotals, mainAmount, orderStats, ordersLink, type PurchaseYear, type Totals } from './model'
import { tf, tx } from '@/lib/i18n'

const MONTHS = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december']

/** Číslo hore na stránke; klik otvorí nákupy, z ktorých je. */
function Tile({ label, value, hint, to }: { label: string; value: string; hint?: string; to: string }) {
  return (
    <Link to={to} className="block rounded-xl border bg-surface p-4 hover:bg-muted">
      <span className="block text-sm text-muted-foreground">{label}</span>
      <span className="mt-1 block text-xl font-semibold break-words tabular-nums">{value}</span>
      {hint && <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span>}
    </Link>
  )
}

type Row = { key: string; name: string; count: number; totals: Totals; to?: string; more?: ReactNode }

/** Riadky so sumou a pruhom podľa veľkosti; s `to` vedú na zoznam nákupov. */
function Rows({ title, rows, empty }: { title: string; rows: Row[]; empty: string }) {
  const max = Math.max(0, ...rows.map((row) => mainAmount(row.totals)))
  return (
    <section>
      <h2 className="mb-2 text-sm font-medium text-muted-foreground">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
          {rows.map((row) => {
            const body = (
              <>
                <span className="flex justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    {row.name} <span className="text-muted-foreground">({row.count}×)</span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">{formatTotals(row.totals)}</span>
                </span>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${max > 0 ? Math.max(2, (mainAmount(row.totals) / max) * 100) : 0}%` }} />
                </span>
                {row.more}
              </>
            )
            return <li key={row.key}>{row.to ? <Link to={row.to} className="block px-4 py-2.5 hover:bg-muted">{body}</Link> : <div className="px-4 py-2.5">{body}</div>}</li>
          })}
        </ul>
      )}
    </section>
  )
}

/** Z čoho sa skladá rok: obchod s najväčšou sumou, doprava, dobropisy a zľavy. */
function YearFacts({ row }: { row: PurchaseYear }) {
  const facts = [
    { label: tx('Najviac z obchodu'), value: row.topSupplier },
    { label: tx('Doprava a poplatky'), value: formatTotals(row.shipping) },
    { label: tx('Vrátené dobropismi'), value: formatTotals(row.credited) },
    { label: tx('Ušetrené zľavami'), value: formatTotals(row.discount) },
  ]
  return (
    <span className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
      {facts.map((fact) => (
        <span key={fact.label} className="min-w-0">
          <span className="block text-muted-foreground">{fact.label}</span>
          <span className="block break-words tabular-nums">{fact.value}</span>
        </span>
      ))}
    </span>
  )
}

/** Štatistiky nákupov: koľko sme minuli po rokoch a mesiacoch, v ktorom obchode, na doprave a pre koho. */
export function OrderStatsPage() {
  const company = useCompany().active!
  const companyId = company.companyId
  const orders = useQuery({ queryKey: orderKeys.list(companyId), queryFn: () => fetchOrders(companyId) })
  const members = useMembers(companyId)
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const all = orders.data ?? []
  const years = [...new Set([String(new Date().getFullYear()), ...all.map((order) => order.orderedAt.slice(0, 4))])].sort().reverse()
  const stats = orderStats(all.filter((order) => !year || order.orderedAt.startsWith(year)))
  const top = stats.bySupplier[0]
  const nothing = tx('V tomto období nič.')

  return (
    <>
      <Link to="/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />{tx('Objednávky')}</Link>
      <OrdersTabs />
      <PageHeader title={tx('Štatistiky objednávok')} description={tx('Nákupy pre nás po odrátaní dobropisov; nákupy pre iných sa rátajú zvlášť.')} />
      {orders.isPending ? (
        <LoadingBlock />
      ) : orders.isError ? (
        <ErrorBlock message={tx('Objednávky sa nepodarilo načítať.')} onRetry={() => void orders.refetch()} />
      ) : (
        <div className="flex flex-col gap-6">
          <SelectField label={tx('Obdobie')} className="w-48" value={year} onChange={(e) => setYear(e.target.value)}>
            {years.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
            <option value="">{tx('Celé obdobie')}</option>
          </SelectField>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Tile label={tx('Minuté pre nás')} value={formatTotals(stats.totals)} hint={tf('objednávky: {0}', stats.oursCount)} to={ordersLink({ year, for: 'us' })} />
            <Tile label={tx('Najviac z obchodu')} value={top?.name ?? '—'} hint={top && tf('{0}, objednávky: {1}', formatTotals(top.totals), top.count)} to={ordersLink({ year, supplier: top?.name })} />
            <Tile label={tx('Doprava a poplatky')} value={formatTotals(stats.shipping)} to={ordersLink({ year, flag: 'shipping' })} />
            <Tile label={tx('Vrátené dobropismi')} value={formatTotals(stats.credited)} to={ordersLink({ year, flag: 'credited' })} />
            <Tile label={tx('Ušetrené zľavami')} value={formatTotals(stats.discount)} to={ordersLink({ year, flag: 'discount' })} />
            <Tile label={tx('Nákupy nie pre nás')} value={formatTotals(stats.forOthers)} to={ordersLink({ year, for: 'others' })} />
          </div>

          <Rows
            title={tx('Po rokoch')}
            empty={nothing}
            rows={orderStats(all).byYear.map((row) => ({ ...row, key: row.year, name: row.year, to: ordersLink({ year: row.year, for: 'us' }), more: <YearFacts row={row} /> }))}
          />
          <div className="grid gap-6 lg:grid-cols-2">
            <Rows title={tx('Obchody podľa sumy')} empty={nothing} rows={stats.bySupplier.slice(0, 15).map((row) => ({ ...row, key: row.name, to: ordersLink({ year, supplier: row.name }) }))} />
            <Rows title={tx('Po mesiacoch')} empty={nothing} rows={stats.byMonth.map((row) => ({ ...row, key: row.month, name: `${tx(MONTHS[Number(row.month.slice(5, 7)) - 1])} ${row.month.slice(0, 4)}` }))} />
            <Rows
              title={tx('Kto objednával')}
              empty={nothing}
              rows={stats.byOrderer.map((row) => ({ ...row, key: row.id ?? 'unknown', name: (row.id && memberName(members.data, row.id)) || tx('neuvedené'), to: row.id ? ordersLink({ year, by: row.id }) : undefined }))}
            />
            <Rows
              title={tx('Pre koho sme kupovali')}
              empty={tx('Všetko bolo pre nás.')}
              rows={stats.byRecipient.map((row) => ({ ...row, key: `${row.partnerId}-${row.name}`, name: row.name || tx('neuvedené'), to: ordersLink({ year, for: 'others', q: row.name }) }))}
            />
          </div>
        </div>
      )}
    </>
  )
}
