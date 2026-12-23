import { isGone } from '@/features/equipment/model'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookmarkPlus, Copy, Plus, Printer, Table2, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { CollapsibleSection } from '@/components/layout/CollapsibleSection'
import { Button, LinkButton } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { useCapsules } from '@/features/capsules/api'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import type { Equipment } from '@/features/equipment/model'
import type { CompanyEvent } from '@/features/events/model'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { copyPatch, deletePatchLine, patchKeys, savePatchLine, savePatchSheet, usePatch } from './api'
import { applySoundTemplate, dmxKeys, savePatchTemplate, usePatchTemplates } from './dmxApi'
import { IoTools } from './IoToolbar'
import { OutputsSection } from './OutputsSection'
import { useOutputs } from './outputs'
import type { SheetChanges, SheetRow } from './sheet'
import { emptyPatchRow, nextPatchRow, pastedPatchRow, patchColumns } from './sheetColumns'
import { SheetEditor } from './SheetEditor'
import { missingStands, overusedPieces, pieceFree, standFree, stockOf, stockProblem, type Stock } from './stock'
import {
  CHANNEL_COLOR_CSS,
  CHANNEL_COLOR_LABELS,
  CHANNEL_COLORS,
  CONNECTOR_LABELS,
  CONNECTORS,
  describeSource,
  duplicateChannels,
  EMPTY_LINE,
  nextLine,
  PATCH_SOURCE_LABELS,
  PATCH_SOURCES,
  STAND_LABELS,
  STANDS,
  type PatchFields,
  type PatchLine,
  type PatchSource,
} from './model'
import { tf, tx } from '@/lib/i18n'

/** Kanály zadané dvakrát a mikrofóny či stojany, ktorých nie je dosť – v tabuľke sa zvýraznia hneď pri písaní. */
function markRows(rows: SheetRow<PatchFields>[], stock: Stock, elsewhere: (string | null)[]) {
  const data = rows.map((row) => row.data)
  const channels = duplicateChannels(rows.filter((row) => !emptyPatchRow(row.data)).map((row) => ({ ...row.data, id: row.key })))
  const mics = overusedPieces([...data.map((line) => line.equipmentId), ...elsewhere], stock)
  const stands = new Set<string>(missingStands(data, stock).sizes.map((item) => item.size))
  const keys = (test: (line: PatchFields) => boolean) => new Set(rows.filter((row) => test(row.data)).map((row) => row.key))
  return {
    channel: keys((line) => channels.has(line.channel)),
    mic: keys((line) => mics.has(line.equipmentId ?? '')),
    stand: keys((line) => stands.has(line.stand)),
  }
}

const DESK_SIZES = [16, 24, 32, 48, 64]

/** Veľkosti tabuľky: pulty z techniky firmy (podľa počtu kanálov) a bežné veľkosti. */
function deskSizes(items: Equipment[]) {
  const desks = items
    .filter((item) => (item.attributes.mixerChannels ?? 0) > 0 && !isGone(item.status))
    .map((item) => ({ value: item.id, label: `${item.name} – ${tf('{0} kanálov', item.attributes.mixerChannels ?? 0)}`, count: Math.min(512, item.attributes.mixerChannels ?? 0) }))
    .sort((a, b) => a.label.localeCompare(b.label, 'sk'))
  return [...desks, ...DESK_SIZES.map((count) => ({ value: `n${count}`, label: tf('{0} kanálov', count), count }))]
}

/** Ktorá technika sa ponúkne pri zdroji: mikrofóny, bezdrôtové systémy, DI boxy (keď typ nie je zadaný, všetok zvuk). */
function equipmentFor(source: PatchSource, items: Equipment[]) {
  if (source === 'di') {
    const di = items.filter((item) => !isGone(item.status) && (item.attributes.cableType === 'di' || item.attributes.audioType === 'di'))
    if (di.length > 0) return di
  }
  const audio = items.filter((item) => item.kind === 'audio' && !isGone(item.status))
  const types = source === 'wireless' ? ['wireless', 'iem'] : source === 'di' ? ['di'] : ['microphone']
  const typed = audio.filter(
    (item) =>
      (item.attributes.audioType && types.includes(item.attributes.audioType)) ||
      // Bezdrôtový mikrofón zadaný ako „Mikrofón – bezdrôtový“.
      (source === 'wireless' && item.attributes.audioType === 'microphone' && item.attributes.micKind === 'wireless'),
  )
  return typed.length > 0 ? typed : audio
}

