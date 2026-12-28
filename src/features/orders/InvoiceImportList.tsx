import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { LeaveGuard } from '@/components/feedback/LeaveGuard'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { Button, LinkButton } from '@/components/ui/button'
import { SelectField } from '@/components/ui/field'
import { useAuth } from '@/features/auth/auth-context'
import { memberName, useMembers } from '@/features/companies/useMembers'
import type { Equipment, Lookup } from '@/features/equipment/model'
import { formatMoney } from '@/lib/format'
import { fetchCreditNumbers, fetchOrders, orderKeys } from './api'
import { InvoiceDropZone, type ZoneMessage } from './InvoiceDropZone'
import { canSave, planImport, type EntryState, type ImportEntry, type PlannedEntry } from './import/batch'
import { invoiceValues, rememberedFor, runImport } from './import/run'
import type { ParsedDocument } from './import/thomann'
import { InvoiceImportRow } from './InvoiceImportRow'
import { newOrderFlags, type OrderFormValues } from './model'
import { OrderForm } from './OrderForm'
import { tf, tx } from '@/lib/i18n'

type Props = {
  companyId: string
  equipment: Equipment[]
  categories: Lookup[]
  entries: ImportEntry[]
  reading: { done: number; total: number } | null
  message: ZoneMessage | null
  onFiles: (files: File[]) => void
  onClose: () => void
}

const SECTIONS: { title: string; states: EntryState[] }[] = [
  { title: 'Treba skontrolovať', states: ['check'] },
  { title: 'Pripravené na uloženie', states: ['ready'] },
  { title: 'Uložené', states: ['saved'] },
  { title: 'Vynechané', states: ['stored', 'duplicate', 'unreadable'] },
]

/** „faktúry 12 za 1 200,00 €, dobropisy 2 za 35,00 €“ */
function countsLabel(entries: PlannedEntry[]) {
  const part = (type: ParsedDocument['type'], label: string) => {
    const found = entries.filter((entry) => entry.document?.type === type)
    if (found.length === 0) return ''
    const total = found.reduce((sum, entry) => sum + entry.document!.total, 0)
    return tf(label, found.length, formatMoney(total, found[0].document!.currency))
  }
  return [part('invoice', 'faktúry {0} za {1}'), part('credit', 'dobropisy {0} za {1}')].filter(Boolean).join(', ')
}

