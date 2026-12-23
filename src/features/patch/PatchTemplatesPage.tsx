import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Cable, ChevronRight, Lightbulb, Plus, Printer, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { useCompany } from '@/features/companies/company-context'
import { can } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { dmxConflicts, dmxFromAllEquipment, EMPTY_DMX, lastAddress, nextDmxAddress, type DmxFields } from './dmx'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { deletePatchTemplate, dmxKeys, savePatchTemplate, usePatchTemplates, type PatchTemplate } from './dmxApi'
import { EMPTY_LINE, PATCH_SOURCE_LABELS, PATCH_SOURCES, type PatchFields, type PatchSource } from './model'
import { tx, tf } from '@/lib/i18n'

type Draft = { id: string | null; kind: 'sound' | 'dmx'; name: string; note: string; sound: PatchFields[]; dmx: DmxFields[] }

/** „1 kanál“, „3 kanály“, „7 kanálov“. */
const plural = (count: number, one: string, few: string, many: string) => `${count} ${count === 1 ? one : count >= 2 && count <= 4 ? few : many}`

const cell = 'h-9 w-full min-w-0 rounded-md border bg-background px-2 text-sm'

function SoundRows({ rows, onChange }: { rows: PatchFields[]; onChange: (rows: PatchFields[]) => void }) {
  const set = (index: number, patch: Partial<PatchFields>) => onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] text-sm">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th className="w-16 pb-1">{tx('Kanál')}</th>
            <th className="pb-1">{tx('Čo')}</th>
            <th className="w-24 pb-1">{tx('Stagebox')}</th>
            <th className="w-20 pb-1">{tx('Vstup')}</th>
            <th className="w-40 pb-1">{tx('Zdroj')}</th>
            <th className="w-14 pb-1">48V</th>
            <th className="w-10" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              <td className="pr-1 pb-1">
                <input aria-label={tx('Kanál')} type="number" min={1} max={512} className={cell} value={row.channel} onChange={(e) => set(index, { channel: Math.max(1, Number(e.target.value) || 1) })} />
              </td>
              <td className="pr-1 pb-1">
                <input aria-label={tx('Čo ide na kanál')} maxLength={80} className={cell} value={row.name} onChange={(e) => set(index, { name: e.target.value })} />
              </td>
              <td className="pr-1 pb-1">
                <input aria-label={tx('Stagebox')} maxLength={40} className={cell} value={row.stagebox} onChange={(e) => set(index, { stagebox: e.target.value })} />
              </td>
              <td className="pr-1 pb-1">
                <input aria-label={tx('Vstup')} type="number" min={1} className={cell} value={row.stageboxInput ?? ''} onChange={(e) => set(index, { stageboxInput: e.target.value ? Number(e.target.value) : null })} />
              </td>
              <td className="pr-1 pb-1">
                <select aria-label={tx('Zdroj')} className={cell} value={row.source} onChange={(e) => set(index, { source: e.target.value as PatchSource })}>
                  {PATCH_SOURCES.map((source) => (
                    <option key={source} value={source}>
                      {tx(PATCH_SOURCE_LABELS[source])}
                    </option>
                  ))}
                </select>
              </td>
              <td className="pb-1 text-center">
                <input aria-label={tx('Phantom 48 V')} type="checkbox" className="size-4" checked={row.phantom} onChange={(e) => set(index, { phantom: e.target.checked })} />
              </td>
              <td className="pb-1">
                <button type="button" aria-label={tx('Odstrániť riadok')} className="rounded p-1 text-muted-foreground hover:bg-muted" onClick={() => onChange(rows.filter((_, i) => i !== index))}>
                  <X className="size-4" aria-hidden />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Button variant="outline" size="sm" className="mt-2" onClick={() => onChange([...rows, { ...EMPTY_LINE, channel: Math.max(0, ...rows.map((row) => row.channel)) + 1, equipmentId: null, capsuleId: null }])}>
        <Plus className="size-4" aria-hidden />{tx('Kanál')}</Button>
    </div>
  )
}

