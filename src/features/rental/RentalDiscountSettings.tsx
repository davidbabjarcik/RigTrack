import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { Fragment, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { printKeys, saveCompanyPrefs, useCompanyPrefs, type CompanyPrefs } from '@/features/print/api'
import { tf, tx } from '@/lib/i18n'
import { discountTiers, MAX_TIERS } from './discounts'

type Draft = { from: string; pct: string }

const toDraft = (prefs: CompanyPrefs): Draft[] => discountTiers(prefs.rentalDiscounts).map((tier) => ({ from: String(tier.from), pct: String(tier.pct) }))

function TierForm({ companyId, current }: { companyId: string; current: CompanyPrefs }) {
  const queryClient = useQueryClient()
  const [rows, setRows] = useState<Draft[]>(() => toDraft(current))
  const tiers = discountTiers(rows.map((row) => ({ from: Number(row.from), pct: Number(row.pct.replace(',', '.')) })))
  // Riadok, ktorý sa nedá uložiť (prázdne, menej ako 2 dni, zľava mimo 0–100 alebo rovnaký počet dní dvakrát).
  const invalid = rows.filter((row) => row.from.trim() || row.pct.trim()).length !== tiers.length
  const save = useMutation({
    mutationFn: () => saveCompanyPrefs(companyId, current, { rentalDiscounts: tiers }),
    onSuccess: () => setRows(tiers.map((tier) => ({ from: String(tier.from), pct: String(tier.pct) }))),
    onSettled: () => queryClient.invalidateQueries({ queryKey: printKeys.prefs(companyId) }),
  })
  const set = (index: number, patch: Partial<Draft>) => {
    save.reset()
    setRows(rows.map((row, at) => (at === index ? { ...row, ...patch } : row)))
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border bg-surface p-4"
      onSubmit={(event: FormEvent) => {
        event.preventDefault()
        if (!invalid) save.mutate()
      }}
    >
      <p className="text-sm text-muted-foreground">{tx('Zľava sa sama doplní do novej výpožičky a do riadku ponuky podľa počtu dní a dá sa prepísať. Už uložené doklady sa nemenia.')}</p>
      {rows.length === 0 && <p className="text-sm">{tx('Zatiaľ žiadne zľavy.')}</p>}
      {rows.length > 0 && (
        <div className="grid max-w-sm grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 text-sm">
          <span className="text-muted-foreground">{tx('Od (dní)')}</span>
          <span className="text-muted-foreground">{tx('Zľava (%)')}</span>
          <span />
          {rows.map((row, index) => (
            <Fragment key={index}>
              <input
                type="number"
                inputMode="numeric"
                min={2}
                max={3650}
                step={1}
                aria-label={tf('Od koľkých dní – stupeň {0}', index + 1)}
                className="h-10 w-full rounded-lg border bg-background px-3"
                value={row.from}
                onChange={(event) => set(index, { from: event.target.value })}
              />
              <input
                inputMode="decimal"
                maxLength={6}
                aria-label={tf('Zľava v % – stupeň {0}', index + 1)}
                className="h-10 w-full rounded-lg border bg-background px-3"
                value={row.pct}
                onChange={(event) => set(index, { pct: event.target.value })}
              />
              <Button type="button" variant="ghost" size="sm" aria-label={tf('Odstrániť stupeň {0}', index + 1)} onClick={() => (save.reset(), setRows(rows.filter((_, at) => at !== index)))}>
                <X className="size-4" aria-hidden />
              </Button>
            </Fragment>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {rows.length < MAX_TIERS && (
          <Button type="button" variant="outline" size="sm" onClick={() => setRows([...rows, { from: '', pct: '' }])}>
            <Plus className="size-4" aria-hidden />{tx('Pridať stupeň')}
          </Button>
        )}
        <Button type="submit" size="sm" disabled={save.isPending || invalid}>{save.isPending ? tx('Ukladám…') : tx('Uložiť zľavy')}</Button>
        {save.isSuccess && <span role="status" className="text-sm text-muted-foreground">{tx('Uložené.')}</span>}
      </div>
      {invalid && <p className="text-sm text-destructive">{tx('Pri každom stupni vyplňte aspoň 2 dni a zľavu väčšiu ako 0 a najviac 100 %. Rovnaký počet dní nesmie byť dvakrát.')}</p>}
      {save.isError && <p role="alert" className="text-sm text-destructive">{tx('Uloženie zlyhalo. Skúste to znova.')}</p>}
    </form>
  )
}

export function RentalDiscountSettings({ companyId }: { companyId: string }) {
  const prefs = useCompanyPrefs(companyId)
  if (!prefs.data) return null
  return <TierForm companyId={companyId} current={prefs.data} />
}
