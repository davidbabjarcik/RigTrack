import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Gauge } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { todayIso } from '@/lib/format'
import { cn } from '@/lib/utils'
import { AddCounter } from './AddCounter'
import { addHourReadings, fetchHourCounters } from './api'
import { invalidHours, mainCounterLabel, mergeCounters, parseHours } from './hours'
import { unitIdsOf, type Equipment } from './model'
import { tx, tf } from '@/lib/i18n'

type Row = { key: string; label: string; part: Equipment; unit: number | null }

/** Odčítanie hodín všetkým kusom rozdelenej techniky naraz (jeden dátum, pri každom kuse stav všetkých počítadiel). */
type Props = { companyId: string; parts: Equipment[]; caseName: (caseId: string | null) => string; open?: boolean; onOpen?: () => void; onClose?: () => void }

export function GroupHours({ companyId, parts, caseName, open = false, onOpen, onClose }: Props) {
  const queryClient = useQueryClient()
  const [readOn, setReadOn] = useState(todayIso())
  const [values, setValues] = useState<Record<string, string>>({})
  const [added, setAdded] = useState<string[]>([])
  const known = useQuery({
    queryKey: ['company', companyId, 'hour-counters', parts.map((part) => part.id).join(',')],
    queryFn: () => fetchHourCounters(companyId, parts.map((part) => part.id)),
    enabled: open,
  })
  // Kolónky: hlavné počítadlo ('') a ďalšie – nastavené pri technike, známe z odčítaní a práve pridané.
  const mainLabel = mainCounterLabel(parts.find((part) => part.attributes.hoursLabel)?.attributes ?? {}, tx)
  const counters = mergeCounters(parts.flatMap((part) => part.attributes.hourCounters ?? []), known.data ?? [], added)
  const columns = ['', ...counters]
  const cell = (row: Row, counter: string) => `${row.key}|${counter}`
  // Pri evidencii po kusoch (viac kusov v časti) má každý kus svoje počítadlo, inak celá časť.
  const rows: Row[] = parts
    .flatMap((part): Row[] =>
      part.trackUnits && part.quantity > 1
        ? unitIdsOf(part).map((unit) => ({ key: `${part.id}-${unit}`, label: `#${unit}`, part, unit }))
        : [{ key: part.id, label: part.trackUnits && part.unitIds.length === 1 ? `#${part.unitIds[0]}` : part.name, part, unit: null }],
    )
    .sort((a, b) => (a.unit ?? 0) - (b.unit ?? 0))
  const filled = rows.flatMap((row) =>
    columns.flatMap((counter) => {
      const hours = parseHours(values[cell(row, counter)])
      return hours === null ? [] : [{ equipmentId: row.part.id, unit: row.unit, counter, hours, readOn, note: '' }]
    }),
  )
  const invalid = rows.some((row) => columns.some((counter) => invalidHours(values[cell(row, counter)])))

  const save = useMutation({
    mutationFn: () => addHourReadings(companyId, filled),
    onSuccess: () => {
      setValues({})
      onClose?.()
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['company', companyId] }),
  })

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={onOpen}>
        <Gauge className="size-4" aria-hidden />{tx('Odčítať hodiny všetkým')}</Button>
    )
  }
  return (
    <section aria-labelledby="group-hours-heading" className="mb-6 w-full rounded-xl border border-accent/40 bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <h2 id="group-hours-heading" className="font-medium">
          {tx('Odčítať hodiny všetkým')}
        </h2>
        <Field label={tx('Dátum odčítania')} type="date" className="w-44" value={readOn} onChange={(event) => setReadOn(event.target.value)} />
      </div>
      <div className="mb-3">
        <AddCounter counters={counters} mainLabel={mainLabel} onAdd={(name) => setAdded([...added, name])} />
      </div>
      <p className="mb-3 text-sm text-muted-foreground">{tx('Vyplňte stav počítadla pri kusoch, ktoré ste odčítali; prázdne sa preskočia.')}</p>
      <ul className={cn('grid gap-2', counters.length === 0 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'lg:grid-cols-2')}>
        {rows.map((row) => (
          <li key={row.key} className={cn('flex gap-2', counters.length === 0 ? 'items-center' : 'flex-wrap items-end rounded-lg border p-2')}>
            <span className={cn('shrink-0 text-sm', counters.length === 0 ? 'w-28' : 'w-full sm:w-28')}>
              <span className="block font-medium">{tx(row.label)}</span>
              <span className="block truncate text-xs text-muted-foreground">{row.part.caseId ? caseName(row.part.caseId) : tx('mimo case')}</span>
            </span>
            {columns.map((counter) => (
              <label key={counter} className="min-w-28 flex-1 text-xs text-muted-foreground">
                {counters.length > 0 && <span className="mb-1 block break-words">{counter || mainLabel}</span>}
                <input
                  inputMode="decimal"
                  aria-label={`${tx(row.label)} – ${counter || mainLabel}`}
                  aria-invalid={invalidHours(values[cell(row, counter)])}
                  placeholder={tx('hodiny')}
                  className="h-10 w-full min-w-0 rounded-lg border bg-background px-3 text-sm text-foreground aria-invalid:border-destructive"
                  value={values[cell(row, counter)] ?? ''}
                  onChange={(event) => setValues({ ...values, [cell(row, counter)]: event.target.value })}
                />
              </label>
            ))}
          </li>
        ))}
      </ul>
      {save.isError && <p className="mt-2 text-sm text-destructive">{tx('Odčítania sa nepodarilo uložiť.')}</p>}
      <div className="mt-4 flex gap-2">
        <Button disabled={filled.length === 0 || invalid || !readOn || save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? tx('Ukladám…') : tf('Uložiť {0}', filled.length > 0 ? `(${filled.length})` : '')}
        </Button>
        <Button variant="ghost" onClick={onClose}>{tx('Zrušiť')}</Button>
      </div>
    </section>
  )
}