function DmxRows({ rows, onChange }: { rows: DmxFields[]; onChange: (rows: DmxFields[]) => void }) {
  const set = (index: number, patch: Partial<DmxFields>) => onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  const conflicts = dmxConflicts(rows.map((row, index) => ({ ...row, id: String(index) })))
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] text-sm">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th className="w-20 pb-1">{tx('Linka')}</th>
            <th className="w-24 pb-1">{tx('Adresa')}</th>
            <th className="w-20 pb-1">{tx('Kanálov')}</th>
            <th className="pb-1">{tx('Svetlo')}</th>
            <th className="w-28 pb-1">{tx('Mód')}</th>
            <th className="w-10" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              <td className="pr-1 pb-1">
                <input aria-label={tx('Linka')} maxLength={20} className={cell} value={row.universe} onChange={(e) => set(index, { universe: e.target.value })} />
              </td>
              <td className="pr-1 pb-1">
                <input
                  aria-label={tx('Adresa')}
                  type="number"
                  min={1}
                  max={512}
                  className={cn(cell, conflicts.has(String(index)) && 'border-destructive text-destructive')}
                  value={row.address ?? ''}
                  title={row.address ? tf('do {0}', lastAddress(row)) : undefined}
                  onChange={(e) => set(index, { address: e.target.value ? Number(e.target.value) : null })}
                />
              </td>
              <td className="pr-1 pb-1">
                <input aria-label={tx('Kanálov')} type="number" min={1} max={512} className={cell} value={row.channels} onChange={(e) => set(index, { channels: Math.max(1, Number(e.target.value) || 1) })} />
              </td>
              <td className="pr-1 pb-1">
                <input aria-label={tx('Svetlo')} maxLength={80} className={cell} value={row.name} onChange={(e) => set(index, { name: e.target.value })} />
              </td>
              <td className="pr-1 pb-1">
                <input aria-label={tx('Mód')} maxLength={40} className={cell} value={row.mode} onChange={(e) => set(index, { mode: e.target.value })} />
              </td>
              <td className="pb-1">
                <button type="button" aria-label={tx('Odstrániť riadok')} className="rounded p-1 text-muted-foreground hover:bg-muted" onClick={() => onChange(rows.filter((_, i) => i !== index))}>
                  <X className="size-4" aria-hidden />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {conflicts.size > 0 && <p className="mt-1 text-sm text-destructive">{tx('Červené adresy sa prekrývajú alebo presahujú 512.')}</p>}
      <Button
        variant="outline"
        size="sm"
        className="mt-2"
        onClick={() => {
          const last = rows[rows.length - 1]
          const universe = last?.universe ?? '1'
          onChange([...rows, { ...EMPTY_DMX, universe, channels: last?.channels ?? 1, mode: last?.mode ?? '', address: nextDmxAddress(rows, universe) }])
        }}
      >
        <Plus className="size-4" aria-hidden />{tx('Svetlo')}</Button>
    </div>
  )
}

