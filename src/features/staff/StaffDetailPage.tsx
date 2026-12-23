import { Availability } from './Availability'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CollapsibleSection } from '@/components/layout/CollapsibleSection'
import { ArrowLeft, Mail, Phone, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { AddToContactsButton } from '@/components/share/ShareButtons'
import { Button } from '@/components/ui/button'
import { Field, TextareaField } from '@/components/ui/field'
import { useAuth } from '@/features/auth/auth-context'
import { useCompany } from '@/features/companies/company-context'
import { discardPhotoFile } from '@/features/equipment/photo'
import { PhotoBlock } from '@/features/equipment/PhotoBlock'
import { useEvents } from '@/features/events/useEvents'
import { formatDate, todayIso } from '@/lib/format'
import { can } from '@/lib/permissions'
import { StaffCertificates } from './StaffCertificates'
import { StaffDjSection } from './StaffDjSection'
import { StaffCaseChecks } from './StaffCaseChecks'
import { ROLE_LABELS } from '@/lib/roles'
import { useMembers } from '@/features/companies/useMembers'
import { clearStaffPhoto, deleteStaff, saveStaff, setStaffPhoto, staffKeys, type StaffFields } from './api'
import { LICENCES, upcomingEvents, type Person } from './model'
import { SkillChips, SkillsField } from './SkillsField'
import { NameDayField } from './NameDayField'
import { formatNameDay } from './celebrations'
import { cn } from '@/lib/utils'
import { SocialLinks } from './SocialLinks'
import { StaffDevices, StaffOverview, StaffOwnGear, StaffPastEvents } from './StaffExtras'
import { useStaff } from './useStaff'
import { StaffDrives } from '@/features/drives/StaffDrives'
import { tx, tf } from '@/lib/i18n'

function Details({ companyId, person, canEdit }: { companyId: string; person: Person; canEdit: boolean }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [fields, setFields] = useState<StaffFields>({
    name: person.isMember ? '' : person.name,
    position: person.position,
    phone: person.phone,
    email: person.email,
    skills: person.skills,
    note: person.note,
    active: person.active,
    birthDate: person.birthDate ?? '',
    nameDay: person.nameDay,
    licences: person.licences,
    ...(person.isMember && person.staffId ? { syncProfile: person.syncProfile } : {}),
  })
  const set = (patch: Partial<StaffFields>) => setFields((current) => ({ ...current, ...patch }))
  // Kým karta berie údaje z osobného profilu, tieto polia sa tu neupravujú.
  const synced = Boolean(person.isMember && person.staffId && fields.syncProfile)
  const refresh = () => queryClient.invalidateQueries({ queryKey: staffKeys.list(companyId) })
  const save = useMutation({
    mutationFn: () => saveStaff(companyId, person.staffId, person.memberId, fields),
    onSuccess: async (id) => {
      await refresh()
      if (!person.staffId) navigate(`/staff/${id}`, { replace: true })
    },
  })
  function submit(event: FormEvent) {
    event.preventDefault()
    save.mutate()
  }

  if (!canEdit) {
    const rows: [string, string][] = [
      [tx('Pozícia'), person.position],
      ['Narodeniny', person.birthDate ? formatDate(person.birthDate) : ''],
      ['Meniny', formatNameDay(person.nameDay)],
      [tx('Vodičák'), person.licences.join(', ')],
      [tx('Poznámka'), person.note],
    ]
    return (
      <dl className="flex flex-col gap-3 rounded-xl border bg-surface p-4">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
        {person.skills && (
          <div>
            <dt className="text-sm text-muted-foreground">{tx('Zručnosti')}</dt>
            <dd className="mt-1">
              <SkillChips value={person.skills} />
            </dd>
          </div>
        )}
        {rows.every(([, value]) => !value) && !person.skills && <p className="text-sm text-muted-foreground">{tx('Zatiaľ bez ďalších údajov.')}</p>}
      </dl>
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border bg-surface p-4">
      {!person.isMember && <Field label={tx('Meno *')} maxLength={120} value={fields.name} onChange={(event) => set({ name: event.target.value })} />}
      {person.isMember && person.staffId && (
        <label className="flex items-start gap-2 rounded-lg border border-accent/40 bg-accent/10 p-3 text-sm">
          <input type="checkbox" className="mt-0.5 size-4" checked={fields.syncProfile ?? false} onChange={(event) => set({ syncProfile: event.target.checked })} />
          <span>{tx('Brať údaje z osobného profilu')}<span className="block text-xs text-muted-foreground">{tx('Telefón, e-mail, narodeniny, meniny, vodičák, zručnosti a sociálne siete si človek zadá raz pre všetky firmy (Vyberte firmu → Môj profil).')}{fields.syncProfile ? tx(' Tu sa preto nedajú meniť – vypnite, ak ich chcete v tejto firme upraviť inak.') : tx(' Vypnuté: v tejto firme sa upravujú tu.')}
            </span>
          </span>
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={tx('Pozícia')} placeholder={tx('napr. Osvetľovač, Zvukár, Stagehand')} maxLength={80} value={fields.position} onChange={(event) => set({ position: event.target.value })} />
        <Field label={tx('Telefón')} type="tel" maxLength={40} disabled={synced} value={fields.phone} onChange={(event) => set({ phone: event.target.value })} />
        <Field label={tx('E-mail na kontakt')} type="email" maxLength={120} disabled={synced} value={fields.email} onChange={(event) => set({ email: event.target.value })} />
        <label className="flex items-center gap-2 self-end pb-3 text-sm">
          <input type="checkbox" className="size-4" checked={fields.active} onChange={(event) => set({ active: event.target.checked })} />{tx('Aktívny v tíme')}</label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={tx('Dátum narodenia')} type="date" disabled={synced} value={fields.birthDate ?? ''} onChange={(event) => set({ birthDate: event.target.value })} />
        {synced ? (
          <Field label={tx('Meniny')} disabled value={formatNameDay(fields.nameDay ?? '')} onChange={() => {}} />
        ) : (
          <NameDayField value={fields.nameDay ?? ''} onChange={(nameDay) => set({ nameDay })} />
        )}
      </div>
      <fieldset>
        <legend className="mb-1 text-sm font-medium">{tx('Vodičský preukaz')}</legend>
        <div className="flex flex-wrap gap-1.5">
          {LICENCES.map((licence) => {
            const on = (fields.licences ?? []).includes(licence)
            return (
              <button
                key={licence}
                type="button"
                aria-pressed={on}
                disabled={synced}
                onClick={() => set({ licences: on ? (fields.licences ?? []).filter((item) => item !== licence) : [...(fields.licences ?? []), licence] })}
                className={cn('h-9 min-w-11 rounded-lg border px-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60', on ? 'bg-primary text-primary-foreground' : 'bg-surface enabled:hover:bg-muted')}
              >
                {licence}
              </button>
            )
          })}
        </div>
      </fieldset>
      <SkillsField value={fields.skills} disabled={synced} onChange={(skills) => set({ skills })} />
      <TextareaField label={tx('Poznámka')} rows={2} maxLength={1000} value={fields.note} onChange={(event) => set({ note: event.target.value })} />
      {save.isError && (
        <p role="alert" className="text-sm text-destructive">{tx('Uloženie zlyhalo.')}</p>
      )}
      {save.isSuccess && <p role="status" className="text-sm text-muted-foreground">{tx('Uložené.')}</p>}
      <Button type="submit" className="self-start" disabled={save.isPending || (!person.isMember && !fields.name.trim())}>
        {save.isPending ? tx('Ukladám…') : tx('Uložiť')}
      </Button>
    </form>
  )
}

/** Detail človeka z tímu: fotka, kontakt, údaje, kedy nemôže a na ktorých eventoch je. */
export function StaffDetailPage() {
  const { key = '' } = useParams()
  const company = useCompany().active!
  const companyId = company.companyId
  const userId = useAuth().session!.user.id
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const staff = useStaff(companyId)
  const members = useMembers(companyId)
  const events = useEvents(companyId)
  const remove = useMutation({
    mutationFn: (staffId: string) => deleteStaff(companyId, staffId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: staffKeys.list(companyId) })
      navigate('/staff', { replace: true })
    },
  })

  const back = (
    <Link to="/staff" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden />{tx('Zamestnanci')}</Link>
  )
  if (staff.isPending) return <LoadingBlock />
  const person = staff.people.find((candidate) => candidate.key === key || (candidate.memberId && `m-${candidate.memberId}` === key))
  if (!person) {
    return (
      <>
        {back}
        <ErrorBlock message={tx('Tento človek v tíme nie je alebo k nemu nemáte prístup.')} />
      </>
    )
  }
  const canManage = can(company, 'staff.manage')
  const canEdit = canManage || person.memberId === userId
  const role = members.data?.find((member) => member.userId === person.memberId)?.role
  const assigned = upcomingEvents(events.data ?? [], person.memberId, todayIso())

  return (
    <>
      {back}
      <header className="mb-6 flex flex-wrap items-start gap-4">
        <div className="w-40 shrink-0">
          {person.staffId ? (
            <PhotoBlock
              queryKey={[...staffKeys.list(companyId), person.staffId]}
              name={person.name}
              photoPath={person.photoPath}
              canEdit={canEdit}
              onUpload={async (file) => {
                await setStaffPhoto(companyId, person.staffId!, file)
                if (person.photoPath) await discardPhotoFile(person.photoPath).catch(() => {})
              }}
              onRemove={async () => {
                await clearStaffPhoto(companyId, person.staffId!)
                if (person.photoPath) await discardPhotoFile(person.photoPath).catch(() => {})
              }}
              onChanged={() => queryClient.invalidateQueries({ queryKey: staffKeys.list(companyId) })}
            />
          ) : (
            canEdit && <p className="text-xs text-muted-foreground">{tx('Fotku pridáte po prvom uložení údajov.')}</p>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{person.name}</h1>
          <p className="mt-1 text-muted-foreground">
            {[person.position, role && tx(ROLE_LABELS[role]), !person.isMember && tx('brigádnik bez účtu'), !person.active && tx('neaktívny')].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-2 flex flex-col gap-1 text-sm">
            {person.phone && (
              <a href={`tel:${person.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-2 text-accent hover:underline">
                <Phone className="size-4" aria-hidden />
                {person.phone}
              </a>
            )}
            {(person.email || person.accountEmail) && (
              <a href={`mailto:${person.email || person.accountEmail}`} className="inline-flex items-center gap-2 text-accent hover:underline">
                <Mail className="size-4" aria-hidden />
                {person.email || person.accountEmail}
              </a>
            )}
            <AddToContactsButton
              className="mt-1 self-start"
              contact={{ name: person.name, title: person.position, phone: person.phone, email: person.email || person.accountEmail, note: person.skills }}
            />
          </div>
        </div>
        {canManage && person.staffId && !person.isMember && (
          <Button
            variant="destructive"
            size="sm"
            disabled={remove.isPending}
            onClick={() => {
              if (window.confirm(tf('Odstrániť {0} zo zoznamu?', person.name))) remove.mutate(person.staffId!)
            }}
          >
            <Trash2 className="size-4" aria-hidden />{tx('Odstrániť')}</Button>
        )}
      </header>

      <div className="mb-6">
        <Details key={person.staffId ?? person.key} companyId={companyId} person={person} canEdit={canEdit} />
      </div>

      <Availability companyId={companyId} person={person} canEdit={canEdit} />

      {person.staffId && <StaffCertificates companyId={companyId} staffId={person.staffId} canEdit={canEdit} />}

      <StaffDjSection companyId={companyId} person={person} />
      {person.memberId && can(company, 'cases.view') && <StaffCaseChecks companyId={companyId} memberId={person.memberId} />}

      {person.memberId && (
        <CollapsibleSection id="staff.events" title={tx('Najbližšie eventy')}>
          {assigned.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tx('Zatiaľ nie je v posádke žiadneho nadchádzajúceho eventu.')}</p>
          ) : (
            <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
              {assigned.map((event) => (
                <li key={event.id}>
                  <Link to={`/events/${event.id}`} className="flex items-center justify-between gap-3 px-4 py-2 hover:bg-muted">
                    <span className="min-w-0 truncate font-medium">{event.name}</span>
                    <span className="shrink-0 text-sm text-muted-foreground">
                      {formatDate(event.startsOn)}
                      {event.crew.find((crew) => crew.memberId === person.memberId)?.role && ` · ${event.crew.find((crew) => crew.memberId === person.memberId)!.role}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CollapsibleSection>
      )}

      {person.staffId && <SocialLinks companyId={companyId} staffId={person.staffId} canEdit={canEdit} fromProfile={person.isMember && person.syncProfile} />}
      <StaffOverview companyId={companyId} person={person} events={events.data ?? []} userId={userId} />
      <StaffPastEvents person={person} events={events.data ?? []} />
      <StaffDrives companyId={companyId} person={person} events={events.data ?? []} />
      <StaffDevices companyId={companyId} person={person} userId={userId} />
      <StaffOwnGear companyId={companyId} person={person} />
    </>
  )
}
