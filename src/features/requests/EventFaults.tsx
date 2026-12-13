import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, TriangleAlert, Wrench } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { CollapsibleSection } from '@/components/layout/CollapsibleSection'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/field'
import { useCompany, type Membership } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { isGone, unitIdsOf, type Equipment } from '@/features/equipment/model'
import type { CompanyEvent } from '@/features/events/model'
import { useEvents } from '@/features/events/useEvents'
import { formatDate, formatDateTime, todayIso } from '@/lib/format'
import { tf, tx } from '@/lib/i18n'
import { can } from '@/lib/permissions'
import { createRequest, faultTitle, openEventFaults, requestKeys, resolveEventFault, useServiceRequests, type ServiceRequest } from './api'

const useEquipment = (company: Membership) =>
  useQuery({ queryKey: equipmentKeys.list(company.companyId), queryFn: () => fetchEquipmentList(company.companyId), enabled: can(company, 'equipment.view') })

/** Kontrola veci z akcie na sklade: funguje → uzavrie sa; nefunguje → ide do servisu. */
export function FaultCheck({ request, equipmentName, eventName }: { request: ServiceRequest; equipmentName?: string; eventName?: string }) {
  const company = useCompany().active!
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')
  const canCheck = can(company, 'equipment.edit') || can(company, 'service.edit')
  const resolve = useMutation({
    mutationFn: (ok: boolean) => resolveEventFault(request.id, ok, note),
    onSettled: () => queryClient.invalidateQueries({ queryKey: requestKeys.list(company.companyId) }),
  })
  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div>
        {request.equipmentId ? (
          <Link to={`/equipment/${request.equipmentId}`} className="font-medium break-words hover:underline">
            {equipmentName ?? request.title}
            {request.unitId ? ` #${request.unitId}` : ''}
          </Link>
        ) : (
          <span className="font-medium break-words">{request.title}</span>
        )}
        <span className="block text-sm text-muted-foreground">
          {[eventName && tf('akcia {0}', eventName), request.requestedByName, formatDateTime(request.createdAt)].filter(Boolean).join(' · ')}
        </span>
        {request.description && <p className="mt-1 text-sm whitespace-pre-wrap">{request.description}</p>}
      </div>
      {canCheck && (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm">
            {tx('Čo ste zistili (nepovinné)')}
            <input
              className="h-9 rounded-lg border bg-background px-3"
              maxLength={800}
              placeholder={tx('napr. uvoľnený DMX konektor, vymenený kábel')}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          <Button size="sm" variant="outline" disabled={resolve.isPending} onClick={() => resolve.mutate(true)}>
            <Check className="size-4" aria-hidden />{tx('Funguje')}</Button>
          <Button size="sm" variant="outline" disabled={resolve.isPending} onClick={() => resolve.mutate(false)}>
            <Wrench className="size-4" aria-hidden />{tx('Do servisu')}</Button>
        </div>
      )}
      {resolve.isError && <p role="alert" className="text-sm text-destructive">{tx('Kontrolu sa nepodarilo uložiť. Možno ju už niekto urobil – obnovte stránku.')}</p>}
    </li>
  )
}

/** Na karte techniky: čo pri nej nahlásili z akcií a ešte to nikto neskontroloval. */
export function EquipmentFaultNotice({ company, equipmentId }: { company: Membership; equipmentId: string }) {
  const requests = useServiceRequests(company.companyId)
  const events = useEvents(company.companyId)
  const open = openEventFaults(requests.data ?? []).filter((item) => item.equipmentId === equipmentId)
  if (open.length === 0) return null
  const eventName = (id: string | null) => events.data?.find((event) => event.id === id)?.name
  return (
    <section aria-label={tx('Na kontrolu po akcii')} className="mb-4 rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30">
      <p className="flex items-center gap-2 px-4 pt-3 text-sm font-medium">
        <TriangleAlert className="size-4 text-amber-600" aria-hidden />{tx('Na akcii to nešlo, ako malo – skontrolujte na sklade.')}</p>
      <ul className="divide-y">
        {open.map((request) => (
          <FaultCheck key={request.id} request={request} eventName={eventName(request.eventId)} />
        ))}
      </ul>
    </section>
  )
}

