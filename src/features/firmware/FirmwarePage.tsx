import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Cpu, ExternalLink, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { useCompany } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { formatDate, todayIso } from '@/lib/format'
import { tf, tx } from '@/lib/i18n'
import { can } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import {
  confirmLatest,
  deleteFirmwareModel,
  firmwareKeys,
  requestFirmwareCheck,
  saveFirmwareModel,
  saveFirmwareVersion,
  setWholeItem,
  useFirmwareEntries,
  useFirmwareModels,
  type ModelFields,
} from './api'
import { firmwareUrlAllowed, modelOverview, modelSuggestions, type CheckStatus, type FirmwareModel, type ItemFirmware, type ModelOverview } from './firmware'

const errorText = (error: unknown) => (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string' ? error.message : '')

function statusText(model: FirmwareModel) {
  if (!model.url) return tx('Bez stránky výrobcu – robot nekontroluje.')
  if (model.pending) return tx('Kontrola práve beží…')
  const when = model.checkedAt ? formatDate(model.checkedAt.slice(0, 10)) : ''
  const texts: Record<CheckStatus, string> = {
    new: tx('Ešte nekontrolované – robot stránku pozrie do týždňa.'),
    ok: tf('Robot {0}: na stránke nie je novšia verzia.', when),
    newer: tf('Robot {0}: na stránke je novšia verzia – overte a potvrďte.', when),
    changed: tf('Robot {0}: stránka sa zmenila, ale verziu nenašiel – pozrite ju ručne.', when),
    unreadable: tx('Stránka sa načítava cez JavaScript, robot z nej verziu neprečíta – kontrolujte ručne (pripomenie sa raz za mesiac).'),
    blocked: tx('Výrobca automatické čítanie stránky nepovoľuje – kontrolujte ručne (pripomenie sa raz za mesiac).'),
    failed: tf('Robot {0}: stránka sa nenačítala, skúsi to znova.', when),
  }
  return texts[model.checkStatus]
}

function ModelForm({ companyId, current, initial, onDone }: { companyId: string; current: FirmwareModel | null; initial?: Partial<ModelFields>; onDone: () => void }) {
  const queryClient = useQueryClient()
  const [fields, setFields] = useState<ModelFields>(current ?? { manufacturer: '', model: '', latestVersion: '', url: '', note: '', ...initial })
  const urlOk = !fields.url.trim() || firmwareUrlAllowed(fields.url.trim())
  const valid = fields.manufacturer.trim() !== '' && urlOk
  const save = useMutation({
    mutationFn: () => saveFirmwareModel(companyId, current?.id ?? null, fields),
    onSuccess: onDone,
    onSettled: () => queryClient.invalidateQueries({ queryKey: firmwareKeys.models(companyId) }),
  })
  const set = (patch: Partial<ModelFields>) => setFields((value) => ({ ...value, ...patch }))
  function submit(event: FormEvent) {
    event.preventDefault()
    if (valid) save.mutate()
  }
  return (
    <form onSubmit={submit} className="grid gap-3 rounded-xl border bg-surface p-4 sm:grid-cols-2">
      {!current && (
        <>
          <Field label={tx('Výrobca *')} autoFocus placeholder={tx('napr. výrobca mikrofónov')} maxLength={80} value={fields.manufacturer} onChange={(e) => set({ manufacturer: e.target.value })} />
          <Field label={tx('Model (prázdne = všetko od výrobcu)')} maxLength={80} value={fields.model} onChange={(e) => set({ model: e.target.value })} />
        </>
      )}
      <Field label={tx('Najnovšia verzia firmvéru')} placeholder={tx('napr. 2.7.12')} maxLength={40} value={fields.latestVersion} onChange={(e) => set({ latestVersion: e.target.value })} />
      <Field
        label={tx('Stránka výrobcu s firmvérom (https)')}
        type="url"
        maxLength={500}
        value={fields.url}
        error={urlOk ? undefined : tx('Len https stránka známeho výrobcu (zoznam domén je pevný kvôli bezpečnosti).')}
        onChange={(e) => set({ url: e.target.value })}
      />
      <Field label={tx('Poznámka')} className="sm:col-span-2" maxLength={300} placeholder={tx('napr. aktualizuje sa cez program výrobcu, kábel USB v case 3')} value={fields.note} onChange={(e) => set({ note: e.target.value })} />
      {save.isError && <p role="alert" className="text-sm text-destructive sm:col-span-2">{errorText(save.error).includes('duplicate') ? tx('Tento model už sledujete.') : tx('Uloženie zlyhalo. Skúste to znova.')}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={!valid || save.isPending}>
          {current ? tx('Uložiť') : tx('Sledovať model')}
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone}>{tx('Zrušiť')}</Button>
      </div>
    </form>
  )
}

/** Pole s verziou – uloží sa pri opustení poľa alebo Enteri. */
function VersionInput({ label, value, behind, disabled, onSave }: { label: string; value: string; behind: boolean; disabled: boolean; onSave: (version: string) => void }) {
  const [text, setText] = useState(value)
  const [last, setLast] = useState(value)
  if (value !== last) {
    setLast(value)
    setText(value)
  }
  const commit = () => {
    if (text.trim() !== value) onSave(text)
  }
  return (
    <input
      aria-label={label}
      className={cn('h-8 w-24 rounded-md border bg-background px-2 text-sm tabular-nums', behind && 'border-amber-500 text-amber-700 dark:text-amber-300')}
      maxLength={40}
      placeholder="–"
      disabled={disabled}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          commit()
        }
      }}
    />
  )
}

