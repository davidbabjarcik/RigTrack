import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Gauge } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { formatDate, todayIso } from '@/lib/format'
import { PhotoReadButton } from '@/features/scan/PhotoReadButton'
import { AddCounter } from './AddCounter'
import { addHourReadings, equipmentKeys, fetchHourReadings, hourReadingKeys } from './api'
import { useCheckLevels } from '@/features/checks/levels'
import { HoursChart } from './HoursChart'
import { invalidHours, latestReading, mainCounterLabel, mergeCounters, parseHours } from './hours'
import { formatNumber, hoursState, unitIdsOf, type Equipment } from './model'
import { tx, tf } from '@/lib/i18n'

type Props = { companyId: string; equipment: Equipment; canEdit: boolean; /** Len tento kus (pohľad na jeden kus). */ only?: number | null }

/**
 * Prevádzkové hodiny zariadenia s vlastným počítadlom (hlavy, zosilňovače):
 * posledný odčítaný stav, kedy ho treba odčítať znova a história odčítaní.
 * Technika môže mať viac počítadiel (beam: beh hlavy a výbojka) – pri odčítaní sa vyplnia naraz.
 * Bez nastaveného intervalu a bez odčítaní sa sekcia nezobrazí.
 */
export function OperatingHours({ companyId, equipment, canEdit, only = null }: Props) {
  const queryClient = useQueryClient()
  const today = todayIso()
  const [open, setOpen] = useState(false)
  // Stav podľa počítadla ('' = hlavné); prázdne kolónky sa nezapíšu.
  const [values, setValues] = useState<Record<string, string>>({})
  const [readOn, setReadOn] = useState(today)
  const [note, setNote] = useState('')
  // Pri evidencii po kusoch sa odčítava každý kus zvlášť (napr. každý zosilňovač má svoje počítadlo).
  const units = equipment.trackUnits && equipment.quantity > 1 ? (only !== null ? [only] : unitIdsOf(equipment)) : []
  const [unit, setUnit] = useState(only !== null ? String(only) : '')
  const [chartUnit, setChartUnit] = useState(only !== null ? String(only) : '')
  const [addedCounters, setAddedCounters] = useState<string[]>([])
  const [chartCounter, setChartCounter] = useState('')
  const checkDays = useCheckLevels(companyId).days
  const tracked = Boolean(equipment.attributes.trackHours) || equipment.hoursIntervalMonths !== null || equipment.operatingHours !== null

  const readings = useQuery({
    queryKey: hourReadingKeys.list(companyId, equipment.id),
    queryFn: () => fetchHourReadings(companyId, equipment.id),
    enabled: tracked,
  })
  const everything = readings.data ?? []
  const mainLabel = mainCounterLabel(equipment.attributes, tx)
  // Ďalšie počítadlá: nastavené pri technike, známe z odčítaní a práve pridané.
  const counters = mergeCounters(equipment.attributes.hourCounters ?? [], everything.map((reading) => reading.counter).filter(Boolean), addedCounters)
  const columns = ['', ...counters]
  const labelOf = (counter: string) => counter || mainLabel
  const filled = columns.flatMap((counter) => {
    const hours = parseHours(values[counter])
    return hours === null ? [] : [{ counter, hours }]
  })
  const valid = filled.length > 0 && !columns.some((counter) => invalidHours(values[counter])) && readOn !== '' && (units.length === 0 || unit !== '')

  const add = useMutation({
    mutationFn: () => addHourReadings(companyId, filled.map((entry) => ({ ...entry, equipmentId: equipment.id, readOn, note, unit: units.length > 0 ? Number(unit) : null }))),
    onSuccess: () => {
      setOpen(false)
      setValues({})
      setNote('')
    },
    // Prefix zoznamu techniky pokrýva detail aj históriu odčítaní.
    onSettled: () => queryClient.invalidateQueries({ queryKey: equipmentKeys.list(companyId) }),
  })

  if (!tracked) return null

  const state = hoursState(equipment, today, checkDays)
  // Posledný stav počítadla; pri evidencii po kusoch pre vybraný kus.
  const previousOf = (counter: string) => {
    if (units.length > 0) return unit ? latestReading(everything, counter, Number(unit))?.hours : undefined
    return counter ? latestReading(everything, counter)?.hours : (equipment.operatingHours ?? undefined)
  }
  const lower = filled.filter((entry) => {
    const previous = previousOf(entry.counter)
    return previous !== undefined && entry.hours < previous
  })
  // Graf zvoleného počítadla (a kusu); ponúknu sa len počítadlá, ktoré majú aspoň dve odčítania.
  const chartable = (counter: string, unitId: number | null) => everything.filter((reading) => reading.counter === counter && reading.unit === unitId)
  const chartUnits: (number | null)[] = units.length > 0 ? units : [null]
  const chartCounters = columns.filter((counter) => chartUnits.some((unitId) => chartable(counter, unitId).length > 1))
  const shownCounter = chartCounters.includes(chartCounter) ? chartCounter : (chartCounters[0] ?? '')
  const shownUnit = chartUnit || String(units.find((unitId) => chartable(shownCounter, unitId).length > 1) ?? '')
  const chartReadings = chartable(shownCounter, units.length > 0 ? Number(shownUnit) : null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (valid) add.mutate()
  }

  return (
    <section aria-labelledby="hours-heading" className="mt-6 rounded-xl border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="hours-heading" className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Gauge className="size-4" aria-hidden />{mainLabel}</h2>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {equipment.operatingHours !== null ? `${units.length > 0 ? tx('najviac ') : ''}${formatNumber(equipment.operatingHours)} h` : tx('neodčítané')}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {equipment.hoursReadOn && tf('odčítané {0}', formatDate(equipment.hoursReadOn))}
            {state.state === 'unknown' && tx('Počítadlo ešte nebolo odčítané.')}
            {'dueOn' in state && (
              <span className={state.state === 'overdue' ? 'text-destructive' : state.state === 'soon' ? 'text-accent' : undefined}>
                {' '}{tx('· ďalšie odčítanie')}{' '}{formatDate(state.dueOn)}
                {state.state === 'overdue' && tx(' (po termíne)')}
              </span>
            )}
          </p>
        </div>
        {canEdit && !open && (
          <Button size="sm" onClick={() => setOpen(true)}>{tx('Zapísať odčítanie')}</Button>
        )}
      </div>

      {units.length > 0 ? (
        <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
          {units.map((unitId) => (
            <li key={unitId} className="rounded-lg border px-3 py-1.5">
              {columns.map((counter) => {
                const latest = latestReading(everything, counter, unitId)
                return (
                  <span key={counter} className="flex justify-between gap-2">
                    <span className="min-w-0 break-words">
                      {counter === '' && <span className="font-medium">#{unitId}</span>}
                      {counters.length > 0 && <span className="text-muted-foreground">{counter === '' && ' · '}{labelOf(counter)}</span>}
                    </span>
                    <span className="shrink-0 tabular-nums">{latest ? `${formatNumber(latest.hours)} h · ${formatDate(latest.readOn)}` : <span className="text-muted-foreground">{tx('neodčítané')}</span>}</span>
                  </span>
                )
              })}
            </li>
          ))}
        </ul>
      ) : (
        counters.length > 0 && (
          <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
            {counters.map((name) => {
              const latest = latestReading(everything, name)
              return (
                <li key={name} className="flex justify-between gap-2 rounded-lg border px-3 py-1.5">
                  <span className="min-w-0 font-medium break-words">{name}</span>
                  <span className="shrink-0 tabular-nums">{latest ? `${formatNumber(latest.hours)} h · ${formatDate(latest.readOn)}` : <span className="text-muted-foreground">{tx('neodčítané')}</span>}</span>
                </li>
              )
            })}
          </ul>
        )
      )}

      {open && (
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3 border-t pt-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {units.length > 0 && (
              <SelectField label={tx('Kus')} required value={unit} onChange={(e) => setUnit(e.target.value)}>
                <option value="">{tx('— vyberte kus —')}</option>
                {units.map((unitId) => (
                  <option key={unitId} value={unitId}>
                    #{unitId}
                    {equipment.unitInfo?.[String(unitId)]?.serial ? ` · SN ${equipment.unitInfo[String(unitId)].serial}` : ''}
                  </option>
                ))}
              </SelectField>
            )}
            {columns.map((counter) => (
              <div key={counter} className="flex flex-col gap-1">
                <Field
                  label={tf('{0} (h)', labelOf(counter))}
                  inputMode="decimal"
                  autoFocus={counter === ''}
                  placeholder={previousOf(counter) !== undefined ? tf('naposledy {0}', formatNumber(previousOf(counter)!)) : tx('napr. 1350')}
                  error={invalidHours(values[counter]) ? tx('Zadajte číslo') : undefined}
                  value={values[counter] ?? ''}
                  onChange={(e) => setValues({ ...values, [counter]: e.target.value })}
                />
                {/* Odfotený displej: appka ponúkne nájdené čísla, vybrať treba vždy ručne. */}
                <PhotoReadButton
                  label={columns.length > 1 ? tf('{0} z fotky displeja', labelOf(counter)) : tx('Z fotky displeja')}
                  confirm
                  read={async (photo) => {
                    const [{ readPhoto }, { findHourReadings }] = await Promise.all([import('@/features/scan/photoText'), import('@/features/scan/labelText')])
                    return findHourReadings((await readPhoto(photo)).text).map(String)
                  }}
                  format={(value) => `${formatNumber(Number(value))} h`}
                  onPick={(value) => setValues((current) => ({ ...current, [counter]: value.replace('.', ',') }))}
                  empty={tx('Na fotke som číslo nenašiel. Odfoťte displej zblízka a bez odleskov, alebo stav opíšte.')}
                />
              </div>
            ))}
            <Field label={tx('Dátum odčítania')} type="date" required max={today} value={readOn} onChange={(e) => setReadOn(e.target.value)} />
            <Field label={tx('Poznámka')} maxLength={500} placeholder={tx('napr. po výmene lampy')} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          {/* Ďalšie počítadlo, napr. výbojka popri behu hlavy. */}
          <AddCounter counters={counters} mainLabel={mainLabel} onAdd={(name) => setAddedCounters([...addedCounters, name])} />
          {counters.length > 0 && <p className="text-sm text-muted-foreground">{tx('Vyplňte len počítadlá, ktoré ste odčítali; prázdne sa preskočia.')}</p>}
          {lower.map((entry) => (
            <p key={entry.counter} role="status" className="text-sm text-accent">
              {tf('{0}: stav je nižší ako posledný odčítaný ({1} h). Ak bolo počítadlo vynulované, napíšte to do poznámky.', labelOf(entry.counter), formatNumber(previousOf(entry.counter)!))}
            </p>
          ))}
          {add.isError && (
            <p role="alert" className="text-sm text-destructive">{tx('Odčítanie sa nepodarilo zapísať.')}</p>
          )}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={add.isPending || !valid}>
              {add.isPending ? 'Zapisujem…' : tx('Uložiť odčítanie')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>{tx('Zrušiť')}</Button>
          </div>
        </form>
      )}

      {chartCounters.length > 1 && (
        <SelectField label={tx('Graf pre počítadlo')} className="mt-4 sm:w-56" value={shownCounter} onChange={(e) => setChartCounter(e.target.value)}>
          {chartCounters.map((counter) => (
            <option key={counter} value={counter}>
              {labelOf(counter)}
            </option>
          ))}
        </SelectField>
      )}
      {units.length > 0 && everything.some((reading) => reading.unit !== null) && (
        <SelectField label={tx('Graf pre kus')} className="mt-4 sm:w-56" value={shownUnit} onChange={(e) => setChartUnit(e.target.value)}>
          {units.map((unitId) => (
            <option key={unitId} value={unitId}>
              #{unitId}
            </option>
          ))}
        </SelectField>
      )}
      {chartReadings.length > 1 && <HoursChart readings={chartReadings} />}

      {readings.data && readings.data.length > 0 && (
        <details className="mt-4 border-t pt-3 text-sm">
          <summary className="cursor-pointer text-muted-foreground">{tx('História odčítaní (')}{readings.data.length})</summary>
          <ul className="mt-2 flex flex-col gap-2">
            {readings.data.map((reading) => (
              <li key={reading.id}>
                {counters.length > 0 && <span className="font-medium">{labelOf(reading.counter)} · </span>}
                {reading.unit !== null && <span className="font-medium">#{reading.unit} · </span>}
                <span className="font-medium tabular-nums">{formatNumber(reading.hours)} h</span> · {formatDate(reading.readOn)} ·{' '}
                {reading.authorName || tx('neznámy')}
                {reading.note && <span className="block text-muted-foreground">{reading.note}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
