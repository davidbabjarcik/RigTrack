import { formatMoney } from '@/lib/format'
import { tf, tx } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { offerMargin, type Offer } from './model'

/** Čo firme ostane, keď zaplatí techniku od iných firiem. Len v editore ponuky, klient to nevidí. */
export function OfferMargin({ offer }: { offer: Pick<Offer, 'sections' | 'hired' | 'totalOverride' | 'vatMode' | 'vatPct'> }) {
  const margin = offerMargin(offer)
  if (!margin) return null
  const money = (value: number) => formatMoney(value, 'EUR')
  const rows = [
    { label: offer.vatMode === 'none' ? tx('Cena ponuky') : tx('Cena ponuky bez DPH'), value: margin.revenue },
    { label: tx('Zaplatíte za požičanú techniku'), value: margin.cost },
  ]
  return (
    <section aria-label={tx('Náklady a zisk')} className="rounded-xl border bg-surface p-4">
      <h2 className="font-semibold">{tx('Náklady a zisk')}</h2>
      <p className="text-sm text-muted-foreground">{tx('Vidí to iba vaša firma. Klient to v ponuke ani cez odkaz neuvidí.')}</p>
      <dl className="mt-3 flex flex-col gap-1 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-3">
            <dt>{row.label}</dt>
            <dd className="tabular-nums">{money(row.value)}</dd>
          </div>
        ))}
        <div className="mt-1 flex justify-between gap-3 border-t pt-2 text-base font-semibold">
          <dt>{tx('Ostane vám')}</dt>
          <dd className={cn('tabular-nums', margin.profit < 0 && 'text-destructive')}>{money(margin.profit)}</dd>
        </div>
      </dl>
      {margin.missing > 0 && <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">{tf('Požičané položky bez nákladu: {0}. Skutočný zisk bude nižší.', margin.missing)}</p>}
      <p className="mt-2 text-xs text-muted-foreground">{tx('Mzdy, doprava a ďalšie výdavky v tom nie sú.')}</p>
    </section>
  )
}
