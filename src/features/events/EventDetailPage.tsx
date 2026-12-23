import { EventAttendanceSection } from '@/features/attendance/EventAttendanceSection'
import { EventDutiesSection } from '@/features/duties/EventDutiesSection'
import { EventDrivesSection } from '@/features/drives/EventDrivesSection'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, CalendarClock, Disc3, FileSignature, FileText, ListChecks, Pencil, Printer, Receipt, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { CollapsibleSection } from '@/components/layout/CollapsibleSection'
import { AddToContactsButton } from '@/components/share/ShareButtons'
import { Button, LinkButton } from '@/components/ui/button'
import { useCompany } from '@/features/companies/company-context'
import { formatDate, todayIso } from '@/lib/format'
import { EventLoadingSection } from '@/features/loading/EventLoadingSection'
import { can } from '@/lib/permissions'
import { deleteEvent, eventKeys } from './api'
import { EventCrewSection } from './EventCrewSection'
import { EventLinksSection } from './EventLinksSection'
import { EventLogSection } from './EventLogSection'
import { EventPlanSection } from './EventPlanSection'
import { useEventDays } from './planApi'
import { EventPowerSection } from './EventPowerSection'
import { EventTravelSection } from './EventTravelSection'
import { EventPartnersSection } from '@/features/partners/EventPartnersSection'
import { EventCapsulesSection } from '@/features/capsules/EventCapsulesSection'
import { EventSharesSection } from '@/features/links/EventSharesSection'
import { PatchSection } from '@/features/patch/PatchSection'
import { DocSharesSection } from '@/features/shares/DocSharesSection'
import { EventStagePlotSection } from '@/features/stageplot/EventStagePlotSection'
import { EventSynopticSection } from '@/features/synoptic/EventSynopticSection'
import { EventRfPlanSection } from '@/features/rfplan/EventRfPlanSection'
import { EventRentalsSection } from '@/features/rentals/EventRentalsSection'
import { EventSitePlanSection } from '@/features/siteplan/EventSitePlanSection'
import { EventScheduleSection } from '@/features/schedule/EventScheduleSection'
import { EventTourField } from '@/features/tours/EventTourField'
import { DmxPatchSection } from '@/features/patch/DmxPatchSection'
import { usePartners } from '@/features/partners/api'
import { EventDocumentsSection } from './EventDocumentsSection'
import { EventIncomeSection } from './EventIncomeSection'
import { EventProfitSection } from '@/features/profit/EventProfitSection'
import { EventPhotosSection } from './EventPhotosSection'
import { EventStagePlan } from '@/features/stage/EventStagePlan'
import { EventEquipmentSection } from './EventEquipmentSection'
import { EventRacksSection } from '@/features/racks/EventRacksSection'
import { EventReturnSection } from './EventReturnSection'
import { EventFaultsSection } from '@/features/requests/EventFaults'
import { SaveTemplateButton } from './SaveTemplateButton'
import { EventClientCard } from './EventClientCard'
import { isAdminRole } from '@/lib/roles'
import { EventRatingCard } from './EventRatingCard'
import { EventStatusBadge } from './EventStatusBadge'
import { describeTimes, POWER_LABELS, SETTING_LABELS, shownStatus } from './model'
import { EventWeather } from './EventWeather'
import { useEvents } from './useEvents'
import { tx, tf } from '@/lib/i18n'

/** Detail eventu je rozdelený na karty, aby sa nemuselo scrollovať cez všetky sekcie. */
const EVENT_TABS = [
  { id: 'overview', label: 'Prehľad' },
  { id: 'gear', label: 'Technika' },
  { id: 'crew', label: 'Posádka' },
  { id: 'money', label: 'Doprava a peniaze' },
  { id: 'docs', label: 'Podklady' },
] as const
type EventTab = (typeof EVENT_TABS)[number]['id']