/** Patch listy: šablóny zvuku (kanály) a DMX (svetlá s adresami), ktoré sa pri evente načítajú jedným klikom. */
export function PatchTemplatesPage() {
  const company = useCompany().active!
  const companyId = company.companyId
  const canEdit = can(company, 'events.edit')
  const queryClient = useQueryClient()
  const templates = usePatchTemplates(companyId)
  // Adresy zapísané pri kusoch svetiel v technike (DMX všetkým / úprava techniky).
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId), enabled: can(company, 'equipment.view') })
  const gearLines = dmxFromAllEquipment(equipment.data ?? [])
  const gearConflicts = dmxConflicts(gearLines.map((line, index) => ({ ...line, id: String(index) })))
  const [draft, setDraft] = useState<Draft | null>(null)
  const refresh = () => queryClient.invalidateQueries({ queryKey: dmxKeys.templates(companyId) })
  const save = useMutation({
    mutationFn: (value: Draft) => savePatchTemplate(companyId, value.id, { kind: value.kind, name: value.name, note: value.note, lines: value.kind === 'sound' ? value.sound : value.dmx }),
    onSuccess: () => setDraft(null),
    onSettled: refresh,
  })
  const remove = useMutation({ mutationFn: (id: string) => deletePatchTemplate(companyId, id), onSuccess: () => setDraft(null), onSettled: refresh })

  const open = (template: PatchTemplate) =>
    setDraft({
      id: template.id,
      kind: template.kind,
      name: template.name,
      note: template.note,
      sound: template.kind === 'sound' ? template.lines : [],
      dmx: template.kind === 'dmx' ? template.lines : [],
    })
  const create = (kind: 'sound' | 'dmx') =>
    setDraft({
      id: null,
      kind,
      name: '',
      note: '',
      sound: kind === 'sound' ? [{ ...EMPTY_LINE, channel: 1, equipmentId: null, capsuleId: null }] : [],
      dmx: kind === 'dmx' ? [{ ...EMPTY_DMX, address: 1 }] : [],
    })

  if (templates.isPending) return <LoadingBlock />
  if (templates.isError) return <ErrorBlock message={tx('Patch listy zatiaľ nie sú dostupné – treba spustiť migráciu 0104.')} />

  const list = (kind: 'sound' | 'dmx') => templates.data.filter((template) => template.kind === kind)

  return (
    <>
      <PageHeader
        title={tx('Patch listy')}
        description={tx('Šablóny patch listov zvuku a DMX – pri evente ich načítate jedným klikom')}
        action={
          canEdit &&
          !draft && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => create('sound')}>
                <Cable className="size-4" aria-hidden />{tx('Nový zvukový')}</Button>
              <Button variant="outline" onClick={() => create('dmx')}>
                <Lightbulb className="size-4" aria-hidden />{tx('Nový DMX')}</Button>
            </div>
          )
        }
      />

      {draft && (
        <section className="mb-6 flex flex-col gap-3 rounded-xl border border-accent/40 bg-surface p-4">
          <h2 className="font-medium">{draft.kind === 'sound' ? tx('Šablóna zvukového patch listu') : tx('Šablóna DMX patch listu')}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={tx('Názov *')} placeholder={draft.kind === 'sound' ? tx('napr. Kapela – základ') : tx('napr. Stage – 8 beamov')} maxLength={80} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <Field label={tx('Poznámka')} maxLength={300} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
          </div>
          {draft.kind === 'sound' ? <SoundRows rows={draft.sound} onChange={(sound) => setDraft({ ...draft, sound })} /> : <DmxRows rows={draft.dmx} onChange={(dmx) => setDraft({ ...draft, dmx })} />}
          {(save.isError || remove.isError) && <p className="text-sm text-destructive">{tx('Nepodarilo sa uložiť.')}</p>}
          <div className="flex flex-wrap gap-2">
            <Button disabled={!draft.name.trim() || save.isPending} onClick={() => save.mutate(draft)}>
              {save.isPending ? tx('Ukladám…') : tx('Uložiť šablónu')}
            </Button>
            <Button variant="ghost" onClick={() => setDraft(null)}>{tx('Zrušiť')}</Button>
            {draft.id && (
              <Button variant="ghost" className="ml-auto" disabled={remove.isPending} onClick={() => window.confirm(tf('Zmazať šablónu „{0}“?', draft.name)) && remove.mutate(draft.id!)}>
                <Trash2 className="size-4" aria-hidden />{tx('Zmazať')}</Button>
            )}
          </div>
        </section>
      )}

      {(['sound', 'dmx'] as const).map((kind) => (
        <section key={kind} className="mb-6">
          <h2 className="mb-2 flex items-center gap-2 font-medium">
            {kind === 'sound' ? <Cable className="size-5 text-accent" aria-hidden /> : <Lightbulb className="size-5 text-accent" aria-hidden />}
            {kind === 'sound' ? 'Zvuk' : 'DMX'} ({list(kind).length})
          </h2>
          {list(kind).length === 0 ? (
            <p className="rounded-xl border border-dashed bg-surface px-4 py-6 text-center text-sm text-muted-foreground">{tx('Zatiaľ žiadna šablóna. Vytvorte ju tu, alebo pri evente „Uložiť ako šablónu“.')}</p>
          ) : (
            <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
              {list(kind).map((template) => (
                <li key={template.id} className="flex items-center">
                  <button type="button" disabled={!canEdit} onClick={() => open(template)} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left enabled:hover:bg-muted">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{template.name}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {[template.kind === 'sound' ? plural(template.lines.length, 'kanál', 'kanály', 'kanálov') : plural(template.lines.length, 'svetlo', 'svetlá', 'svetiel'), template.note].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    {canEdit && <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                  </button>
                  <Link to={`/patch/${template.id}/print`} className="mr-3 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={tf('Tlačiť {0}', template.name)} title={tx('Tlačiť / PDF')}>
                    <Printer className="size-4" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <section className="mb-6">
        <h2 className="mb-1 flex items-center gap-2 font-medium">
          <Lightbulb className="size-5 text-accent" aria-hidden />{tx('DMX adresy z techniky (')}{gearLines.length})
        </h2>
        <p className="mb-2 text-sm text-muted-foreground">{tx('Adresy zapísané pri kusoch svetiel (v technike cez „DMX všetkým“). Pri evente ich prevezmete tlačidlom „Zo svetiel eventu“.')}</p>
        {gearLines.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-surface px-4 py-6 text-center text-sm text-muted-foreground">{tx('Zatiaľ žiadne – adresy sa zapisujú v technike pri svetle („DMX všetkým“).')}</p>
        ) : (
          <>
            {gearConflicts.size > 0 && <p className="mb-2 text-sm text-destructive">{tx('Niektoré adresy sa na tej istej linke prekrývajú (označené červenou).')}</p>}
            <ul className="divide-y overflow-hidden rounded-xl border bg-surface text-sm">
              {gearLines.map((line, index) => (
                <li key={`${line.equipmentId}-${line.unit}`} className="flex items-center gap-3 px-3 py-2">
                  <span className={cn('w-24 shrink-0 font-mono font-semibold', gearConflicts.has(String(index)) && 'text-destructive')}>
                    {line.universe}.{String(line.address).padStart(3, '0')}
                    {line.channels > 1 && <span className="font-normal text-muted-foreground">–{String(lastAddress(line)).padStart(3, '0')}</span>}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium">{line.name}</span>
                  <span className="shrink-0 text-muted-foreground">{[line.mode && tf('mód {0}', line.mode), `${line.channels} ch`].filter(Boolean).join(' · ')}</span>
                </li>
              ))}
            </ul>
            {canEdit && !draft && (
              <Button variant="outline" size="sm" className="mt-2" onClick={() => setDraft({ id: null, kind: 'dmx', name: 'Adresy z techniky', note: '', sound: [], dmx: gearLines })}>
                <Plus className="size-4" aria-hidden />{tx('Uložiť ako šablónu')}</Button>
            )}
          </>
        )}
      </section>
      <p className="text-sm text-muted-foreground">{tx('Patch list konkrétneho eventu (zvuk aj DMX) je v detaile eventu; odtiaľ sa aj tlačí.')}</p>
    </>
  )
}
