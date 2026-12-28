import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Box, ExternalLink, Plus, RefreshCw, Speaker, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { useCompany, type Membership } from '@/features/companies/company-context'
import { EQUIPMENT_KINDS, KIND_LABELS, type EquipmentKind } from '@/features/equipment/model'
import { formatDate } from '@/lib/format'
import {
  createOwnCase,
  createOwnEverywhere,
  keptOnly,
  myEquipmentKeys,
  placeKeptItem,
  removeKeptItem,
  shareEquipment,
  syncEquipment,
  unshareEquipment,
  useKeptGear,
  useMyCases,
  useMyEquipment,
  type KeptItem,
} from './myEquipment'
import { tx, tf } from '@/lib/i18n'

const ALL = 'all'
const EMPTY_ITEM = { name: '', kind: 'audio' as EquipmentKind, quantity: '1', manufacturer: '', model: '' }

/** Moja vlastná technika a moje case / racky: zoznam, pridanie, pridanie do ďalšej firmy, prenesenie zmien a odobratie. */
export function MyEquipmentEverywhere({ userId, memberships }: { userId: string; memberships: Membership[] }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { setActive } = useCompany()
  const gear = useMyEquipment(userId)
  const cases = useMyCases(userId)
  const kept = useKeptGear(userId)
  const [item, setItem] = useState(EMPTY_ITEM)
  const [itemTarget, setItemTarget] = useState(memberships.length > 1 ? ALL : (memberships[0]?.companyId ?? ''))
  const [caseName, setCaseName] = useState('')
  const [caseTarget, setCaseTarget] = useState(memberships[0]?.companyId ?? '')
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: myEquipmentKeys.all(userId) }),
      queryClient.invalidateQueries({ queryKey: myEquipmentKeys.cases(userId) }),
      queryClient.invalidateQueries({ queryKey: myEquipmentKeys.kept(userId) }),
      queryClient.invalidateQueries({ queryKey: ['company'] }),
    ])
  const share = useMutation({ mutationFn: ({ id, companyId }: { id: string; companyId: string }) => shareEquipment(id, companyId), onSettled: refresh })
  const sync = useMutation({ mutationFn: syncEquipment, onSettled: refresh })
  const unshare = useMutation({ mutationFn: unshareEquipment, onSettled: refresh })
  const addItem = useMutation({
    mutationFn: () =>
      createOwnEverywhere(itemTarget === ALL ? memberships.map((m) => m.companyId) : [itemTarget], {
        name: item.name.trim(),
        kind: item.kind,
        quantity: Math.max(1, Number(item.quantity) || 1),
        manufacturer: item.manufacturer,
        model: item.model,
      }),
    onSuccess: () => setItem(EMPTY_ITEM),
    onSettled: refresh,
  })
  const addCase = useMutation({ mutationFn: () => createOwnCase(caseTarget, caseName.trim()), onSuccess: () => setCaseName(''), onSettled: refresh })
  const place = useMutation({ mutationFn: ({ id, companyId }: { id: string; companyId: string }) => placeKeptItem(id, companyId), onSettled: refresh })
  const discard = useMutation({ mutationFn: removeKeptItem, onSettled: refresh })
  const busy = share.isPending || sync.isPending || unshare.isPending || addItem.isPending || addCase.isPending || place.isPending || discard.isPending
  const keptGear = keptOnly(kept.data ?? [], 'equipment', (gear.data ?? []).flatMap(({ original, copies }) => [original.id, ...copies.map((copy) => copy.id)]))
  const keptCases = keptOnly(kept.data ?? [], 'case', (cases.data ?? []).map((box) => box.id))
  const nameOf = (companyId: string) => memberships.find((m) => m.companyId === companyId)?.companyName ?? 'firma'
  const open = (companyId: string, path: string) => {
    setActive(companyId)
    navigate(path)
  }

  function submitItem(event: FormEvent) {
    event.preventDefault()
    if (item.name.trim() && itemTarget) addItem.mutate()
  }
  function submitCase(event: FormEvent) {
    event.preventDefault()
    if (caseName.trim() && caseTarget) addCase.mutate()
  }

  // Vec, ktorú nemá žiadna moja firma: dá sa pridať do ktorejkoľvek alebo úplne odstrániť.
  const keptRow = (row: KeptItem) => (
    <li key={row.id} className="flex flex-col gap-1 px-3 py-2.5">
      <span className="font-medium">
        {row.name}
        {row.item === 'equipment' && <span className="font-normal text-muted-foreground"> · {row.quantity}{' '}{tx('ks')}</span>}
      </span>
      <p className="text-muted-foreground">{tf('Nie je v žiadnej vašej firme (naposledy {0}, {1}).', row.companyName, formatDate(row.keptAt.slice(0, 10)))}</p>
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-wrap gap-1.5 py-1.5">
          {memberships.map((m) => (
            <button
              key={m.companyId}
              type="button"
              disabled={busy}
              aria-label={tf('Pridať „{0}“ do firmy {1}', row.name, m.companyName)}
              onClick={() => place.mutate({ id: row.id, companyId: m.companyId })}
              className="inline-flex items-center gap-1 rounded-full border border-dashed px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Plus className="size-3.5" aria-hidden />
              {m.companyName}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          variant="ghost"
          disabled={busy}
          onClick={() => window.confirm(tf('Odstrániť „{0}“ z Mojej techniky úplne? Už sa nedá vrátiť.', row.name)) && discard.mutate(row.id)}
        >
          <Trash2 className="size-4" aria-hidden />{tx('Odstrániť')}</Button>
      </div>
    </li>
  )

  const companyOptions = memberships.map((m) => (
    <option key={m.companyId} value={m.companyId}>
      {m.companyName}
    </option>
  ))

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
      <section className="flex flex-col gap-3 rounded-xl border bg-surface p-4" aria-labelledby="my-gear-heading">
        <h2 id="my-gear-heading" className="flex items-center gap-2 font-medium">
          <Speaker className="size-5 text-accent" aria-hidden />{tx('Technika')}</h2>
        <p className="text-sm text-muted-foreground">{tx('Technika, ktorá patrí vám. Vo firme je vedená ako vaša a dá sa dať na event. Pridajte ju aj do ďalšej firmy; zmeny pôvodnej položky sa do kópií prenesú samy.')}{' '}{tx('Keď vec zmaže firma alebo z firmy odídete, vám tu ostane.')}</p>

        {memberships.length > 0 && (
          <form onSubmit={submitItem} className="grid gap-2 rounded-lg border border-dashed p-3 sm:grid-cols-2">
            <Field label={tx('Názov *')} maxLength={120} placeholder={tx('napr. Behringer X32')} value={item.name} onChange={(e) => setItem({ ...item, name: e.target.value })} />
            <SelectField label={tx('Druh')} value={item.kind} onChange={(e) => setItem({ ...item, kind: e.target.value as EquipmentKind })}>
              {EQUIPMENT_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {tx(KIND_LABELS[kind])}
                </option>
              ))}
            </SelectField>
            <Field label={tx('Výrobca')} maxLength={80} value={item.manufacturer} onChange={(e) => setItem({ ...item, manufacturer: e.target.value })} />
            <Field label={tx('Model')} maxLength={80} value={item.model} onChange={(e) => setItem({ ...item, model: e.target.value })} />
            <Field label={tx('Počet')} type="number" min={1} value={item.quantity} onChange={(e) => setItem({ ...item, quantity: e.target.value })} />
            <SelectField label={tx('Do firmy')} value={itemTarget} onChange={(e) => setItemTarget(e.target.value)}>
              {memberships.length > 1 && <option value={ALL}>{tx('Všetky moje firmy')}</option>}
              {companyOptions}
            </SelectField>
            <Button type="submit" className="sm:col-span-2 sm:justify-self-start" disabled={busy || !item.name.trim()}>
              <Plus className="size-4" aria-hidden />
              {addItem.isPending ? tx('Pridávam…') : tx('Pridať techniku')}
            </Button>
          </form>
        )}

        {gear.isPending || kept.isPending ? (
          <p className="text-sm text-muted-foreground">{tx('Načítavam…')}</p>
        ) : gear.isError || kept.isError ? (
          <p className="text-sm text-muted-foreground">{tx('Technika sa nepodarila načítať.')}</p>
        ) : gear.data.length + keptGear.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tx('Zatiaľ nemáte žiadnu vlastnú techniku.')}</p>
        ) : (
          <ul className="divide-y rounded-lg border text-sm">
            {gear.data.map(({ original, copies }) => {
              const present = new Set([original.companyId, ...copies.map((copy) => copy.companyId)])
              const missing = memberships.filter((m) => !present.has(m.companyId))
              return (
                <li key={original.id} className="flex flex-col gap-2 px-3 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {original.name} <span className="font-normal text-muted-foreground">· {original.quantity}{' '}{tx('ks')}</span>
                    </span>
                    <span className="flex gap-1">
                      {copies.length > 0 && (
                        <Button size="sm" variant="ghost" title={tx('Kópie sa aktualizujú samy; toto ich dorovná hneď')} disabled={busy} onClick={() => sync.mutate(original.id)}>
                          <RefreshCw className="size-4" aria-hidden />{tx('Dorovnať kópie')}</Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => open(original.companyId, `/equipment/${original.id}`)}>
                        <ExternalLink className="size-4" aria-hidden />{tx('Upraviť')}</Button>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground">{nameOf(original.companyId)}</span>
                    {copies.map((copy) => (
                      <span key={copy.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                        {nameOf(copy.companyId)}
                        <button
                          type="button"
                          aria-label={tf('Odobrať z firmy {0}', nameOf(copy.companyId))}
                          className="text-muted-foreground hover:text-foreground"
                          disabled={busy}
                          onClick={() => window.confirm(tf('Odobrať „{0}“ z firmy {1}?', original.name, nameOf(copy.companyId))) && unshare.mutate(copy.id)}
                        >
                          <X className="size-3.5" aria-hidden />
                        </button>
                      </span>
                    ))}
                    {missing.map((m) => (
                      <button
                        key={m.companyId}
                        type="button"
                        disabled={busy}
                        onClick={() => share.mutate({ id: original.id, companyId: m.companyId })}
                        className="inline-flex items-center gap-1 rounded-full border border-dashed px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Plus className="size-3.5" aria-hidden />
                        {m.companyName}
                      </button>
                    ))}
                  </div>
                </li>
              )
            })}
            {keptGear.map(keptRow)}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border bg-surface p-4" aria-labelledby="my-cases-heading">
        <h2 id="my-cases-heading" className="flex items-center gap-2 font-medium">
          <Box className="size-5 text-accent" aria-hidden />{tx('Case / racky')}</h2>
        <p className="text-sm text-muted-foreground">{tx('Vaše case a racky. Techniku do nich vložíte vo firme.')}{' '}{tx('Keď vec zmaže firma alebo z firmy odídete, vám tu ostane.')}</p>
        {memberships.length > 0 && (
          <form onSubmit={submitCase} className="grid gap-2 rounded-lg border border-dashed p-3">
            <Field label={tx('Názov *')} maxLength={120} placeholder={tx('napr. Rack 6U – mikrofóny')} value={caseName} onChange={(e) => setCaseName(e.target.value)} />
            {memberships.length > 1 && (
              <SelectField label={tx('Do firmy')} value={caseTarget} onChange={(e) => setCaseTarget(e.target.value)}>
                {companyOptions}
              </SelectField>
            )}
            <Button type="submit" className="justify-self-start" disabled={busy || !caseName.trim()}>
              <Plus className="size-4" aria-hidden />
              {addCase.isPending ? tx('Pridávam…') : tx('Pridať case / rack')}
            </Button>
          </form>
        )}
        {cases.isPending || kept.isPending ? (
          <p className="text-sm text-muted-foreground">{tx('Načítavam…')}</p>
        ) : cases.isError || kept.isError ? (
          <p className="text-sm text-muted-foreground">{tx('Case sa nepodarilo načítať.')}</p>
        ) : cases.data.length + keptCases.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tx('Zatiaľ nemáte žiadny vlastný case ani rack.')}</p>
        ) : (
          <ul className="divide-y rounded-lg border text-sm">
            {cases.data.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => open(c.companyId, `/cases/${c.id}`)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-muted">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{c.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {nameOf(c.companyId)} · {c.items} {c.items === 1 ? 'vec' : c.items >= 2 && c.items <= 4 ? 'veci' : tx('vecí')}
                    </span>
                  </span>
                  <ExternalLink className="size-4 text-muted-foreground" aria-hidden />
                </button>
              </li>
            ))}
            {keptCases.map(keptRow)}
          </ul>
        )}
      </section>

      {(share.isError || sync.isError || unshare.isError || addItem.isError || addCase.isError || place.isError || discard.isError) && (
        <p className="text-sm text-destructive lg:col-span-2">{tx('Zmena sa nepodarila. Táto časť databázy ešte nie je pripravená – kontaktujte vývojára aplikácie.')}</p>
      )}
    </div>
  )
}