/** Viac faktúr a dobropisov naraz: prehľad, čo sa uloží, a uloženie jedným tlačidlom. */
export function InvoiceImportList({ companyId, equipment, categories, entries, reading, message, onFiles, onClose }: Props) {
  const queryClient = useQueryClient()
  const userId = useAuth().session?.user.id ?? ''
  const members = useMembers(companyId)
  const orders = useQuery({ queryKey: orderKeys.list(companyId), queryFn: () => fetchOrders(companyId) })
  const credits = useQuery({ queryKey: orderKeys.creditNumbers(companyId), queryFn: () => fetchCreditNumbers(companyId) })
  const [saved, setSaved] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [chosen, setChosen] = useState<Record<string, string>>({})
  const [ticked, setTicked] = useState<Record<string, boolean>>({})
  const [addToStock, setAddToStock] = useState(true)
  const [orderedBy, setOrderedBy] = useState(userId)
  const [opened, setOpened] = useState<{ entry: PlannedEntry; values: OrderFormValues } | null>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [problem, setProblem] = useState('')
  const stopped = useRef(false)
  const lastOpened = useRef('')
  const running = progress !== null

  // Odchod zo stránky ukladanie zastaví po rozpísanom doklade.
  useEffect(() => () => void (stopped.current = true), [])
  useEffect(() => {
    if (!running) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [running])
  useEffect(() => {
    if (opened) return window.scrollTo(0, 0)
    document.getElementById(lastOpened.current)?.scrollIntoView({ block: 'center' })
  }, [opened])

  if (orders.isPending || credits.isPending) return <LoadingBlock />
  if (!orders.data || !credits.data) return <ErrorBlock message={tx('Objednávky sa nepodarilo načítať.')} onRetry={() => void Promise.all([orders.refetch(), credits.refetch()])} />

  const plan = planImport(entries, { orders: orders.data, credits: credits.data, saved, chosen })
  const isTicked = (entry: PlannedEntry) => canSave(entry) && (ticked[entry.id] ?? entry.state === 'ready')
  const selected = plan.filter(isTicked)
  const unsaved = plan.some((entry) => entry.state === 'ready' || entry.state === 'check')

  const batch = { companyId, categories, entries }

  async function open(entry: PlannedEntry) {
    setProblem('')
    try {
      const memory = await rememberedFor(batch, [entry.document!])
      lastOpened.current = entry.id
      setOpened({ entry, values: { ...invoiceValues(batch, entry.document!, memory), ...newOrderFlags(orderedBy), addToStock } })
    } catch {
      setProblem(tx('Údaje sa nepodarilo načítať.'))
    }
  }

  async function save() {
    stopped.current = false
    setProblem('')
    setErrors({})
    setProgress({ done: 0, total: selected.length })
    try {
      let done = 0
      let total = selected.length
      await runImport({
        ...batch,
        saved,
        chosen,
        isPicked: isTicked,
        // Posiela sa len to, čo sa líši od predvoleného, aby každý doklad nebol o požiadavku dlhší.
        flags: { orderedBy: orderedBy === userId ? undefined : orderedBy, addToStock: addToStock ? undefined : false },
        onStart: (count) => (total = count),
        onResult: (entry, result) => {
          setProgress({ done: ++done, total })
          if ('orderId' in result) setSaved((current) => ({ ...current, [entry.id]: result.orderId }))
          else setErrors((current) => ({ ...current, [entry.id]: result.error }))
        },
        stopped: () => stopped.current,
      })
      // Nákupy zakladajú a dopĺňajú aj techniku, preto celý strom firmy. Na nové načítanie sa nečaká, uložené už je.
      void queryClient.invalidateQueries({ queryKey: ['company', companyId] })
    } catch {
      setProblem(tx('Ukladanie sa nepodarilo spustiť. Skontrolujte pripojenie a skúste to znova.'))
    } finally {
      setProgress(null)
    }
  }

  if (opened) {
    return (
      <>
        <p className="mb-4 rounded-xl border bg-surface px-4 py-3 text-sm break-words">
          {tf('Faktúra {0} zo súboru {1}. Po uložení sa vrátite na zoznam dokladov.', opened.entry.document!.number, opened.entry.fileName)} {opened.entry.reason}
        </p>
        <OrderForm
          companyId={companyId}
          equipment={equipment}
          categories={categories}
          initial={opened.values}
          onSaved={(id) => {
            setSaved((current) => ({ ...current, [opened.entry.id]: id }))
            setOpened(null)
          }}
          onCancel={() => setOpened(null)}
        />
      </>
    )
  }

  const savedNow = plan.filter((entry) => entry.state === 'saved')
  const failed = Object.keys(errors).length
  return (
    <div className="flex flex-col gap-6">
      {running && <LeaveGuard question={tx('Doklady sa ešte ukladajú. Naozaj chcete odísť?')} />}
      <InvoiceDropZone reading={reading} disabled={running} message={message} onFiles={onFiles} />

      <div className="flex flex-col gap-4 rounded-xl border bg-surface p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label={tx('Objednal')} disabled={running} value={orderedBy} onChange={(event) => setOrderedBy(event.target.value)}>
            {(members.data ?? []).map((member) => (
              <option key={member.userId} value={member.userId}>
                {memberName(members.data, member.userId)}
              </option>
            ))}
            {!members.data && <option value={userId}>{tx('ja')}</option>}
          </SelectField>
          <label className="flex items-center gap-2 self-end pb-3 text-sm">
            <input type="checkbox" className="size-4" disabled={running} checked={!addToStock} onChange={(event) => setAddToStock(!event.target.checked)} />
            {tx('Nepridávať nič do techniky')}
          </label>
        </div>
        <p className="text-sm text-muted-foreground">
          {addToStock
            ? tx('Tovar z faktúr sa pridá do techniky: jeden kus ako samostatná položka, viac kusov ako jedna položka s počtom. Dobropisy počty nemenia.')
            : tx('Nákupy sa len zaevidujú, technika sa nezmení.')}
        </p>
        <p role="status" className="font-medium">
          {progress
            ? tf('Spracované {0} z {1}…', progress.done, progress.total)
            : selected.length > 0
              ? tf('Vybrané: {0}', countsLabel(selected))
              : savedNow.length > 0
                ? tf('Uložené: {0}', countsLabel(savedNow))
                : tx('Nie je vybraný žiadny doklad.')}
        </p>
        {!running && selected.length > 0 && savedNow.length > 0 && <p>{tf('Uložené: {0}', countsLabel(savedNow))}</p>}
        {!running && failed > 0 && (
          <p role="alert" className="text-sm text-destructive">
            {tf('Neuložené doklady: {0}. Dôvod je pri každom z nich; pri ďalšom uložení sa skúsia znova.', failed)}
          </p>
        )}
        {problem && (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {running ? (
            <Button variant="outline" onClick={() => (stopped.current = true)}>{tx('Zastaviť')}</Button>
          ) : (
            <>
              {(selected.length > 0 || savedNow.length === 0) && (
                <Button disabled={selected.length === 0 || reading !== null} onClick={() => void save()}>
                  {tf('Uložiť vybrané ({0})', selected.length)}
                </Button>
              )}
              {savedNow.length > 0 && <LinkButton to="/orders" variant={selected.length > 0 ? 'outline' : 'default'}>{tx('Otvoriť objednávky')}</LinkButton>}
              <Button variant="outline" onClick={() => (!unsaved || window.confirm(tx('Neuložené doklady zo zoznamu zmiznú. Zavrieť zoznam?'))) && onClose()}>
                {tx('Zavrieť zoznam')}
              </Button>
            </>
          )}
        </div>
      </div>

      {SECTIONS.map(({ title, states }) => {
        const rows = plan.filter((entry) => states.includes(entry.state))
        if (rows.length === 0) return null
        return (
          <section key={title}>
            <h2 className="mb-2 text-sm font-medium text-muted-foreground">
              {tx(title)} ({rows.length})
            </h2>
            <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
              {rows.map((entry) => (
                <InvoiceImportRow
                  key={entry.id}
                  companyId={companyId}
                  entry={entry}
                  entries={entries}
                  orders={orders.data}
                  error={errors[entry.id] ?? ''}
                  locked={running}
                  ticked={isTicked(entry)}
                  onTick={(value) => setTicked((current) => ({ ...current, [entry.id]: value }))}
                  chosen={chosen[entry.id] ?? ''}
                  onChoose={(value) => setChosen((current) => ({ ...current, [entry.id]: value }))}
                  onOpen={() => void open(entry)}
                />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
