import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { useStaff } from '@/features/staff/useStaff'
import { cn } from '@/lib/utils'
import { MakerNameField } from './MakerNameField'

import { type Maker, type MakerMode, type MakerRow, makersOver } from './makers'
import { tx, tf } from '@/lib/i18n'

export type { Maker, MakerMode, MakerRow } from './makers'

type Props = {
  companyId: string
  mode: MakerMode
  onMode: (mode: MakerMode) => void
  oneName: string
  onOneName: (name: string) => void
  rows: MakerRow[]
  onRow: (key: string, makers: Maker[]) => void
}

const MODES: { id: MakerMode; label: string }[] = [
  { id: 'none', label: 'Nezadávať' },
  { id: 'one', label: 'Všetky jeden človek' },
  { id: 'split', label: 'Rôzni ľudia' },
  { id: 'bought', label: 'Kúpené hotové' },
]

/** Kto káble vyrobil (spájkoval): jeden človek na všetko, alebo pri každej dĺžke kto koľko kusov. */
export function CableMakersField({ companyId, mode, onMode, oneName, onOneName, rows, onRow }: Props) {
  // Výber zo zamestnancov (aj brigádnikov); kto v tíme nie je, zadá sa ako „Iná osoba“.
  const staff = useStaff(companyId)
  const names = [...new Set(staff.people.filter((person) => person.active).map((person) => person.name.trim()).filter(Boolean))]

  return (
    <div className="sm:col-span-2">
      <p className="mb-1.5 text-sm font-medium">{tx('Kto káble vyrobil')}</p>
      <div role="radiogroup" aria-label={tx('Kto káble vyrobil')} className="mb-2 flex flex-wrap gap-1 rounded-lg bg-muted p-1 sm:inline-flex">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={mode === item.id}
            onClick={() => onMode(item.id)}
            className={cn('rounded-md px-3 py-1.5 text-sm font-medium', mode === item.id ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
          >
            {tx(item.label)}
          </button>
        ))}
      </div>

      {mode === 'one' && (
        <MakerNameField label={tx('Kto vyrobil všetky kusy')} names={names} value={oneName} onChange={onOneName} />
      )}

      {mode === 'split' && (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => {
            const done = row.makers.reduce((sum, maker) => sum + (Number.isFinite(maker.count) ? maker.count : 0), 0)
            const over = makersOver(row)
            const set = (index: number, patch: Partial<Maker>) => onRow(row.key, row.makers.map((maker, i) => (i === index ? { ...maker, ...patch } : maker)))
            return (
              <li key={row.key} className="rounded-lg border p-3">
                <p className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-medium">
                    {row.title} · {Number.isFinite(row.quantity) ? row.quantity : 0}{' '}{tx('ks')}</span>
                  <span className={over ? 'text-destructive' : 'text-muted-foreground'}>
                    {over ? tf('Spolu {0} ks – viac ako {1}', done, row.quantity) : done < row.quantity ? tf('bez výrobcu {0} ks', row.quantity - done) : tx('všetky kusy majú výrobcu')}
                  </span>
                </p>
                {row.makers.length > 0 && (
                  <ul className="mb-2 flex flex-col gap-2">
                    {row.makers.map((maker, index) => (
                      <li key={index} className="grid grid-cols-[1fr_6rem_2.5rem] items-start gap-2">
                        <MakerNameField label={tf('Kto – {0}', row.title)} hideLabel names={names} value={maker.name} onChange={(name) => set(index, { name })} />
                        <Field
                          label={tf('Kusov – {0}', row.title)}
                          hideLabel
                          type="number"
                          inputMode="numeric"
                          min={1}
                          value={Number.isFinite(maker.count) ? maker.count : ''}
                          onChange={(event) => set(index, { count: event.target.valueAsNumber })}
                        />
                        <Button variant="ghost" className="h-11 px-0" aria-label={tf('Odobrať výrobcu {0} – {1}', index + 1, row.title)} onClick={() => onRow(row.key, row.makers.filter((_, i) => i !== index))}>
                          <Trash2 className="size-4" aria-hidden />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={done >= row.quantity}
                  onClick={() => onRow(row.key, [...row.makers, { name: '', count: Math.max(1, row.quantity - done) }])}
                >
                  <Plus className="size-4" aria-hidden />{tx('Pridať človeka')}</Button>
              </li>
            )
          })}
        </ul>
      )}
      {mode === 'bought' && <p className="text-xs text-muted-foreground">{tx('Káble sú kúpené hotové – do štatistiky „kto spravil najviac káblov“ sa nerátajú.')}</p>}
      {(mode === 'one' || mode === 'split') && <p className="mt-1 text-xs text-muted-foreground">{tx('V Štatistikách potom uvidíte, kto spravil najviac káblov.')}</p>}
    </div>
  )
}