function LineForm({ initial, equipment, capsules, stock, others, elsewhere, onSave, onCancel, onDelete, saving }: {
  initial: PatchFields
  equipment: Equipment[]
  /** Zásoby firmy a to, čo už berú ostatné riadky (mikrofóny aj vo výstupoch). */
  stock: Stock
  others: PatchFields[]
  elsewhere: (string | null)[]
  capsules: { id: string; name: string; manufacturer: string }[]
  onSave: (fields: PatchFields) => void
  onCancel: () => void
  onDelete?: () => void
  saving: boolean
}) {
  const [fields, setFields] = useState<PatchFields>(initial)
  const set = (patch: Partial<PatchFields>) => setFields((value) => ({ ...value, ...patch }))
  const options = equipmentFor(fields.source, equipment)
  const taken = [...others.map((line) => line.equipmentId), ...elsewhere]
  // Kapsule, ktoré pasujú na vybraný bezdrôtový mikrofón, sú v zozname prvé.
  const fitting = equipment.find((item) => item.id === fields.equipmentId)?.attributes.capsuleIds ?? []
  function submit(event: FormEvent) {
    event.preventDefault()
    if (fields.channel >= 1) onSave(fields)
  }
  const num = (value: string) => (value === '' ? null : Math.max(1, Math.min(512, Math.round(Number(value)))))
  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-2 rounded-xl border bg-surface p-3 sm:grid-cols-6">
      <Field label={tx('Kanál')} type="number" inputMode="numeric" min={1} max={512} value={fields.channel} onChange={(e) => set({ channel: num(e.target.value) ?? 1 })} />
      <Field label={tx('Čo ide na kanál')} className="sm:col-span-2" placeholder={tx('napr. Kick In, Spev 1')} maxLength={80} autoFocus value={fields.name} onChange={(e) => set({ name: e.target.value })} />
      <Field label={tx('Stagebox')} placeholder={tx('SB1')} maxLength={40} value={fields.stagebox} onChange={(e) => set({ stagebox: e.target.value })} />
      <Field label={tx('Vstup')} type="number" inputMode="numeric" min={1} value={fields.stageboxInput ?? ''} onChange={(e) => set({ stageboxInput: num(e.target.value) })} />
      <SelectField label={tx('Zdroj')} value={fields.source} onChange={(e) => set({ source: e.target.value as PatchSource, equipmentId: null, capsuleId: null })}>
        {PATCH_SOURCES.map((source) => (
          <option key={source} value={source}>
            {tx(PATCH_SOURCE_LABELS[source])}
          </option>
        ))}
      </SelectField>
      {fields.source === 'port' ? (
        <SelectField label={tx('Konektor')} value={fields.connector} onChange={(e) => set({ connector: e.target.value as PatchFields['connector'] })}>
          <option value="">{tx('— vyberte —')}</option>
          {CONNECTORS.map((connector) => (
            <option key={connector} value={connector}>
              {tx(CONNECTOR_LABELS[connector])}
            </option>
          ))}
        </SelectField>
      ) : (
        fields.source !== 'other' && (
          <SelectField
            label={fields.source === 'wireless' ? tx('Bezdrôtový systém') : fields.source === 'di' ? tx('DI box') : tx('Mikrofón')}
            className="sm:col-span-2"
            value={fields.equipmentId ?? ''}
            onChange={(e) => {
              const item = equipment.find((candidate) => candidate.id === e.target.value)
              // Kondenzátorový mikrofón potrebuje phantom.
              set({ equipmentId: e.target.value || null, ...(item?.attributes.micType === 'condenser' ? { phantom: true } : {}) })
            }}
          >
            <option value="">{tx('— z techniky (nepovinné) —')}</option>
            {options.map((item) => {
              const used = item.id !== fields.equipmentId && !pieceFree(item.id, taken, stock)
              return (
                <option key={item.id} value={item.id} disabled={used}>
                  {used ? `${item.name} – ${tx('všetky použité')}` : item.name}
                </option>
              )
            })}
          </SelectField>
        )
      )}
      {/* Mikrofón, ktorý vo firme nie je (požičaný, kapelový), sa napíše textom. */}
      {fields.source !== 'port' && !fields.equipmentId && (fields.source !== 'other' || fields.micText !== '') && (
        <Field label={tx('Mikrofón / DI textom')} className="sm:col-span-2" placeholder={tx('ak ho nemáte v technike')} maxLength={80} value={fields.micText} onChange={(e) => set({ micText: e.target.value })} />
      )}
      {fields.source === 'wireless' && (
        <SelectField label={tx('Kapsula')} value={fields.capsuleId ?? ''} onChange={(e) => set({ capsuleId: e.target.value || null })}>
          <option value="">{tx('— bez kapsuly —')}</option>
          {[...capsules]
            .sort((a, b) => Number(fitting.includes(b.id)) - Number(fitting.includes(a.id)))
            .map((capsule) => (
              <option key={capsule.id} value={capsule.id}>
                {[capsule.manufacturer, capsule.name].filter(Boolean).join(' ')}
                {fitting.includes(capsule.id) ? ' ✓' : ''}
              </option>
            ))}
        </SelectField>
      )}
      <SelectField label={tx('Stojan')} value={fields.stand} onChange={(e) => set({ stand: e.target.value as PatchFields['stand'] })}>
        <option value="">—</option>
        {STANDS.map((stand) => {
          const used = stand !== fields.stand && !standFree(stand, others, stock)
          return (
            <option key={stand} value={stand} disabled={used}>
              {used ? `${tx(STAND_LABELS[stand])} – ${tx('žiadny voľný')}` : tx(STAND_LABELS[stand])}
            </option>
          )
        })}
      </SelectField>
      <label className="flex items-end gap-2 pb-3 text-sm">
        <input type="checkbox" className="size-4" checked={fields.phantom} onChange={(e) => set({ phantom: e.target.checked })} />{tx('Phantom 48 V')}</label>
      <Field label={tx('Insert')} maxLength={60} placeholder={tx('napr. Gate, Comp')} value={fields.insertNote} onChange={(e) => set({ insertNote: e.target.value })} />
      <SelectField label={tx('Farba na pulte')} value={fields.color} onChange={(e) => set({ color: e.target.value as PatchFields['color'] })}>
        <option value="">—</option>
        {CHANNEL_COLORS.map((color) => (
          <option key={color} value={color}>
            {tx(CHANNEL_COLOR_LABELS[color])}
          </option>
        ))}
      </SelectField>
      <Field label={tx('Poznámka')} className="col-span-2 sm:col-span-3" maxLength={200} value={fields.note} onChange={(e) => set({ note: e.target.value })} />
      <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-6">
        <Button type="submit" size="sm" disabled={saving}>{tx('Uložiť')}</Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>{tx('Zrušiť')}</Button>
        {onDelete && (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={onDelete}>
            <Trash2 className="size-4" aria-hidden />{tx('Odstrániť')}</Button>
        )}
      </div>
    </form>
  )
}

