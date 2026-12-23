import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, LinkButton } from '@/components/ui/button'
import { Field, SelectField, TextareaField } from '@/components/ui/field'
import { fetchEventPartners, partnerKeys, setEventOrganizer, usePartners } from '@/features/partners/api'
import { NEW_ORGANIZER, OrganizerField } from '@/features/partners/OrganizerField'
import { useCompany } from '@/features/companies/company-context'
import { formatDate, todayIso } from '@/lib/format'
import { can } from '@/lib/permissions'
import { eventKeys, notifyNewEvent, saveEvent } from './api'
import { applyTemplate } from './applyTemplate'
import { deleteTemplate, fetchTemplates, templateKeys, type EventTemplate, templateFrom } from './templates'
import {
  EVENT_KIND_LABELS,
  EVENT_KINDS,
  EVENT_SETTINGS,
  EVENT_STATUS_LABELS,
  EVENT_STATUSES,
  eventSchema,
  pastEventNames,
  POWER_LABELS,
  POWER_TYPES,
  previousEdition,
  SETTING_LABELS,
  type CompanyEvent,
  type EventFormValues,
  type EventKind,
} from './model'
import { useEvents } from './useEvents'
import { DAY_KIND_LABELS, DAY_KINDS, defaultProgram, eventDates, timesFromProgram, worthSaving, type DayKind, type EventDay, type ProgramRow } from './plan'
import { planKeys, saveDay, useEventDays } from './planApi'
import { tf, tx, dateLocale } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Disc3, Ticket } from 'lucide-react'

type FormProps = { companyId: string; current: CompanyEvent | null; events: CompanyEvent[]; savedDays: EventDay[]; kind: EventKind }

