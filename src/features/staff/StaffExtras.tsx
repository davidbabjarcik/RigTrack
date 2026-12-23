import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Briefcase, Plus, Speaker } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CollapsibleSection } from '@/components/layout/CollapsibleSection'
import { LinkButton } from '@/components/ui/button'
import { SelectField } from '@/components/ui/field'
import { useCases } from '@/features/cases/useCases'
import { useCompany } from '@/features/companies/company-context'
import { exemptionKeys, fetchExemptions, setExemption, useDevices, type DeviceExemption } from '@/features/devices/api'
import { DEVICE_KIND_LABELS } from '@/features/devices/model'
import { DeviceList } from '@/features/devices/MyDevicesSettings'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import type { CompanyEvent } from '@/features/events/model'
import { fetchPayments, payoutKeys } from '@/features/payouts/api'
import { formatDate, formatMoney, todayIso } from '@/lib/format'
import { can } from '@/lib/permissions'
import { isAdminRole } from '@/lib/roles'
import { cn } from '@/lib/utils'
import type { Person } from './model'
import { pastEventsOf, periods, personStats } from './stats'
import { tx, tf } from '@/lib/i18n'

type Props = { companyId: string; person: Person; events: CompanyEvent[]; userId: string }

/** Zariadenia člena (MAC, Wi-Fi siete) – vidí ich on sám a správca tímu. */
export function StaffDevices({ companyId, person, userId }: Omit<Props, 'events'>) {
  const company = useCompany().active!
  const canManage = can(company, 'staff.manage')
  if (!person.memberId || (!canManage && person.memberId !== userId)) return null
  return (
    <CollapsibleSection id="staff.devices" title={tx('Zariadenia (mobil, notebook, iPad)')}>
      <div className="rounded-xl border bg-surface p-4">
        <p className="text-sm text-muted-foreground">{tx('MAC a IP adresy pre Wi-Fi siete. Nie je to technika firmy.')}</p>
        <RequiredDevices companyId={companyId} memberId={person.memberId} />
        <DeviceList companyId={companyId} userId={person.memberId} canEdit empty={tx('Zatiaľ žiadne zariadenia.')} />
      </div>
    </CollapsibleSection>
  )
}