function ItemRow({ companyId, entry, latest, canEdit }: { companyId: string; entry: ItemFirmware; latest: string; canEdit: boolean }) {
  const queryClient = useQueryClient()
  const today = todayIso()
  const refresh = () => queryClient.invalidateQueries({ queryKey: firmwareKeys.entries(companyId) })
  const save = useMutation({ mutationFn: ({ unit, version }: { unit: number; version: string }) => saveFirmwareVersion(companyId, entry.item.id, unit, version, today), onSettled: refresh })
  const all = useMutation({ mutationFn: () => setWholeItem(companyId, entry.item.id, latest, today), onSettled: refresh })
  const { item } = entry
  const upToDate = latest.trim() !== '' && entry.units.every((unit) => !unit.unknown && !unit.behind)
  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Link to={`/equipment/${item.id}`} className="font-medium hover:underline">{item.name}</Link>
        <span className="text-sm text-muted-foreground">{tf('{0} ks', item.quantity)}</span>
        {!entry.perUnit && (
          <VersionInput label={tf('Verzia firmvéru: {0}', item.name)} value={entry.units[0].version} behind={entry.units[0].behind} disabled={!canEdit || save.isPending} onSave={(version) => save.mutate({ unit: 0, version })} />
        )}
        {!entry.perUnit && entry.units[0].updatedOn && <span className="text-xs text-muted-foreground">{tf('zapísané {0}', formatDate(entry.units[0].updatedOn))}</span>}
        {canEdit && latest.trim() && !upToDate && (
          <Button size="sm" variant="outline" className="ml-auto" disabled={all.isPending} onClick={() => all.mutate()}>
            {entry.perUnit ? tf('Všetky kusy na {0}', latest) : tf('Aktualizované na {0}', latest)}
          </Button>
        )}
      </div>
      {entry.perUnit && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
          {entry.units.map((unit) => (
            <label key={unit.unit} className="flex items-center gap-1.5 text-sm">
              <span className="text-muted-foreground">#{unit.unit}</span>
              <VersionInput label={tf('Verzia firmvéru: {0} #{1}', item.name, unit.unit)} value={unit.version} behind={unit.behind} disabled={!canEdit || save.isPending} onSave={(version) => save.mutate({ unit: unit.unit, version })} />
            </label>
          ))}
        </div>
      )}
      {(save.isError || all.isError) && <p role="alert" className="mt-1 text-sm text-destructive">{tx('Verziu sa nepodarilo uložiť.')}</p>}
    </li>
  )
}