export function EventDetailPage() {
  const { id = '' } = useParams()
  const company = useCompany().active!
  const companyId = company.companyId
  const canEdit = can(company, 'events.edit')
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab: EventTab = EVENT_TABS.find((item) => item.id === params.get('tab'))?.id ?? 'overview'
  const queryClient = useQueryClient()
  const events = useEvents(companyId)
  const directory = usePartners(companyId)
  // Časy sú v programe po dňoch; hore sa ukážu len pri evente bez programu.
  const program = useEventDays(companyId, id)

  const remove = useMutation({
    mutationFn: () => deleteEvent(companyId, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: eventKeys.list(companyId) })
      navigate('/events', { replace: true })
    },
  })

  const back = (
    <Link to="/events" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden />{tx('Eventy')}</Link>
  )

  if (events.isPending) return <LoadingBlock />
  if (events.isError) return <ErrorBlock message={tx('Event sa nepodarilo načítať.')} onRetry={() => void events.refetch()} />
  const event = events.data.find((candidate) => candidate.id === id)
  if (!event) {
    return (
      <>
        {back}
        <ErrorBlock message={tx('Tento event neexistuje alebo k nemu nemáte prístup.')} />
      </>
    )
  }

  const times = program.data && program.data.length > 0 ? '' : describeTimes(event)
  // Organizátor je v sekcii „Organizátor a firmy“; tu len pri starej databáze bez adresára firiem (pred 0059).
  const organizer = directory.isError ? [event.organizer, event.organizerPerson, event.organizerPhone, event.organizerEmail].filter(Boolean) : []
  const when = event.startsOn === event.endsOn ? formatDate(event.startsOn) : `${formatDate(event.startsOn)} – ${formatDate(event.endsOn)}`

  // Ponuku má zmysel robiť len pred eventom – po termíne alebo pri zrušenom sa tlačidlá skryjú.
  const quotable = event.status !== 'cancelled' && shownStatus(event, todayIso()) !== 'done'
  return (
    <>
      {back}
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{event.name}</h1>
          <p className="mt-1 text-muted-foreground">{[when, event.venue, event.client].filter(Boolean).join(' · ')}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {event.kind === 'dj' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/15 px-2.5 py-0.5 text-xs font-medium text-fuchsia-800 dark:text-fuchsia-200">
                <Disc3 className="size-3.5" aria-hidden />{tx('DJ hranie')}
              </span>
            )}
            <EventStatusBadge status={event.status} endsOn={event.endsOn} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton to={`/events/${id}/crew`} variant="outline" size="sm">
            <CalendarClock className="size-4" aria-hidden />{tx('Pre posádku')}</LinkButton>
          <LinkButton to={`/events/${id}/pack`} variant="outline" size="sm">
            <ListChecks className="size-4" aria-hidden />{tx('Pack list')}</LinkButton>
          {canEdit && quotable && (
            <LinkButton to={`/events/${id}/quote`} variant="outline" size="sm" title={tx('Rýchla ponuka z techniky eventu podľa cenníka')}>
              <Receipt className="size-4" aria-hidden />{tx('Rýchla ponuka')}</LinkButton>
          )}
          {can(company, 'offers.edit') && quotable && (
            <LinkButton to={`/offers/new?event=${id}`} variant="outline" size="sm" title={tx('Cenová ponuka s časťami, rozpočtom a vystavovateľom')}>
              <FileText className="size-4" aria-hidden />{tx('Cenová ponuka')}</LinkButton>
          )}
          {canEdit && (
            <LinkButton to={`/events/${id}/contract`} variant="outline" size="sm" title={tx('Vzor zmluvy s klientom z údajov eventu')}>
              <FileSignature className="size-4" aria-hidden />{tx('Zmluva')}</LinkButton>
          )}
          {canEdit && <SaveTemplateButton companyId={company.companyId} event={event} />}
          <LinkButton to={`/events/${id}/print`} variant="outline" size="sm">
            <Printer className="size-4" aria-hidden />{tx('Tlač / PDF')}</LinkButton>
          {canEdit && (
            <LinkButton to={`/events/${id}/edit`} variant="outline" size="sm">
              <Pencil className="size-4" aria-hidden />{tx('Upraviť')}</LinkButton>
          )}
          {can(company, 'events.delete') && (
            <Button
              variant="destructive"
              size="sm"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(tf('Naozaj odstrániť event „{0}“ aj s posádkou a dokumentmi?', event.name))) remove.mutate()
              }}
            >
              <Trash2 className="size-4" aria-hidden />{tx('Odstrániť')}</Button>
          )}
        </div>
      </header>

      {remove.isError && (
        <p role="alert" className="mb-4 text-sm text-destructive">{tx('Event sa nepodarilo odstrániť.')}</p>
      )}

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={tx('Časti eventu')}>
        {EVENT_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setParams(item.id === 'overview' ? {} : { tab: item.id }, { replace: true })}
            className={cn('h-9 shrink-0 rounded-lg border px-3 text-sm font-medium', tab === item.id ? 'bg-primary text-primary-foreground' : 'bg-surface hover:bg-muted')}
          >
            {item.id === 'crew' && event.kind === 'dj' ? tx('Kto hrá') : tx(item.label)}
          </button>
        ))}
      </div>

      {/* Na PC miesto a elektrina vedľa organizátora (užší stĺpec), na mobile pod sebou. */}
      {tab === 'overview' && (
      <div className="grid items-start gap-x-6 lg:grid-cols-[2fr_3fr]">
      {(times || organizer.length > 0 || event.setting || event.power) && (
        <CollapsibleSection id="event.details" title={organizer.length > 0 ? tx('Miesto, elektrina a organizátor') : tx('Miesto a elektrina')}>
          <dl className="grid gap-3 rounded-xl border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-1">
            {event.setting && (
              <div>
                <dt className="text-sm text-muted-foreground">{tx('Miesto')}</dt>
                <dd className="font-medium">{tx(SETTING_LABELS[event.setting])}</dd>
              </div>
            )}
            <div>
              <dt className="text-sm text-muted-foreground">{tx('Elektrina')}</dt>
              <dd className={event.power ? 'font-medium' : 'font-medium text-amber-700 dark:text-amber-300'}>
                {event.power ? `${event.powerCount && event.powerCount > 1 ? `${event.powerCount} × ` : ''}${tx(POWER_LABELS[event.power])}` : tx('Prípojka ešte nie je zistená')}
              </dd>
              {event.powerNote && <dd className="text-sm text-muted-foreground">{event.powerNote}</dd>}
            </div>
            {times && (
              <div>
                <dt className="text-sm text-muted-foreground">{tx('Časy (prvý deň)')}</dt>
                <dd className="font-medium">{times}</dd>
              </div>
            )}
            {organizer.length > 0 && (
              <div className="min-w-0">
                <dt className="text-sm text-muted-foreground">{tx('Organizátor')}</dt>
                <dd className="font-medium break-words">{event.organizer || event.organizerPerson}</dd>
                <dd className="flex flex-wrap gap-x-3 text-sm break-all">
                  {event.organizer && event.organizerPerson && <span>{event.organizerPerson}</span>}
                  {event.organizerPhone && (
                    <a href={`tel:${event.organizerPhone.replace(/\s/g, '')}`} className="text-accent hover:underline">
                      {event.organizerPhone}
                    </a>
                  )}
                  {event.organizerEmail && (
                    <a href={`mailto:${event.organizerEmail}`} className="text-accent hover:underline">
                      {event.organizerEmail}
                    </a>
                  )}
                </dd>
                <dd className="mt-2">
                  <AddToContactsButton
                    contact={{
                      name: event.organizerPerson || event.organizer,
                      org: event.organizerPerson ? event.organizer : '',
                      title: tx('Organizátor'),
                      phone: event.organizerPhone,
                      email: event.organizerEmail,
                      note: `Event: ${event.name}`,
                    }}
                  />
                </dd>
              </div>
            )}
          </dl>
        </CollapsibleSection>
      )}
      <div className="min-w-0 lg:col-start-2 lg:row-start-1">
        <EventPartnersSection companyId={companyId} event={event} canEdit={canEdit} />
      </div>
      </div>
      )}

      {tab === 'overview' && (
        <>
          {/* Po skončení: hodnotenie od klienta (požiadať o neho alebo ho ukázať). */}
          {event.status !== 'cancelled' && canEdit && <EventClientCard companyId={companyId} event={event} />}
          {event.status !== 'cancelled' && event.endsOn < todayIso() && <EventRatingCard companyId={companyId} event={event} canEdit={canEdit} isAdmin={isAdminRole(company.role)} />}
          {(event.setting === 'outdoor' || event.setting === 'mixed') && <EventWeather event={event} />}
          {event.description && (
            <CollapsibleSection id="event.description" title={tx('Popis')}>
              <p className="rounded-xl border bg-surface p-4 whitespace-pre-wrap">{tx(event.description)}</p>
            </CollapsibleSection>
          )}
          {event.note && (
            <CollapsibleSection id="event.note" title={tx('Interná poznámka')}>
              <p className="rounded-xl border border-dashed bg-surface p-4 whitespace-pre-wrap">{event.note}</p>
            </CollapsibleSection>
          )}
          <EventPlanSection companyId={companyId} event={event} canEdit={canEdit} />
          <EventScheduleSection companyId={companyId} event={event} canEdit={canEdit} />
          <EventTourField companyId={companyId} eventId={event.id} canEdit={canEdit} />
          <EventSharesSection companyId={companyId} eventId={event.id} canEdit={canEdit} />
        </>
      )}
      {tab === 'gear' && (
        <>
          <EventEquipmentSection companyId={companyId} event={event} events={events.data} canEdit={canEdit} />
          {can(company, 'racks.view') && <EventRacksSection company={company} event={event} />}
          <EventReturnSection company={company} event={event} />
          <EventFaultsSection company={company} event={event} />
          <EventStagePlan companyId={companyId} eventId={event.id} />
          <EventStagePlotSection companyId={companyId} companyName={company.companyName} event={event} canEdit={canEdit} />
          <EventSynopticSection companyId={companyId} companyName={company.companyName} event={event} canEdit={canEdit} />
          <EventRfPlanSection companyId={companyId} companyName={company.companyName} event={event} canEdit={canEdit} />
          <EventSitePlanSection companyId={companyId} companyName={company.companyName} event={event} canEdit={canEdit} />
          <EventRentalsSection companyId={companyId} event={event} canEdit={canEdit} />
          <PatchSection companyId={companyId} event={event} events={events.data} canEdit={canEdit} />
          <DocSharesSection
            companyId={companyId}
            docType="iolist"
            docId={event.id}
            canEdit={canEdit}
            hint={tx('Input / output list pre zvukára, klub alebo prenajímateľa – odkaz len na čítanie. Uvidí poslednú uloženú verziu (Uložiť verziu) a zmeny od svojho posledného zobrazenia.')}
          />
          <DmxPatchSection companyId={companyId} event={event} canEdit={canEdit} />
          {can(company, 'equipment.view') && <EventPowerSection companyId={companyId} event={event} canEdit={canEdit} />}
          {can(company, 'equipment.view') && <EventCapsulesSection companyId={companyId} eventId={event.id} canEdit={canEdit} />}
          {can(company, 'vehicles.view') && <EventLoadingSection companyId={companyId} event={event} canEdit={canEdit} />}
        </>
      )}
      {tab === 'crew' && (
        <>
          <EventCrewSection companyId={companyId} event={event} events={events.data} canEdit={canEdit} />
          <EventAttendanceSection companyId={companyId} event={event} canEdit={canEdit} />
          <EventDutiesSection companyId={companyId} event={event} canEdit={canEdit} />
        </>
      )}
      {tab === 'money' && (
        <>
          <EventTravelSection companyId={companyId} event={event} canEdit={canEdit} />
          <EventDrivesSection companyId={companyId} event={event} canEdit={canEdit} />
          <EventLogSection companyId={companyId} event={event} />
          {can(company, 'payouts.manage') && <EventIncomeSection companyId={companyId} eventId={event.id} />}
          {can(company, 'payouts.manage') && <EventProfitSection companyId={companyId} event={event} />}
        </>
      )}
      {tab === 'docs' && (
        <>
          <EventLinksSection companyId={companyId} eventId={event.id} canEdit={canEdit} />
          <EventPhotosSection companyId={companyId} eventId={event.id} canEdit={canEdit} />
          <EventDocumentsSection companyId={companyId} eventId={event.id} canEdit={false} />
        </>
      )}
    </>
  )
}