/** Na akcii: označenie veci (aj konkrétneho kusu), ktorá nešla, a čo sa s ňou stalo na sklade. */
export function EventFaultsSection({ company, event }: { company: Membership; event: CompanyEvent }) {
  const companyId = company.companyId
  const queryClient = useQueryClient()
  const requests = useServiceRequests(companyId)
  const equipment = useEquipment(company)
  const [adding, setAdding] = useState(false)
  const [equipmentId, setEquipmentId] = useState('')
  const [unitId, setUnitId] = useState('')
  const [description, setDescription] = useState('')
  const save = useMutation({
    mutationFn: (item: Equipment) =>
      createRequest(companyId, {
        equipmentId: item.id,
        vehicleId: null,
        eventId: event.id,
        unitId: unitId ? Number(unitId) : null,
        title: faultTitle(item.name, unitId ? Number(unitId) : null),
        description: description.slice(0, 2000),
        priority: 'normal',
      }),
    onSuccess: () => {
      setEquipmentId('')
      setUnitId('')
      setDescription('')
      setAdding(false)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: requestKeys.list(companyId) }),
  })

  if (event.status === 'cancelled' || event.startsOn > todayIso()) return null
  const all = (equipment.data ?? []).filter((item) => !isGone(item.status))
  const onEvent = new Set(event.equipment.map((entry) => entry.equipmentId))
  // Najprv technika z tejto akcie; keď akcia nemá techniku zapísanú, celý sklad.
  const options = (onEvent.size > 0 ? all.filter((item) => onEvent.has(item.id)) : all).sort((a, b) => a.name.localeCompare(b.name, 'sk'))
  const chosen = all.find((item) => item.id === equipmentId)
  const units = chosen && chosen.trackUnits ? unitIdsOf(chosen) : []
  const faults = (requests.data ?? []).filter((item) => item.eventId === event.id)
  const name = (id: string | null) => all.find((item) => item.id === id)?.name

  function submit(formEvent: FormEvent) {
    formEvent.preventDefault()
    if (chosen) save.mutate(chosen)
  }

  return (
    <CollapsibleSection
      id="event.faults"
      title={tx('Čo nešlo')}
      summary={faults.length > 0 ? tf('nahlásené {0}', faults.length) : undefined}
      actions={
        !adding && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <TriangleAlert className="size-4" aria-hidden />{tx('Označiť, čo nešlo')}</Button>
        )
      }
    >
      <div className="rounded-xl border bg-surface">
        {adding && (
          <form onSubmit={submit} className="grid gap-3 border-b p-4 sm:grid-cols-[1fr_8rem]">
            <SelectField
              label={tx('Čo nešlo')}
              value={equipmentId}
              onChange={(changeEvent) => {
                setEquipmentId(changeEvent.target.value)
                setUnitId('')
              }}
            >
              <option value="">{tx('— vyberte techniku —')}</option>
              {options.map((item) => (
                <option key={item.id} value={item.id}>
                  {[item.name, item.inventoryNumber].filter(Boolean).join(' · ')}
                </option>
              ))}
            </SelectField>
            {units.length > 0 ? (
              <SelectField label={tx('Kus')} value={unitId} onChange={(changeEvent) => setUnitId(changeEvent.target.value)}>
                <option value="">{tx('neviem')}</option>
                {units.map((unit) => (
                  <option key={unit} value={unit}>
                    #{unit}
                  </option>
                ))}
              </SelectField>
            ) : (
              <span className="hidden sm:block" />
            )}
            <label className="flex flex-col gap-1 text-sm sm:col-span-2">
              {tx('Čo sa dialo')}
              <textarea
                className="min-h-20 rounded-lg border bg-background p-3"
                maxLength={2000}
                placeholder={tx('napr. blikalo, nereagovalo na DMX, po hodine zhaslo')}
                value={description}
                onChange={(changeEvent) => setDescription(changeEvent.target.value)}
              />
            </label>
            {save.isError && <p role="alert" className="text-sm text-destructive sm:col-span-2">{tx('Nepodarilo sa uložiť. Skúste to znova.')}</p>}
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" size="sm" disabled={!chosen || save.isPending}>
                {save.isPending ? tx('Ukladám…') : tx('Označiť na kontrolu')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>{tx('Zrušiť')}</Button>
            </div>
          </form>
        )}
        {requests.isError && !requests.data ? (
          <p className="p-4 text-sm text-destructive">{tx('Nahlásené veci sa nepodarilo načítať.')}</p>
        ) : faults.length === 0 ? (
          !adding && <p className="p-4 text-sm text-muted-foreground">{tx('Ak niečo na akcii nešlo, ako malo, označte to tu – na sklade to uvidia pri technike a skontrolujú.')}</p>
        ) : (
          <ul className="divide-y">
            {faults.map((request) => (
              <li key={request.id} className="flex flex-wrap items-start gap-2 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1">
                  {request.equipmentId ? (
                    <Link to={`/equipment/${request.equipmentId}`} className="font-medium hover:underline">
                      {name(request.equipmentId) ?? request.title}
                      {request.unitId ? ` #${request.unitId}` : ''}
                    </Link>
                  ) : (
                    <span className="font-medium">{request.title}</span>
                  )}
                  {request.description && <span className="block text-muted-foreground">{request.description}</span>}
                  {request.response && <span className="mt-0.5 block">{request.response}</span>}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {request.status === 'open' ? tx('čaká na kontrolu') : request.status === 'done' ? tx('skontrolované') : request.status === 'in_progress' ? tx('v servise') : tx('zamietnuté')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </CollapsibleSection>
  )
}

/** Sklad: všetko, čo na akciách nešlo a ešte to nikto neskontroloval, po akciách. */
export function EventFaultsPage() {
  const company = useCompany().active!
  const requests = useServiceRequests(company.companyId)
  const equipment = useEquipment(company)
  const events = useEvents(company.companyId)
  const open = openEventFaults(requests.data ?? [])
  const groups = [...new Set(open.map((item) => item.eventId!))].map((eventId) => ({
    event: events.data?.find((event) => event.id === eventId),
    eventId,
    items: open.filter((item) => item.eventId === eventId),
  }))
  const name = (id: string | null) => equipment.data?.find((item) => item.id === id)?.name
  return (
    <>
      <PageHeader title={tx('Na kontrolu po akciách')} description={tx('Veci, ktoré na akcii nešli, ako mali. Skontrolujte ich na sklade – funguje, alebo do servisu.')} />
      {requests.isPending ? (
        <LoadingBlock />
      ) : requests.isError ? (
        <ErrorBlock message={tx('Zoznam sa nepodarilo načítať.')} onRetry={() => void requests.refetch()} />
      ) : groups.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-surface p-6 text-center text-sm text-muted-foreground">{tx('Nič nečaká na kontrolu.')}</p>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((group) => (
            <section key={group.eventId} aria-label={group.event?.name ?? tx('Akcia')}>
              <h2 className="mb-2 font-medium">
                {group.event ? (
                  <Link to={`/events/${group.eventId}`} className="hover:underline">
                    {group.event.name}
                  </Link>
                ) : (
                  tx('Akcia')
                )}
                {group.event && <span className="ml-2 text-sm font-normal text-muted-foreground">{formatDate(group.event.startsOn)}</span>}
              </h2>
              <ul className="divide-y rounded-xl border bg-surface">
                {group.items.map((request) => (
                  <FaultCheck key={request.id} request={request} equipmentName={name(request.equipmentId)} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