function ModelCard({ companyId, overview, canEdit }: { companyId: string; overview: ModelOverview; canEdit: boolean }) {
  const queryClient = useQueryClient()
  const { model } = overview
  const [editing, setEditing] = useState(false)
  const refresh = () => queryClient.invalidateQueries({ queryKey: firmwareKeys.models(companyId) })
  const confirm = useMutation({ mutationFn: (version: string) => confirmLatest(model.id, version), onSettled: refresh })
  const checkNow = useMutation({ mutationFn: () => requestFirmwareCheck(model.id), onSettled: refresh })
  const remove = useMutation({ mutationFn: () => deleteFirmwareModel(model.id), onSettled: refresh })
  const title = [model.manufacturer, model.model].filter(Boolean).join(' ')
  const attention = model.checkStatus === 'newer' || model.checkStatus === 'unreadable' || model.checkStatus === 'blocked' || model.checkStatus === 'changed'

  return (
    <section className="overflow-hidden rounded-xl border bg-surface" aria-label={tf('Firmvér {0}', title)}>
      <header className="flex flex-wrap items-start gap-3 border-b px-4 py-3">
        <Cpu className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold break-words">{title}</h2>
          <p className="text-sm">
            {model.latestVersion ? (
              <>
                {tx('Najnovšia verzia:')} <strong className="tabular-nums">{model.latestVersion}</strong>
              </>
            ) : (
              <span className="text-muted-foreground">{tx('Najnovšia verzia nie je zadaná.')}</span>
            )}
            {model.url && (
              <a href={model.url} target="_blank" rel="noopener noreferrer" className="ml-3 inline-flex items-center gap-1 text-accent hover:underline">
                {tx('Stránka výrobcu')}
                <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </p>
          <p className={cn('text-sm', attention ? 'text-amber-700 dark:text-amber-300' : 'text-muted-foreground')}>{statusText(model)}</p>
          {model.note && <p className="text-sm text-muted-foreground break-words">{model.note}</p>}
        </div>
        {canEdit && (
          <div className="flex gap-1">
            {model.url && (
              <Button variant="ghost" size="sm" aria-label={tf('Skontrolovať teraz: {0}', title)} title={tx('Skontrolovať stránku teraz')} disabled={checkNow.isPending || model.pending} onClick={() => checkNow.mutate()}>
                <RefreshCw className="size-4" aria-hidden />
              </Button>
            )}
            <Button variant="ghost" size="sm" aria-label={tf('Upraviť {0}', title)} onClick={() => setEditing(true)}>
              <Pencil className="size-4" aria-hidden />
            </Button>
            <Button variant="ghost" size="sm" aria-label={tf('Prestať sledovať {0}', title)} disabled={remove.isPending} onClick={() => window.confirm(tf('Prestať sledovať firmvér {0}? Zapísané verzie pri technike ostanú.', title)) && remove.mutate()}>
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </div>
        )}
      </header>
      {checkNow.isError && <p role="alert" className="px-4 pt-2 text-sm text-destructive">{errorText(checkNow.error) || tx('Kontrolu sa nepodarilo spustiť.')}</p>}
      {checkNow.isSuccess && model.pending && <p role="status" className="px-4 pt-2 text-sm text-muted-foreground">{tx('Kontrola beží, výsledok tu bude do 10 minút.')}</p>}
      {editing && (
        <div className="border-b p-4">
          <ModelForm companyId={companyId} current={model} onDone={() => setEditing(false)} />
        </div>
      )}
      {model.detectedVersion && (
        <div role="status" className="flex flex-wrap items-center gap-3 border-b bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          <span className="flex-1">{tf('Na stránke výrobcu je verzia {0}. Overte ju tam (robot sa môže pomýliť) a potvrďte.', model.detectedVersion)}</span>
          {canEdit && (
            <Button size="sm" disabled={confirm.isPending} onClick={() => confirm.mutate(model.detectedVersion!)}>
              {tf('Potvrdiť {0} ako najnovšiu', model.detectedVersion)}
            </Button>
          )}
        </div>
      )}
      <p className="px-4 pt-3 text-sm">
        {overview.total === 0 ? (
          <span className="text-muted-foreground">{tx('V technike nie je žiadny kus tohto modelu (výrobca a model sa musia zhodovať).')}</span>
        ) : (
          <>
            <span className={overview.behind ? 'font-semibold text-amber-700 dark:text-amber-300' : ''}>{tf('{0} z {1} kusov je pozadu', overview.behind, overview.total)}</span>
            {overview.unknown > 0 && <span className="text-muted-foreground"> · {tf('{0} bez zadanej verzie', overview.unknown)}</span>}
          </>
        )}
      </p>
      {overview.items.length > 0 && (
        <ul className="divide-y">
          {overview.items.map((entry) => (
            <ItemRow key={entry.item.id} companyId={companyId} entry={entry} latest={model.latestVersion} canEdit={canEdit} />
          ))}
        </ul>
      )}
    </section>
  )
}

/** Firmvér techniky: sledované modely, najnovšia verzia, verzie po kusoch a koľko kusov treba aktualizovať. */
export function FirmwarePage() {
  const company = useCompany().active!
  const companyId = company.companyId
  const canEdit = can(company, 'equipment.edit')
  const models = useFirmwareModels(companyId)
  const entries = useFirmwareEntries(companyId)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const [adding, setAdding] = useState<Partial<ModelFields> | null>(null)
  const [suggestion, setSuggestion] = useState('')

  if (models.isPending || entries.isPending || equipment.isPending) return <LoadingBlock />
  if (models.isError || entries.isError) return <ErrorBlock message={tx('Firmvér sa nepodarilo načítať. Ak ste práve aktualizovali RigTrack, treba aktualizovať aj databázu.')} />
  if (equipment.isError) return <ErrorBlock message={tx('Techniku sa nepodarilo načítať.')} />

  const overviews = models.data.map((model) => modelOverview(model, equipment.data, entries.data))
  const suggestions = modelSuggestions(equipment.data, models.data)
  const behind = overviews.filter((overview) => overview.behind > 0)
  const detected = models.data.filter((model) => model.detectedVersion)

  return (
    <>
      <Link to="/equipment" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        {tx('Technika')}
      </Link>
      <PageHeader
        title={tx('Firmvér techniky')}
        description={tx('Verzie firmvéru po kusoch, najnovšia verzia modelu a koľko kusov treba aktualizovať.')}
        action={
          canEdit &&
          adding === null && (
            <Button onClick={() => setAdding({})}>
              <Plus className="size-4" aria-hidden />
              {tx('Sledovať model')}
            </Button>
          )
        }
      />
      <p className="mb-4 text-sm text-muted-foreground">
        {tx(
          'Pri modeli so stránkou výrobcu ju RigTrack raz za týždeň pozrie a ak na nej nájde vyššie číslo verzie, pošle upozornenie. Novú verziu nikdy nezapíše sám – potvrdí ju človek. Stránky, ktoré sa načítavajú cez JavaScript alebo automatické čítanie blokujú, robot neobchádza – pri nich raz za mesiac pripomenie ručnú kontrolu.',
        )}
      </p>

      {(behind.length > 0 || detected.length > 0) && (
        <div role="status" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          {detected.length > 0 && <p>{tf('Nová verzia na potvrdenie: {0}', detected.map((model) => `${[model.manufacturer, model.model].filter(Boolean).join(' ')} ${model.detectedVersion}`).join(', '))}</p>}
          {behind.length > 0 && <p>{tf('Treba aktualizovať: {0}', behind.map((overview) => tf('{0} ({1} ks)', [overview.model.manufacturer, overview.model.model].filter(Boolean).join(' '), overview.behind)).join(', '))}</p>}
        </div>
      )}

      {adding !== null && (
        <div className="mb-4 flex flex-col gap-3">
          {suggestions.length > 0 && (
            <SelectField
              label={tx('Vybrať z techniky')}
              value={suggestion}
              onChange={(e) => {
                setSuggestion(e.target.value)
                const pick = suggestions[Number(e.target.value)]
                setAdding(pick ? { manufacturer: pick.manufacturer, model: pick.model } : {})
              }}
            >
              <option value="">{tx('— zadať ručne —')}</option>
              {suggestions.map((entry, index) => (
                <option key={`${entry.manufacturer}|${entry.model}`} value={index}>
                  {tf('{0} {1} ({2} ks)', entry.manufacturer, entry.model, entry.count)}
                </option>
              ))}
            </SelectField>
          )}
          <ModelForm
            key={suggestion}
            companyId={companyId}
            current={null}
            initial={adding}
            onDone={() => {
              setAdding(null)
              setSuggestion('')
            }}
          />
        </div>
      )}

      {overviews.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-surface px-6 py-12 text-center">
          <p className="font-medium">{tx('Zatiaľ nesledujete žiadny model')}</p>
          {canEdit && <p className="mt-1 text-sm text-muted-foreground">{tx('Pridajte modely s firmvérom – bezdrôtové mikrofóny, pulty, DJ prehrávače, zosilňovače, svetlá.')}</p>}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {overviews.map((overview) => (
            <ModelCard key={overview.model.id} companyId={companyId} overview={overview} canEdit={canEdit} />
          ))}
        </div>
      )}
    </>
  )
}