function EventForm({ companyId, current, events, savedDays, kind: startKind }: FormProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const today = todayIso()
  const {
    register,
    control,
    getValues,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      kind: current?.kind ?? startKind,
      name: current?.name ?? '',
      client: current?.client ?? '',
      venue: current?.venue ?? '',
      startsOn: current?.startsOn ?? today,
      endsOn: current?.endsOn ?? today,
      status: current?.status ?? 'planned',
      note: current?.note ?? '',
      organizer: current?.organizer ?? '',
      organizerPerson: current?.organizerPerson ?? '',
      organizerPhone: current?.organizerPhone ?? '',
      organizerEmail: current?.organizerEmail ?? '',
      description: current?.description ?? '',
      getInTime: current?.getInTime ?? '',
      showTime: current?.showTime ?? '',
      showEndTime: current?.showEndTime ?? '',
      setting: current?.setting ?? '',
      power: current?.power ?? '',
      powerCount: current?.powerCount ?? null,
      powerNote: current?.powerNote ?? '',
      weatherPlace: current?.weatherPlace ?? '',
    },
  })

  // Organizátor z Firmy a kontakty: pri úprave sa predvyberie ten, ktorý je pri evente; inak nový podľa textu.
  const partners = usePartners(companyId)
  const linked = useQuery({
    queryKey: partnerKeys.ofEvent(companyId, current?.id ?? 'new'),
    queryFn: () => fetchEventPartners(companyId, current!.id),
    enabled: Boolean(current) && partners.isSuccess,
    retry: false,
  })
  const [pickedOrganizer, setOrganizerChoice] = useState<string | null>(null)
  const linkedOrganizer = linked.data?.find((item) => item.kind === 'organizer')?.partnerId
  const organizerChoice = pickedOrganizer ?? linkedOrganizer ?? (current?.organizer ? NEW_ORGANIZER : '')

  // Opakovaná akcia: podľa názvu nájdeme minulý ročník a ponúkneme jeho údaje.
  const name = useWatch({ control, name: 'name' })
  const startsOn = useWatch({ control, name: 'startsOn' })
  const setting = useWatch({ control, name: 'setting' })
  const venue = useWatch({ control, name: 'venue' })
  const kind = useWatch({ control, name: 'kind' })
  const previous = previousEdition(events, { id: current?.id, name, startsOn })
  const copyPrevious = () => {
    if (!previous) return
    for (const key of ['client', 'venue', 'note', 'organizer', 'organizerPerson', 'organizerPhone', 'organizerEmail', 'description'] as const) {
      if (!getValues(key).trim() && previous[key]) setValue(key, previous[key], { shouldDirty: true })
    }
  }

  // Program po dňoch: čo sa ktorý deň deje (stavba, event, balenie…) a kedy; upravené dni podľa dátumu.
  const endsOn = useWatch({ control, name: 'endsOn' })
  const dates = startsOn && endsOn && startsOn <= endsOn ? eventDates(startsOn, endsOn).slice(0, 31) : []
  const [edited, setEdited] = useState<Record<string, ProgramRow>>({})
  // Šablóna (len pri novom evente): vyplní údaje a po uložení pridá techniku a posádku.
  const templates = useQuery({ queryKey: templateKeys.list(companyId), queryFn: () => fetchTemplates(companyId), enabled: !current, retry: false })
  const [template, setTemplate] = useState<EventTemplate | null>(null)
  // Namiesto uloženej šablóny: technika a posádka z minulého ročníka.
  const [withPrevious, setWithPrevious] = useState(false)
  const removeTemplate = useMutation({
    mutationFn: deleteTemplate,
    onSuccess: () => setTemplate(null),
    onSettled: () => queryClient.invalidateQueries({ queryKey: templateKeys.list(companyId) }),
  })
  const pickTemplate = (picked: EventTemplate | null) => {
    setTemplate(picked)
    setEdited({})
    if (!picked) return
    setWithPrevious(false)
    const data = picked.data
    setValue('kind', data.kind, { shouldDirty: true })
    for (const key of ['venue', 'powerNote', 'description', 'note', 'getInTime', 'showTime', 'showEndTime'] as const) setValue(key, data[key], { shouldDirty: true })
    setValue('setting', data.setting, { shouldDirty: true })
    setValue('power', data.power, { shouldDirty: true })
    setValue('powerCount', data.powerCount, { shouldDirty: true })
  }
  const times = current ?? template?.data
  const suggested = defaultProgram(dates, savedDays, { getInTime: times?.getInTime ?? '', showTime: times?.showTime ?? '', showEndTime: times?.showEndTime ?? '' })
  const program = suggested.map((row) => edited[row.day] ?? row)
  const setRow = (row: ProgramRow) => setEdited({ ...edited, [row.day]: row })

  const save = useMutation({
    mutationFn: async (values: EventFormValues) => {
      // Časy eventu (tlač, kalendár, počasie) sa berú z programu.
      const times = dates.length > 0 ? timesFromProgram(program) : { getInTime: values.getInTime, showTime: values.showTime, showEndTime: values.showEndTime }
      // Klient a organizátor sú to isté – klient sa ukladá podľa organizátora (staré eventy si klienta nechajú).
      const id = await saveEvent(companyId, current?.id ?? null, { ...values, ...times, client: values.organizer.trim() || values.client })
      // Dni s časom alebo poznámkou (a tie, čo už boli uložené); bez migrácie 0059 sa preskočí.
      for (const row of program.filter(worthSaving)) await saveDay(companyId, id, row).catch(() => {})
      // Organizátor do Firmy a kontakty a k eventu (bez migrácie 0059 sa preskočí).
      if (partners.isSuccess) await setEventOrganizer(companyId, id, organizerChoice, values).catch(() => {})
      // Z minulého ročníka alebo zo šablóny: technika (celé cases aj jednotlivo) a posádka. Čo sa pridať nedá (napr. predané), sa preskočí.
      const source = withPrevious && previous ? templateFrom(previous) : template?.data
      if (!current && source) await applyTemplate(companyId, id, source)
      return id
    },
    onSuccess: async (id) => {
      // Nový event: adminom, čo si to zapli, odíde e-mail (ak e-maily nie sú nastavené, nič sa nestane).
      if (!current) void notifyNewEvent(id)
      // Celá firma: zmenia sa aj novinky.
      await queryClient.invalidateQueries({ queryKey: eventKeys.list(companyId) })
      void queryClient.invalidateQueries({ queryKey: planKeys.days(companyId, id) })
      void queryClient.invalidateQueries({ queryKey: ['company', companyId, 'news'] })
      navigate(`/events/${id}`, { replace: true })
    },
  })

  return (
    <form onSubmit={handleSubmit((values) => save.mutate(values))} noValidate className="flex flex-col gap-4">
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{tx('Čo to je')}</legend>
        <div className="flex flex-wrap gap-2">
          {EVENT_KINDS.map((option) => (
            <label
              key={option}
              className={cn(
                'inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border px-4 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring',
                kind === option ? 'border-accent bg-accent/10 font-medium' : 'bg-surface hover:bg-muted',
              )}
            >
              <input type="radio" value={option} className="sr-only" {...register('kind')} />
              {option === 'dj' ? <Disc3 className="size-4" aria-hidden /> : <Ticket className="size-4" aria-hidden />}
              {tx(EVENT_KIND_LABELS[option])}
            </label>
          ))}
        </div>
        {kind === 'dj' && (
          <p className="mt-1.5 text-sm text-muted-foreground">{tx('Hranie niekoho z firmy ako DJ. Kto hrá, pridáte po uložení v časti „Kto hrá“. V kalendári má vlastnú farbu.')}</p>
        )}
      </fieldset>
      {!current && (templates.data?.length ?? 0) > 0 && (
        <div className="flex flex-wrap items-end gap-2 rounded-xl border bg-surface p-3">
          <SelectField
            label={tx('Zo šablóny')}
            className="min-w-56 flex-1"
            value={template?.id ?? ''}
            onChange={(changed) => pickTemplate(templates.data?.find((item) => item.id === changed.target.value) ?? null)}
          >
            <option value="">{tx('— bez šablóny —')}</option>
            {templates.data?.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </SelectField>
          {template && (
            <Button
              variant="ghost"
              size="sm"
              disabled={removeTemplate.isPending}
              onClick={() => window.confirm(tf('Zmazať šablónu „{0}“? Eventy z nej ostanú.', template.name)) && removeTemplate.mutate(template.id)}
            >
              {tx('Zmazať šablónu')}
            </Button>
          )}
          {template && (
            <p className="w-full text-sm text-muted-foreground">
              {tf('Po uložení sa pridá technika ({0} položiek) a posádka ({1}). Dátum, názov a klienta doplňte.', template.data.equipment.length, template.data.crew.length)}
            </p>
          )}
        </div>
      )}
      <Field label={kind === 'dj' ? tx('Názov (napr. klub alebo akcia) *') : tx('Názov eventu *')} autoFocus={!current} list="past-event-names" error={errors.name?.message} {...register('name')} />
      <datalist id="past-event-names">
        {pastEventNames(events).map((past) => (
          <option key={past} value={past} />
        ))}
      </datalist>
      {previous && (
        <div className="flex flex-col gap-2 rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="min-w-0">{tx('Vyzerá to ako ďalší ročník akcie')}{' '}<strong>{previous.name}</strong> ({formatDate(previous.startsOn)}
              {previous.venue && `, ${previous.venue}`}{tx('). Posádka vtedy:')}{' '}{previous.crew.length}{tx(', položiek techniky:')}{' '}{previous.equipment.length}.
            </span>
            {(previous.client || previous.venue || previous.note || previous.organizer || previous.description) && (
              <Button variant="outline" size="sm" onClick={copyPrevious}>{tx('Doplniť údaje z minula')}</Button>
            )}
          </div>
          {!current && previous.equipment.length + previous.crew.length > 0 && (
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-0.5 size-4 shrink-0"
                checked={withPrevious}
                onChange={(changed) => {
                  setWithPrevious(changed.target.checked)
                  if (changed.target.checked) setTemplate(null)
                }}
              />
              <span>{tx('Po uložení pridať aj techniku a posádku z minula. Čo sa pridať nedá (napr. predané), sa preskočí.')}</span>
            </label>
          )}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tx('Miesto')} placeholder={tx('napr. Dom kultúry')} error={errors.venue?.message} {...register('venue')} />
        <Field label={tx('Od *')} type="date" error={errors.startsOn?.message} {...register('startsOn')} />
        <Field label={tx('Do *')} type="date" error={errors.endsOn?.message} {...register('endsOn')} />
        <SelectField label={tx('Stav')} error={errors.status?.message} {...register('status')}>
          {EVENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {tx(EVENT_STATUS_LABELS[status])}
            </option>
          ))}
        </SelectField>
      </div>
      {dates.length > 0 && (
        <fieldset className="rounded-xl border p-4">
          <legend className="px-1 text-sm font-medium">{tx('Program po dňoch')}</legend>
          <p className="mb-3 text-sm text-muted-foreground">{tx('Čo sa ktorý deň deje a kedy. Kto ide ktorý deň, nastavíte po uložení pri posádke.')}</p>
          <ul className="flex flex-col gap-3">
            {program.map((row) => (
              <li key={row.day} className="grid grid-cols-2 gap-2 sm:grid-cols-[7rem_9rem_7rem_7rem_1fr] sm:items-center">
                <span className="col-span-2 font-medium capitalize sm:col-span-1">{new Date(`${row.day}T00:00:00`).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'numeric' })}</span>
                <select aria-label={tf('Druh dňa {0}', formatDate(row.day))} className="col-span-2 h-10 rounded-lg border bg-surface px-2 text-sm sm:col-span-1" value={row.kind} onChange={(e) => setRow({ ...row, kind: e.target.value as DayKind })}>
                  {DAY_KINDS.map((kind) => (
                    <option key={kind} value={kind}>{tx(DAY_KIND_LABELS[kind])}</option>
                  ))}
                </select>
                <input type="time" aria-label={tf('Od {0}', formatDate(row.day))} className="h-10 rounded-lg border bg-surface px-2 text-sm" value={row.startsAt} onChange={(e) => setRow({ ...row, startsAt: e.target.value })} />
                <input type="time" aria-label={tf('Do {0}', formatDate(row.day))} className="h-10 rounded-lg border bg-surface px-2 text-sm" value={row.endsAt} onChange={(e) => setRow({ ...row, endsAt: e.target.value })} />
                <input aria-label={tf('Poznámka {0}', formatDate(row.day))} placeholder={tx('poznámka (napr. príchod kamióna)')} maxLength={300} className="col-span-2 h-10 rounded-lg border bg-surface px-2 text-sm sm:col-span-1" value={row.note} onChange={(e) => setRow({ ...row, note: e.target.value })} />
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <fieldset className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
        <legend className="px-1 text-sm font-medium">{tx('Miesto a elektrina')}</legend>
        <SelectField label={tx('Interiér / exteriér')} error={errors.setting?.message} {...register('setting')}>
          <option value="">{tx('— nezadané —')}</option>
          {EVENT_SETTINGS.map((setting) => (
            <option key={setting} value={setting}>
              {tx(SETTING_LABELS[setting])}
            </option>
          ))}
        </SelectField>
        {(setting === 'outdoor' || setting === 'mixed') && (
          <Field
            label={tx('Miesto pre počasie')}
            placeholder={venue ? tf('ak nie {0}', venue) : tx('napr. Mesto')}
            maxLength={120}
            error={errors.weatherPlace?.message}
            {...register('weatherPlace')}
          />
        )}
        <SelectField label={tx('Elektrická prípojka')} error={errors.power?.message} {...register('power')}>
          <option value="">{tx('— ešte nevieme —')}</option>
          {POWER_TYPES.map((power) => (
            <option key={power} value={power}>
              {tx(POWER_LABELS[power])}
            </option>
          ))}
        </SelectField>
        <Field
          label={tx('Počet prípojok')}
          type="number"
          min={1}
          max={50}
          error={errors.powerCount?.message}
          {...register('powerCount', { setValueAs: (value) => (value === '' || value == null ? null : Number(value)) })}
        />
        <Field
          label={tx('Poznámka k elektrine')}
          className="sm:col-span-2"
          placeholder={tx('napr. 30 m od pódia, istič v kotolni, kontakt na elektrikára')}
          maxLength={200}
          error={errors.powerNote?.message}
          {...register('powerNote')}
        />
      </fieldset>

      <OrganizerField
        partners={partners.isSuccess ? partners.data : undefined}
        value={organizerChoice}
        onChange={setOrganizerChoice}
        register={register}
        setValue={setValue}
        errors={errors}
      />

      <TextareaField
        label={tx('Popis eventu')}
        placeholder={tx('Program, pódium, prípojka elektriny, príjazd, parkovanie…')}
        rows={6}
        error={errors.description?.message}
        {...register('description')}
      />
      <TextareaField label={tx('Interná poznámka')} error={errors.note?.message} {...register('note')} />

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">{tx('Uloženie zlyhalo. Skúste to znova.')}</p>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? tx('Ukladám…') : tx('Uložiť')}
        </Button>
        <LinkButton to={current ? `/events/${current.id}` : '/events'} variant="outline">{tx('Zrušiť')}</LinkButton>
      </div>
      {!current && (
        <p className="text-sm text-muted-foreground">{tx('Techniku, posádku, fotky a dokumenty (napr. rider) pridáte po uložení v detaile eventu.')}</p>
      )}
    </form>
  )
}

export function EventFormPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const company = useCompany().active!
  const events = useEvents(company.companyId)
  const current = id ? events.data?.find((event) => event.id === id) : null
  // Pri úprave sa program načíta skôr, než sa formulár ukáže (bez migrácie 0059 prázdny).
  const days = useEventDays(company.companyId, id ?? '')
  const daysReady = !id || days.isSuccess || days.isError

  let body
  if (!can(company, 'events.edit')) {
    body = <ErrorBlock message={tx('Na úpravu eventov nemáte oprávnenie.')} />
  } else if (events.isPending || !daysReady) {
    body = <LoadingBlock />
  } else if (events.isError) {
    body = <ErrorBlock message={tx('Údaje sa nepodarilo načítať.')} onRetry={() => void events.refetch()} />
  } else if (id && !current) {
    body = <ErrorBlock message={tx('Tento event neexistuje alebo k nemu nemáte prístup.')} />
  } else {
    body = <EventForm key={id ?? 'new'} companyId={company.companyId} current={current ?? null} events={events.data} savedDays={days.data ?? []} kind={params.get('kind') === 'dj' ? 'dj' : 'event'} />
  }

  return (
    <>
      <PageHeader title={id ? tx('Úprava eventu') : params.get('kind') === 'dj' ? tx('Nové DJ hranie') : tx('Nový event')} />
      {body}
    </>
  )
}
