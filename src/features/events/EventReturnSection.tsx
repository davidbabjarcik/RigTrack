import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Camera, Check, PackageX, Receipt, ScanLine, Wrench } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CollapsibleSection } from '@/components/layout/CollapsibleSection'
import { Button, LinkButton } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { useCases } from '@/features/cases/useCases'
import { damageClient, damageDraft, type MissingItem } from '@/features/invoices/damage'
import { usePartners } from '@/features/partners/api'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { uploadAttachment } from '@/features/attachments/api'
import { incidentKeys, saveIncident, useIncidents, type IncidentKind } from '@/features/incidents/api'
import { usePackChecks } from '@/features/pack/api'
import { checkOf, hiredChecks, hiredRows, packRows, type PackRow } from '@/features/pack/model'
import { closeEventReturn, reopenEventReturn, returnKeys, useEventReturns } from '@/features/pack/returns'
import type { Membership } from '@/features/companies/company-context'
import { formatDate, todayIso } from '@/lib/format'
import { can } from '@/lib/permissions'
import { useHiredGear } from './hired'
import type { CompanyEvent } from './model'
import { tx, tf } from '@/lib/i18n'

const REPORT_LABELS: Record<'loss' | 'damage', string> = { loss: 'Strata', damage: 'Poškodené' }

/**
 * Vrátenie po evente: čo sa naložilo (pack list), ale nevrátilo. Pri každej veci nahlásenie straty alebo poškodenia
 * (zapíše sa do Škôd) a nakoniec uzavretie vrátenia – ostane záznam, kto a kedy ho uzavrel a čo chýbalo.
 */