/** Povinné zariadenia (mobil, tablet, notebook): čo chýba; admin môže dať výnimku, aby nesvietilo upozornenie. */
function RequiredDevices({ companyId, memberId }: { companyId: string; memberId: string }) {
  const company = useCompany().active!
  const queryClient = useQueryClient()
  const devices = useDevices(companyId)
  const exemptions = useQuery({ queryKey: exemptionKeys.list(companyId), queryFn: () => fetchExemptions(companyId), retry: false })
  const toggle = useMutation({
    mutationFn: ({ kind, exempt }: { kind: DeviceExemption['kind']; exempt: boolean }) => setExemption(companyId, memberId, kind, exempt),
    onSettled: () => queryClient.invalidateQueries({ queryKey: exemptionKeys.list(companyId) }),
  })
  if (!devices.isSuccess || !exemptions.isSuccess) return null
  const isAdmin = isAdminRole(company.role)
  const kinds: DeviceExemption['kind'][] = ['phone', 'tablet', 'laptop']
  return (
    <ul className="mt-3 flex flex-wrap gap-2 text-sm">
      {kinds.map((kind) => {
        const has = devices.data.some((device) => device.userId === memberId && device.kind === kind)
        const exempt = exemptions.data.some((item) => item.userId === memberId && item.kind === kind)
        return (
          <li key={kind} className={cn('flex items-center gap-2 rounded-lg border px-2 py-1', !has && !exempt && 'border-destructive/50 bg-destructive/10')}>
            <span>
              {tx(DEVICE_KIND_LABELS[kind])}: {has ? tx('zapísané') : exempt ? tx('výnimka') : <span className="text-destructive">{tx('chýba')}</span>}
            </span>
            {isAdmin && !has && (
              <button type="button" className="text-xs text-accent hover:underline" disabled={toggle.isPending} onClick={() => toggle.mutate({ kind, exempt: !exempt })}>
                {exempt ? tx('zrušiť výnimku') : tx('dať výnimku')}
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Technika a cases / racky, ktoré zamestnancovi patria (jeho vlastné, nie firmy). */
export function StaffOwnGear({ companyId, person }: Pick<Props, 'companyId' | 'person'>) {
  const company = useCompany().active!
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId), enabled: can(company, 'equipment.view') })
  const cases = useCases(companyId)
  const ownerKey = person.staffId ?? `m-${person.memberId}`
  const items = person.staffId ? (equipment.data ?? []).filter((item) => item.ownerStaffId === person.staffId) : []
  const boxes = person.staffId ? (cases.data ?? []).filter((box) => box.ownerStaffId === person.staffId) : []
  if (!can(company, 'equipment.view')) return null
  return (
    <CollapsibleSection
      id="staff.gear"
      title={tf('Vlastná technika ({0})', items.length + boxes.length)}
      actions={
        can(company, 'equipment.edit') && (
          <>
            <LinkButton to={`/equipment/new?owner=${ownerKey}`} variant="outline" size="sm">
              <Plus className="size-4" aria-hidden />{tx('Technika')}</LinkButton>
            {can(company, 'cases.edit') && (
              <LinkButton to={`/cases/new?owner=${ownerKey}`} variant="outline" size="sm">
                <Plus className="size-4" aria-hidden />{tx('Case / rack')}</LinkButton>
            )}
          </>
        )
      }
    >
      {items.length + boxes.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-surface p-4 text-sm text-muted-foreground">{tx('Nemá zapísanú vlastnú techniku.')}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
          {boxes.map((box) => (
            <li key={box.id}>
              <Link to={`/cases/${box.id}`} className="flex items-center gap-3 px-4 py-2 hover:bg-muted">
                <Briefcase className="size-4 text-muted-foreground" aria-hidden />
                <span className="font-medium">{box.name}</span>
              </Link>
            </li>
          ))}
          {items.map((item) => (
            <li key={item.id}>
              <Link to={`/equipment/${item.id}`} className="flex items-center gap-3 px-4 py-2 hover:bg-muted">
                <Speaker className="size-4 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
                {item.quantity !== 1 && <span className="text-sm text-muted-foreground">{item.quantity}{' '}{tx('ks')}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </CollapsibleSection>
  )
}

/** Eventy, na ktorých už bol (od najnovších). */
export function StaffPastEvents({ person, events }: Pick<Props, 'person' | 'events'>) {
  const [all, setAll] = useState(false)
  const past = pastEventsOf(events, { memberId: person.memberId, name: person.name }, todayIso())
  const shown = all ? past : past.slice(0, 10)
  return (
    <CollapsibleSection id="staff.past-events" title={tf('Minulé eventy ({0})', past.length)}>
      {past.length === 0 ? (
        <p className="text-sm text-muted-foreground">{tx('Zatiaľ nebol na žiadnom evente.')}</p>
      ) : (
        <>
          <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
            {shown.map((event) => {
              const role = event.crew.find((crew) => (person.memberId ? crew.memberId === person.memberId : crew.name === person.name))?.role
              return (
                <li key={event.id}>
                  <Link to={`/events/${event.id}`} className="flex items-center justify-between gap-3 px-4 py-2 hover:bg-muted">
                    <span className="min-w-0 truncate font-medium">{event.name}</span>
                    <span className="shrink-0 text-sm text-muted-foreground">
                      {formatDate(event.startsOn)}
                      {role && ` · ${role}`}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
          {past.length > 10 && (
            <button type="button" className="mt-2 text-sm text-accent hover:underline" onClick={() => setAll(!all)}>
              {all ? tx('Ukázať menej') : tf('Ukázať všetky ({0})', past.length)}
            </button>
          )}
        </>
      )}
    </CollapsibleSection>
  )
}

/**
 * Prehľad za obdobie pre admina / CEO a vedúceho (správca tímu): na koľkých eventoch bol a nebol,
 * dni na akciách, role a zárobky (zárobky len s oprávnením vidieť všetky odmeny).
 */
export function StaffOverview({ companyId, person, events, userId }: Props) {
  const company = useCompany().active!
  const leader = isAdminRole(company.role) || can(company, 'staff.manage')
  const seesMoney = can(company, 'payouts.view_all') || person.memberId === userId
  const payments = useQuery({ queryKey: payoutKeys.list(companyId), queryFn: () => fetchPayments(companyId), enabled: seesMoney && Boolean(person.memberId) })
  const today = todayIso()
  const options = periods(today, events)
  const [periodId, setPeriodId] = useState(String(Number(today.slice(0, 4)) - 1))
  if (!leader && person.memberId !== userId) return null
  const period = options.find((option) => option.id === periodId) ?? options[0]
  const stats = personStats(events, payments.data ?? [], { memberId: person.memberId, name: person.name }, period, today)
  const share = stats.total > 0 ? Math.round((stats.attended.length / stats.total) * 100) : 0

  return (
    <CollapsibleSection id="staff.overview" title={tx('Prehľad')}>
      <div className="rounded-xl border bg-surface p-4">
        <SelectField label={tx('Obdobie')} className="mb-3 w-60" value={period.id} onChange={(event) => setPeriodId(event.target.value)}>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {tx(option.label)}
            </option>
          ))}
        </SelectField>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-muted/60 p-3">
            <dt className="text-xs text-muted-foreground">{tx('Bol na eventoch')}</dt>
            <dd className="text-2xl font-semibold tabular-nums">
              {stats.attended.length}
              <span className="text-sm font-normal text-muted-foreground"> / {stats.total}</span>
            </dd>
            <dd className="text-xs text-muted-foreground">{share}{' '}{tx('% akcií firmy')}</dd>
          </div>
          <div className="rounded-lg bg-muted/60 p-3">
            <dt className="text-xs text-muted-foreground">{tx('Nebol')}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{stats.missed.length}</dd>
          </div>
          <div className="rounded-lg bg-muted/60 p-3">
            <dt className="text-xs text-muted-foreground">{tx('Dní na akciách')}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{stats.days}</dd>
          </div>
          {seesMoney && person.memberId && (
            <div className="rounded-lg bg-muted/60 p-3">
              <dt className="text-xs text-muted-foreground">{tx('Zarobil')}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{formatMoney(stats.earned, 'EUR')}</dd>
              <dd className="text-xs text-muted-foreground">
                {[stats.advances > 0 && tf('zálohy {0}', formatMoney(stats.advances, 'EUR')), stats.unpaid > 0 && tf('nevyplatené {0}', formatMoney(stats.unpaid, 'EUR'))].filter(Boolean).join(' · ') || tx('všetko vyplatené')}
              </dd>
            </div>
          )}
        </dl>
        {stats.roles.length > 0 && (
          <p className="mt-3 text-sm">
            <span className="text-muted-foreground">{tx('Role:')}{' '}</span>
            {stats.roles.map((role) => `${role.role} ${role.count}×`).join(' · ')}
          </p>
        )}
        {stats.missed.length > 0 && (
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-accent">{tx('Eventy, kde nebol (')}{stats.missed.length})</summary>
            <ul className="mt-2 flex flex-col gap-1">
              {stats.missed.map((event) => (
                <li key={event.id}>
                  <Link to={`/events/${event.id}`} className="hover:underline">
                    {formatDate(event.startsOn)} · {event.name}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </CollapsibleSection>
  )
}