/** Patch list zvuku pri evente: kanály, stageboxy, mikrofóny / kapsule / porty, tlač do PDF. */
export function PatchSection({ companyId, event, events, canEdit }: { companyId: string; event: CompanyEvent; events: CompanyEvent[]; canEdit: boolean }) {
  const queryClient = useQueryClient()
  const key = patchKeys.ofEvent(companyId, event.id)
  const patch = usePatch(companyId, event.id)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const capsules = useCapsules(companyId)
  const outputs = useOutputs(companyId, event.id)
  const [editing, setEditing] = useState<string | null>(null)
  const [copyFrom, setCopyFrom] = useState('')
  const [sheet, setSheet] = useState(false)
  const refresh = () => queryClient.invalidateQueries({ queryKey: key })
  const saveSheet = useMutation({
    mutationFn: (changes: SheetChanges<PatchFields>) => savePatchSheet(companyId, event.id, changes),
    onSuccess: async () => {
      await refresh()
      setSheet(false)
    },
    onError: refresh,
  })
  const save = useMutation({
    mutationFn: ({ id, fields }: { id: string | null; fields: PatchFields }) => savePatchLine(companyId, event.id, id, fields),
    onSuccess: () => setEditing(null),
    onSettled: refresh,
  })
  const remove = useMutation({ mutationFn: deletePatchLine, onSuccess: () => setEditing(null), onSettled: refresh })
  const copy = useMutation({ mutationFn: () => copyPatch(companyId, copyFrom, event.id), onSuccess: () => setCopyFrom(''), onSettled: refresh })
  // Šablóny (0104): „Kapela – základ“ a pod. – načítať jedným klikom, alebo uložiť tento patch list ako šablónu.
  const templates = usePatchTemplates(companyId)
  const [templateId, setTemplateId] = useState('')
  const fromTemplate = useMutation({
    mutationFn: (lines: PatchFields[]) => applySoundTemplate(companyId, event.id, lines),
    onSuccess: () => setTemplateId(''),
    onSettled: refresh,
  })
  const saveTemplate = useMutation({
    mutationFn: (name: string) => savePatchTemplate(companyId, null, { kind: 'sound', name, lines: (patch.data ?? []).map(({ id: _omit, ...fields }) => (void _omit, fields)) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: dmxKeys.templates(companyId) }),
  })
  // Bez migrácie 0066 sa sekcia neukáže.
  if (patch.isError || !patch.data) return null

  const lines = patch.data
  const items = equipment.data ?? []
  const equipmentName = (id: string) => items.find((item) => item.id === id)?.name
  const capsuleName = (id: string) => {
    const capsule = capsules.data?.find((item) => item.id === id)
    return capsule ? [capsule.manufacturer, capsule.name].filter(Boolean).join(' ') : undefined
  }
  const duplicates = duplicateChannels(lines)
  // Pult pridaný k akcii predvyberie veľkosť tabuľky (pri viacerých ten najväčší).
  const eventDesk = event.equipment
    .flatMap((line) => items.filter((item) => item.id === line.equipmentId && (item.attributes.mixerChannels ?? 0) > 0))
    .sort((a, b) => (b.attributes.mixerChannels ?? 0) - (a.attributes.mixerChannels ?? 0))[0]
  const otherEvents = events.filter((item) => item.id !== event.id).sort((a, b) => b.startsOn.localeCompare(a.startsOn)).slice(0, 50)
  const stock = stockOf(items)
  const outputGear = (outputs.data ?? []).map((output) => output.equipmentId)
  // Nový kanál preberie stojan z predošlého, len ak je ešte voľný.
  const fresh = () => {
    const next = nextLine(lines)
    return standFree(next.stand, lines, stock) ? next : { ...next, stand: '' as const }
  }
  const form = (line: PatchLine | null) => (
    <LineForm
      initial={line ?? fresh()}
      equipment={items}
      capsules={capsules.data ?? []}
      stock={stock}
      others={lines.filter((other) => other.id !== line?.id)}
      elsewhere={outputGear}
      saving={save.isPending}
      onSave={(fields) => save.mutate({ id: line?.id ?? null, fields })}
      onCancel={() => setEditing(null)}
      onDelete={line ? () => remove.mutate(line.id) : undefined}
    />
  )

  return (
    <CollapsibleSection
      id="event.patch"
      title={tx('Input list – patch zvuku') + ` (${lines.length})`}
      actions={
        lines.length > 0 && (
          <LinkButton to={`/events/${event.id}/patch`} variant="outline" size="sm">
            <Printer className="size-4" aria-hidden />{tx('Tlačiť')}</LinkButton>
        )
      }
    >
      {sheet ? (
        <SheetEditor
          label={tx('Input list – patch zvuku')}
          columns={patchColumns(items, stock)}
          initial={[...lines].sort((a, b) => a.channel - b.channel).map(({ id, ...data }) => ({ key: id, id, data }))}
          next={nextPatchRow}
          pasted={pastedPatchRow}
          isBlank={emptyPatchRow}
          invalid={(rows) => markRows(rows, stock, outputGear)}
          check={(rows) =>
            rows.some((row) => !row.data.channel && (row.id !== null || !emptyPatchRow(row.data)))
              ? tx('Niektorému riadku chýba číslo kanála.')
              : stockProblem(lines, rows.map((row) => row.data), outputGear, stock, (id) => equipmentName(id) ?? '')
          }
          sizes={{ label: tx('Pult'), options: deskSizes(items), initial: eventDesk?.id ?? '', numberOf: (row) => row.channel, create: (channel) => ({ ...EMPTY_LINE, channel }) }}
          saving={saveSheet.isPending}
          failed={saveSheet.isError}
          onSave={saveSheet.mutate}
          onClose={() => {
            saveSheet.reset()
            setSheet(false)
          }}
        />
      ) : (
        <>
        <IoTools
          companyId={companyId}
          event={event}
          lines={lines}
          outputs={outputs.data ?? []}
          equipment={items}
          canEdit={canEdit}
          onChanged={() => void refresh()}
        />
        {duplicates.size > 0 && <p className="mb-2 text-sm text-destructive">{tx('Kanál')}{' '}{[...duplicates].join(', ')}{' '}{tx('je v patch liste viackrát.')}</p>}
        {lines.length > 0 && (
          <ul className="mb-3 divide-y overflow-hidden rounded-xl border bg-surface text-sm">
            {lines.map((line) =>
              editing === line.id ? (
                <li key={line.id} className="p-2">
                  {form(line)}
                </li>
              ) : (
                <li key={line.id}>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setEditing(line.id)}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left enabled:hover:bg-muted"
                  >
                    <span className={cn('w-8 shrink-0 text-right font-mono font-semibold', duplicates.has(line.channel) && 'text-destructive')}>{line.channel}</span>
                    <span className="size-3 shrink-0 rounded-full border" style={line.color ? { background: CHANNEL_COLOR_CSS[line.color] } : undefined} title={line.color ? tx(CHANNEL_COLOR_LABELS[line.color]) : undefined} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{line.name || '—'}</span>
                      <span className="block truncate text-muted-foreground">
                        {[describeSource(line, equipmentName, capsuleName), line.stand && tx(STAND_LABELS[line.stand]), line.phantom && '48 V', line.insertNote && `insert ${line.insertNote}`, line.note].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-muted-foreground">{[line.stagebox, line.stageboxInput].filter((value) => value !== null && value !== '').join('/')}</span>
                  </button>
                </li>
              ),
            )}
          </ul>
        )}
        {canEdit && editing === 'new' && <div className="mb-3">{form(null)}</div>}
        {canEdit && editing !== 'new' && (
          <div className="flex flex-wrap items-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing('new')}>
              <Plus className="size-4" aria-hidden />{tx('Pridať kanál')}</Button>
            <Button variant="outline" size="sm" onClick={() => { setEditing(null); setSheet(true) }}>
              <Table2 className="size-4" aria-hidden />{tx('Upraviť ako tabuľku')}</Button>
            {(templates.data ?? []).some((template) => template.kind === 'sound') && (
              <>
                <SelectField label={tx('Šablóna')} hideLabel className="w-52" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                  <option value="">{tx('Zo šablóny…')}</option>
                  {(templates.data ?? [])
                    .filter((template) => template.kind === 'sound')
                    .map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.name} ({template.lines.length})
                      </option>
                    ))}
                </SelectField>
                {templateId && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={fromTemplate.isPending}
                    onClick={() => {
                      const template = templates.data?.find((item) => item.id === templateId)
                      if (template && (lines.length === 0 || window.confirm(tx('Nahradiť doterajší patch list šablónou?')))) fromTemplate.mutate(template.lines as PatchFields[])
                    }}
                  >{tx('Načítať')}</Button>
                )}
              </>
            )}
            {lines.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                disabled={saveTemplate.isPending}
                onClick={() => {
                  const name = window.prompt(tx('Názov šablóny patch listu (napr. Kapela – základ):'), event.name)
                  if (name?.trim()) saveTemplate.mutate(name.trim())
                }}
              >
                <BookmarkPlus className="size-4" aria-hidden />{tx('Uložiť ako šablónu')}</Button>
            )}
            {otherEvents.length > 0 && (
              <>
                <SelectField label={tx('Načítať z eventu')} hideLabel className="w-56" value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
                  <option value="">{tx('Načítať patch z eventu…')}</option>
                  {otherEvents.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({formatDate(item.startsOn)})
                    </option>
                  ))}
                </SelectField>
                {copyFrom && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={copy.isPending}
                    onClick={() => (lines.length === 0 || window.confirm(tx('Nahradiť doterajší patch list patch listom z vybraného eventu?'))) && copy.mutate()}
                  >
                    <Copy className="size-4" aria-hidden />{tx('Načítať')}</Button>
                )}
              </>
            )}
          </div>
        )}
        {saveTemplate.isSuccess && <p className="mt-2 text-sm text-muted-foreground">{tx('Šablóna je uložená (Patch listy).')}</p>}
        {(save.isError || remove.isError || copy.isError || fromTemplate.isError || saveTemplate.isError) && <p className="mt-2 text-sm text-destructive">{tx('Zmena sa nepodarila.')}</p>}
        </>
      )}
      {outputs.data && (
        <div className="mt-4">
          <OutputsSection companyId={companyId} eventId={event.id} outputs={outputs.data} equipment={items} canEdit={canEdit} />
        </div>
      )}
    </CollapsibleSection>
  )
}