export function EventReturnSection({ company, event }: { company: Membership; event: CompanyEvent }) {
  const companyId = company.companyId
  const userId = useAuth().session?.user.id
  const queryClient = useQueryClient()
  const checks = usePackChecks(companyId, event.id)
  const hired = useHiredGear(companyId, event.id)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId), enabled: can(company, 'equipment.view') })
  const cases = useCases(companyId)
  const returns = useEventReturns(companyId, can(company, 'events.view'))
  const incidents = useIncidents(companyId)
  const partners = usePartners(companyId)
  const [reporting, setReporting] = useState<{ key: string; kind: 'loss' | 'damage' } | null>(null)
  const [note, setNote] = useState('')
  // Fotky poškodenia – uložia sa ako prílohy k nahlásenej škode.
  const [photos, setPhotos] = useState<File[]>([])
  const [photoFailed, setPhotoFailed] = useState(0)
  // Z Prehľadu (…#vratenie) sa stránka posunie na túto sekciu, keď sa načíta.
  const { hash } = useLocation()
  const loaded = Boolean(checks.data)
  useEffect(() => {
    if (hash === '#vratenie' && loaded) document.getElementById('vratenie')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash, loaded])

  const report = useMutation({
    mutationFn: async ({ row, kind, text }: { row: PackRow; kind: 'loss' | 'damage'; text: string }) => {
      const incidentId = await saveIncident(companyId, null, {
        kind: kind as IncidentKind,
        occurredOn: todayIso(),
        memberId: null,
        personName: '',
        eventId: event.id,
        equipmentId: row.equipmentId ?? null,
        title: `${tx(REPORT_LABELS[kind])}: ${row.name}`.slice(0, 200),
        description: [text.trim(), `Event: ${event.name}`].filter(Boolean).join('\n').slice(0, 2000),
        severity: kind === 'loss' ? 'medium' : 'minor',
        cost: null,
        paidBy: '',
        resolved: false,
      })
      let failed = 0
      for (const file of kind === 'damage' ? photos : []) await uploadAttachment(companyId, 'incident', incidentId, file).catch(() => failed++)
      setPhotoFailed(failed)
    },
    onSuccess: () => {
      setReporting(null)
      setNote('')
      setPhotos([])
      void queryClient.invalidateQueries({ queryKey: incidentKeys.list(companyId) })
    },
  })
  const close = useMutation({
    mutationFn: (missing: string[]) => closeEventReturn(event.id, missing),
    onSettled: () => queryClient.invalidateQueries({ queryKey: returnKeys.closed(companyId) }),
  })
  const reopen = useMutation({
    mutationFn: () => reopenEventReturn(event.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: returnKeys.closed(companyId) }),
  })

  const all = [...(checks.data ?? []), ...hiredChecks(hired.data ?? [])]
  // Sekcia má zmysel, až keď sa niečo naložilo (pack list) a event už začal.
  if (event.status === 'cancelled' || event.startsOn > todayIso() || !all.some((check) => check.phase === 'out')) return null

  const rows = [...packRows(event.equipment, equipment.data ?? [], cases.data ?? []), ...hiredRows(hired.data ?? [])]
  const missing = rows.filter((row) => checkOf(row, all, 'out') && !checkOf(row, all, 'back'))
  const closed = returns.data?.find((item) => item.eventId === event.id)
  const canClose = can(company, 'events.edit') || event.crew.some((person) => person.memberId === userId)
  const ended = event.endsOn < todayIso()
  // Čo už je nahlásené v Škodách k tomuto eventu (podľa názvu).
  const reported = (row: PackRow) => (incidents.data ?? []).find((item) => item.eventId === event.id && item.title.endsWith(`: ${row.name}`))
  const error = report.error ?? close.error ?? reopen.error
  // Faktúra za nevrátené veci. Pri case sa rozpíše, čo z neho na evente bolo; samotný case má cenu na doplnenie.
  const priceOf = (equipmentId: string) => (can(company, 'equipment.edit') ? (equipment.data?.find((item) => item.id === equipmentId)?.attributes.purchasePrice ?? 0) : 0)
  const unreturnedInvoice = () =>
    damageDraft({
      client: damageClient(event.client || event.organizer, partners.data ?? []),
      items: missing.flatMap((row): MissingItem[] =>
        row.caseId
          ? [
              ...event.equipment
                .filter((line) => line.caseId === row.caseId)
                .map((line) => ({ name: equipment.data?.find((item) => item.id === line.equipmentId)?.name ?? 'Technika', quantity: line.quantity, price: priceOf(line.equipmentId) })),
              { name: `Case ${row.name}`, quantity: 1, price: 0 },
            ]
          : [{ name: row.name, quantity: row.quantity, price: row.equipmentId ? priceOf(row.equipmentId) : 0 }],
      ),
      eventId: event.id,
      reference: `Event „${event.name}“, ${formatDate(event.startsOn)}.`,
      today: todayIso(),
    })
  const invoiceButton = can(company, 'offers.edit') && missing.length > 0 && (
    <LinkButton to="/invoices/new" state={{ damage: unreturnedInvoice() }} size="sm" variant="outline">
      <Receipt className="size-4" aria-hidden />{tx('Faktúra za nevrátené veci')}</LinkButton>
  )

  return (
    <div id="vratenie">
      <CollapsibleSection
        id="event.return"
        title={tx('Vrátenie po evente')}
        summary={closed ? tx('uzavreté') : missing.length > 0 ? tf('nevrátené {0}', missing.length) : tx('všetko vrátené')}
        actions={
          !closed && (
            <LinkButton to={`/events/${event.id}/pack`} size="sm" variant="outline">
              <ScanLine className="size-4" aria-hidden />{tx('Návrat v balení')}</LinkButton>
          )
        }
      >
        {photoFailed > 0 && <p role="alert" className="mb-2 text-sm text-destructive">{tf('Škoda je zapísaná, ale {0} fotiek sa nepodarilo uložiť. Pridajte ich v Škodách a úrazoch.', photoFailed)}</p>}
        <div className="rounded-xl border bg-surface p-4">
          {closed ? (
            <div className="flex flex-wrap items-start gap-3">
              <p className="min-w-0 flex-1 text-sm">
                <Check className="mr-1 inline size-4 text-emerald-600" aria-hidden />{tx('Vrátenie uzavrel')}{closed.closedByName ? ` ${closed.closedByName}` : 'i'} {formatDate(closed.closedAt.slice(0, 10))}.
                {closed.missing.length > 0 ? (
                  <span className="mt-1 block text-muted-foreground">{tx('Chýbalo (')}{closed.missing.length}): {closed.missing.join(', ')}</span>
                ) : (
                  <span className="mt-1 block text-muted-foreground">{tx('Všetko sa vrátilo.')}</span>
                )}
              </p>
              {invoiceButton}
              {can(company, 'events.edit') && (
                <Button size="sm" variant="ghost" disabled={reopen.isPending} onClick={() => reopen.mutate()}>{tx('Znova otvoriť')}</Button>
              )}
            </div>
          ) : (
            <>
              {missing.length === 0 ? (
                <p className="text-sm text-muted-foreground">{tx('Všetko, čo sa naložilo, sa vrátilo.')}</p>
              ) : (
                <>
                  <p className="mb-2 text-sm">
                    <span className="font-medium text-destructive">{tx('Nevrátilo sa (')}{missing.length})</span>
                    <span className="text-muted-foreground">{' '}{tx('– naložené pri odchode, pri návrate neodškrtnuté.')}</span>
                  </p>
                  <ul className="divide-y rounded-lg border">
                    {missing.map((row) => {
                      const done = reported(row)
                      const open = reporting?.key === row.key
                      return (
                        <li key={row.key} className="px-3 py-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="min-w-40 flex-1">
                              {row.hiredId ? (
                                <span className="font-medium break-words">
                                  {row.quantity > 1 ? `${row.quantity}× ` : ''}
                                  {row.name}
                                </span>
                              ) : (
                                <Link to={row.caseId ? `/cases/${row.caseId}` : `/equipment/${row.equipmentId}`} className="font-medium break-words hover:underline">
                                  {row.quantity > 1 ? `${row.quantity}× ` : ''}
                                  {row.name}
                                </Link>
                              )}
                              {row.caseId && <span className="text-sm text-muted-foreground">{' '}{tx('· case')}</span>}
                              {row.hiredId && <span className="block text-sm text-muted-foreground">{row.detail}</span>}
                            </span>
                            {done ? (
                              <Link to="/incidents" className="text-sm text-accent hover:underline">{tx('nahlásené (')}{done.kind === 'loss' ? 'strata' : tx('poškodené')})
                              </Link>
                            ) : (
                              <>
                                <Button size="sm" variant={open && reporting.kind === 'loss' ? 'default' : 'outline'} onClick={() => (setPhotos([]), setReporting(open && reporting.kind === 'loss' ? null : { key: row.key, kind: 'loss' }))}>
                                  <PackageX className="size-4" aria-hidden />{tx('Strata')}</Button>
                                <Button size="sm" variant={open && reporting.kind === 'damage' ? 'default' : 'outline'} onClick={() => (setPhotos([]), setReporting(open && reporting.kind === 'damage' ? null : { key: row.key, kind: 'damage' }))}>
                                  <Wrench className="size-4" aria-hidden />{tx('Poškodené')}</Button>
                              </>
                            )}
                          </div>
                          {open && !done && (
                            <form
                              className="mt-2 flex flex-wrap items-end gap-2"
                              onSubmit={(formEvent) => {
                                formEvent.preventDefault()
                                report.mutate({ row, kind: reporting.kind, text: note })
                              }}
                            >
                              <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm">
                                {reporting.kind === 'loss' ? tx('Čo sa stalo (nepovinné)') : tx('Čo je poškodené (nepovinné)')}
                                <input
                                  className="h-10 rounded-lg border bg-background px-3"
                                  maxLength={500}
                                  autoFocus
                                  placeholder={reporting.kind === 'loss' ? tx('napr. ostal na stage, nikto ho nenašiel') : tx('napr. zlomený konektor')}
                                  value={note}
                                  onChange={(changeEvent) => setNote(changeEvent.target.value)}
                                />
                              </label>
                              {reporting.kind === 'damage' && (
                                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border bg-surface px-3 text-sm font-medium hover:bg-muted">
                                  <Camera className="size-4" aria-hidden />
                                  {photos.length > 0 ? tf('Fotky: {0}', photos.length) : tx('Odfotiť poškodenie')}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    multiple
                                    className="sr-only"
                                    onChange={(changeEvent) => {
                                      const files = [...(changeEvent.target.files ?? [])].filter((file) => file.type.startsWith('image/') && file.size <= 20 * 1024 * 1024)
                                      setPhotos((current) => [...current, ...files].slice(0, 10))
                                      changeEvent.target.value = ''
                                    }}
                                  />
                                </label>
                              )}
                              <Button type="submit" size="sm" disabled={report.isPending}>
                                {report.isPending ? 'Zapisujem…' : tf('Nahlásiť: {0}', tx(REPORT_LABELS[reporting.kind]).toLowerCase())}
                              </Button>
                              {report.isError && <p className="basis-full text-sm text-destructive">{tx('Nepodarilo sa zapísať. Skúste to znova.')}</p>}
                            </form>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                  {invoiceButton && <div className="mt-3">{invoiceButton}</div>}
                </>
              )}
              {canClose && (ended || missing.length === 0) && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    disabled={close.isPending}
                    onClick={() => {
                      if (missing.length > 0 && !window.confirm(tf('Ešte chýba {0} {1}. Uzavrieť vrátenie aj tak? Zoznam chýbajúcich sa uloží.', missing.length, missing.length === 1 ? 'vec' : missing.length < 5 ? 'veci' : tx('vecí')))) return
                      close.mutate(missing.map((row) => `${row.quantity > 1 ? `${row.quantity}× ` : ''}${row.name}`))
                    }}
                  >
                    <Check className="size-4" aria-hidden />{tx('Uzavrieť vrátenie')}</Button>
                  <span className="text-xs text-muted-foreground">{tx('Po uzavretí event zmizne z „Ešte vonku“ na Prehľade. Kým nie je uzavreté, deň po evente príde posádke pripomienka.')}</span>
                </div>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {error instanceof Error ? error.message : tx('Nepodarilo sa uložiť.')}
            </p>
          )}
        </div>
      </CollapsibleSection>
    </div>
  )
}
