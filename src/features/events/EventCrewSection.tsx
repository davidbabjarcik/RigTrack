import { CrewInviteButton } from './CrewInviteButton'
import { DjGearButton } from './DjGearButton'
import { DjPayLine } from './DjPayLine'
import { useCompany } from '@/features/companies/company-context'
import { can } from '@/lib/permissions'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CollapsibleSection } from '@/components/layout/CollapsibleSection'
import { CalendarX, Check, Plus, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { memberName, useMembers } from '@/features/companies/useMembers'
import { addEventCrew, eventKeys, removeEventCrew, setCrewResponse } from './api'
import { DJ_ROLE, previousEdition, type CompanyEvent, type CrewResponse, type EventCrew } from './model'
import { clashes, crewAvailability, type CrewAvailability } from '@/features/staff/model'
import { useCrewBusyElsewhere } from './elsewhere'
import { useStaff } from '@/features/staff/useStaff'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuth } from '@/features/auth/auth-context'
import { tx, tf } from '@/lib/i18n'

const EXTERNAL = 'external'

type Props = { companyId: string; event: CompanyEvent; events: CompanyEvent[]; canEdit: boolean }

/** Posádka eventu: členovia firmy alebo externisti zapísaní menom, každý s úlohou na akcii. */
const RESPONSE_TONES: Record<CrewResponse, string> = {
  pending: 'text-muted-foreground',
  yes: 'text-emerald-700 dark:text-emerald-400',
  no: 'text-destructive',
}

/** Stav potvrdenia účasti; pri mne tlačidlá Môžem / Nemôžem (a prečo). */
function CrewResponseLine({ companyId, person, mine }: { companyId: string; person: EventCrew; mine: boolean }) {
  const queryClient = useQueryClient()
  const [declining, setDeclining] = useState(false)
  const [note, setNote] = useState(person.responseNote)
  const respond = useMutation({
    mutationFn: ({ response, text }: { response: CrewResponse; text: string }) => setCrewResponse(person.id, response, text),
    onSuccess: () => setDeclining(false),
    onSettled: () => queryClient.invalidateQueries({ queryKey: eventKeys.list(companyId) }),
  })
  if (!person.memberId) return null
  const text = person.response === 'yes' ? tx('Potvrdil(a): môže') : person.response === 'no' ? tf('Nemôže{0}', person.responseNote ? `: ${person.responseNote}` : '') : tx('Zatiaľ nepotvrdil(a)')
  return (
    <span className="mt-1 flex flex-col gap-1">
      <span className={cn('text-sm', RESPONSE_TONES[person.response])}>{mine && person.response === 'pending' ? tx('Potvrďte, či môžete prísť:') : text}</span>
      {mine && !declining && (
        <span className="flex flex-wrap gap-2">
          <Button size="sm" variant={person.response === 'yes' ? 'default' : 'outline'} disabled={respond.isPending} onClick={() => respond.mutate({ response: 'yes', text: '' })}>
            <Check className="size-4" aria-hidden />{tx('Môžem')}</Button>
          <Button size="sm" variant={person.response === 'no' ? 'destructive' : 'outline'} disabled={respond.isPending} onClick={() => setDeclining(true)}>
            <X className="size-4" aria-hidden />{tx('Nemôžem')}</Button>
        </span>
      )}
      {mine && declining && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            respond.mutate({ response: 'no', text: note })
          }}
        >
          <Field label={tx('Prečo nemôžete?')} className="min-w-48 flex-1" maxLength={300} autoFocus value={note} onChange={(event) => setNote(event.target.value)} />
          <Button type="submit" size="sm" disabled={respond.isPending || !note.trim()}>{tx('Odoslať')}</Button>
          <Button size="sm" variant="ghost" onClick={() => setDeclining(false)}>{tx('Zrušiť')}</Button>
        </form>
      )}
      {respond.isError && <span className="text-sm text-destructive">{tx('Nepodarilo sa uložiť. Táto časť databázy ešte nie je pripravená – kontaktujte vývojára aplikácie.')}</span>}
    </span>
  )
}

export function EventCrewSection({ companyId, event, events, canEdit }: Props) {
  const userId = useAuth().session?.user.id
  const company = useCompany().active!
  const canPay = can(company, 'payouts.manage')
  const queryClient = useQueryClient()
  const members = useMembers(companyId)
  const staff = useStaff(companyId)
  // Kedy človek z posádky v termíne eventu nemôže (podľa karty v Zamestnancoch).
  const awayDuring = (person: EventCrew) => {
    const card = staff.people.find((candidate) =>
      person.memberId ? candidate.memberId === person.memberId : !candidate.isMember && candidate.name.trim().toLowerCase() === person.name.trim().toLowerCase(),
    )
    return card ? clashes(staff.unavailability, card.staffId, event.startsOn, event.endsOn) : []
  }
  const cardOf = (person: EventCrew) =>
    staff.people.find((candidate) =>
      person.memberId ? candidate.memberId === person.memberId : !candidate.isMember && candidate.name.trim().toLowerCase() === person.name.trim().toLowerCase(),
    )
  const [who, setWho] = useState('')
  const [name, setName] = useState('')
  // Pri DJ hraní sa ľudia pridávajú ako DJ.
  const defaultRole = event.kind === 'dj' ? DJ_ROLE : ''
  const [role, setRole] = useState(defaultRole)
  const refresh = () => queryClient.invalidateQueries({ queryKey: eventKeys.list(companyId) })

  const add = useMutation({
    mutationFn: () =>
      addEventCrew(companyId, event.id, who === EXTERNAL ? { memberId: null, name, role } : { memberId: who, name: '', role }),
    onSuccess: () => {
      setWho('')
      setName('')
      setRole(defaultRole)
    },
    onSettled: refresh,
  })
  const remove = useMutation({ mutationFn: removeEventCrew, onSettled: refresh })
  const again = useMutation({
    mutationFn: (person: EventCrew) => addEventCrew(companyId, event.id, { memberId: person.memberId, name: person.name, role: person.role }),
    onSettled: refresh,
  })

  // Kto bol na minulom ročníku tej istej akcie a tu ešte nie je.
  const previous = previousEdition(events, event)
  const here = new Set(event.crew.map((person) => person.memberId ?? `ext:${person.name.trim().toLowerCase()}`))
  const returning = (previous?.crew ?? []).filter((person) => !here.has(person.memberId ?? `ext:${person.name.trim().toLowerCase()}`))
  const labelOf = (person: EventCrew) => (person.memberId ? memberName(members.data, person.memberId) || tx('Bývalý člen') : person.name)

  const valid = who === EXTERNAL ? name.trim() !== '' : who !== ''
  // Kto z členov, čo ešte nie sú v posádke, v termíne môže, nemôže alebo je na inom evente.
  const range = (from: string, to: string) => (from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`)
  const elsewhere = useCrewBusyElsewhere(companyId, event.startsOn, event.endsOn)
  const availability = new Map<string, CrewAvailability>(
    (members.data ?? []).filter((member) => !here.has(member.userId)).map((member) => [member.userId, crewAvailability(member.userId, staff.people, staff.unavailability, events, event)]),
  )
  const reason = (state: CrewAvailability) =>
    state.state === 'away'
      ? tf('nemôže {0}', state.periods.map((period) => [range(period.startsOn, period.endsOn), period.note].filter(Boolean).join(' – ')).join(', '))
      : state.state === 'busy'
        ? tf('na evente {0}', state.events.map((other) => other.name).join(', '))
        : ''
  const nameOf = (memberId: string) => memberName(members.data, memberId) || tx('člen')
  // V termíne v posádke eventu inej firmy (0091) – firma sa nedozvie kde, len od–do.
  const elsewhereOf = (memberId: string | null) => (memberId ? elsewhere.data?.find((item) => item.memberId === memberId) : undefined)
  const notHere = (elsewhere.data ?? []).filter((item) => availability.has(item.memberId))
  const groups = (['free', 'away', 'busy'] as const).map((state) => ({
    state,
    ids: [...availability].filter(([id, value]) => value.state === state && !(state === 'free' && elsewhereOf(id))).map(([id]) => id),
  }))
  const chosen = who && who !== EXTERNAL ? availability.get(who) : undefined
  function handleSubmit(submit: FormEvent) {
    submit.preventDefault()
    if (valid) add.mutate()
  }

  return (
    <CollapsibleSection id="event.crew" title={<>{event.kind === 'dj' ? tx('Kto hrá (') : tx('Posádka (')}{event.crew.length})</>}>

      {event.crew.length > 0 && (
        <ul className="mb-3 divide-y overflow-hidden rounded-xl border bg-surface">
          {event.crew.map((person) => {
            const label = person.memberId ? memberName(members.data, person.memberId) || tx('Bývalý člen') : person.name
            return (
              <li key={person.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{label}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {[person.role, !person.memberId && 'externista'].filter(Boolean).join(' · ')}
                  </span>
                  <CrewResponseLine companyId={companyId} person={person} mine={person.memberId === userId} />
                  {/* DJ hranie: odmena toho, kto hrá (do Odmien a Zisku z eventov). */}
                  {event.kind === 'dj' && person.memberId && canPay && <DjPayLine companyId={companyId} event={event} memberId={person.memberId} />}
                  {/* Externista bez účtu: termín potvrdí cez odkaz. */}
                  {!person.memberId && canEdit && <CrewInviteButton crewId={person.id} />}
                  {/* DJ hranie: jeho vlastná technika na event jedným ťuknutím. */}
                  {event.kind === 'dj' && canEdit && cardOf(person)?.staffId && <DjGearButton companyId={companyId} event={event} staffId={cardOf(person)!.staffId!} />}
                  {elsewhereOf(person.memberId) && (
                    <span className="mt-0.5 flex items-center gap-1 text-sm text-accent">
                      <CalendarX className="size-4 shrink-0" aria-hidden />{tx('V termíne je v posádke inej firmy (')}{range(elsewhereOf(person.memberId)!.startsOn, elsewhereOf(person.memberId)!.endsOn)})
                    </span>
                  )}
                  {awayDuring(person).map((period) => (
                    <span key={period.id} className="mt-0.5 flex items-center gap-1 text-sm text-destructive">
                      <CalendarX className="size-4 shrink-0" aria-hidden />{tx('V termíne nemôže:')}{' '}{period.startsOn === period.endsOn ? formatDate(period.startsOn) : `${formatDate(period.startsOn)} – ${formatDate(period.endsOn)}`}
                      {period.note && ` (${period.note})`}
                    </span>
                  ))}
                </span>
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={tf('Odobrať z posádky: {0}', label)}
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(person.id)}
                  >
                    <X className="size-4" aria-hidden />
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {canEdit && previous && returning.length > 0 && (
        <div className="mb-3 rounded-xl border border-accent/40 bg-accent/10 p-3">
          <p className="mb-2 text-sm">{tx('Minulý ročník (')}{previous.name}{tx(') robili aj títo ľudia. Kliknutím ich pridáte s rovnakou úlohou.')}</p>
          <div className="flex flex-wrap gap-2">
            {returning.map((person) => (
              <Button key={person.id} variant="outline" size="sm" disabled={again.isPending} onClick={() => again.mutate(person)}>
                <Plus className="size-4" aria-hidden />
                {labelOf(person)}
                {person.role && <span className="font-normal text-muted-foreground">· {person.role}</span>}
              </Button>
            ))}
          </div>
        </div>
      )}

      {canEdit && availability.size > 0 && (
        <div className="mb-3 rounded-xl border bg-surface p-3 text-sm">
          <p className="mb-1 font-medium">{tx('V termíne eventu')}</p>
          {groups.map(
            ({ state, ids }) =>
              ids.length > 0 && (
                <p key={state} className={cn(state === 'free' ? 'text-emerald-700 dark:text-emerald-400' : state === 'away' ? 'text-destructive' : 'text-accent')}>
                  <span className="font-medium">{state === 'free' ? tx('Môžu') : state === 'away' ? tx('Nemôžu') : tx('Na inom evente')} ({ids.length}):</span>{' '}
                  {ids.map((id) => (state === 'free' ? nameOf(id) : `${nameOf(id)} (${reason(availability.get(id)!).replace(/^nemôže |^na evente /, '')})`)).join(', ')}
                </p>
              ),
          )}
          {notHere.length > 0 && (
            <p className="text-accent">
              <span className="font-medium">{tx('V inej firme (')}{notHere.length}):</span> {notHere.map((item) => `${nameOf(item.memberId)} (${range(item.startsOn, item.endsOn)})`).join(', ')}
            </p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">{tx('Kedy nemôžu si každý zapisuje sám v Kalendári („Kedy nemôžem“).')}</p>
        </div>
      )}

      {canEdit ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-xl border bg-surface p-4 sm:flex-row sm:flex-wrap sm:items-end">
          <SelectField label={tx('Kto')} className="sm:w-56" value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">{tx('— vyberte —')}</option>
            {(members.data ?? []).map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.fullName || member.email}
                {availability.get(member.userId)?.state === 'away'
                  ? tx(' – nemôže')
                  : availability.get(member.userId)?.state === 'busy'
                    ? tx(' – na inom evente')
                    : elsewhereOf(member.userId)
                      ? tx(' – v inej firme')
                      : ''}
              </option>
            ))}
            <option value={EXTERNAL}>{tx('Externista (napísať meno)')}</option>
          </SelectField>
          {who === EXTERNAL && (
            <Field label={tx('Meno')} maxLength={80} className="flex-1" value={name} onChange={(e) => setName(e.target.value)} />
          )}
          <Field
            label={tx('Úloha na akcii')}
            placeholder={tx('napr. zvukár, osvetľovač')}
            maxLength={80}
            className="flex-1"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
          <Button type="submit" disabled={add.isPending || !valid}>{tx('Pridať')}</Button>
          {chosen && chosen.state !== 'free' && (
            <p role="status" className="flex items-center gap-1 text-sm text-destructive sm:basis-full">
              <CalendarX className="size-4 shrink-0" aria-hidden />{tx('Pozor,')}{' '}{reason(chosen)}.
            </p>
          )}
        </form>
      ) : (
        event.crew.length === 0 && (
          <p className="rounded-xl border border-dashed bg-surface px-6 py-8 text-center text-sm text-muted-foreground">{tx('Posádka zatiaľ nie je určená.')}</p>
        )
      )}

      {(add.isError || remove.isError || again.isError) && (
        <p role="alert" className="mt-2 text-sm text-destructive">{tx('Zmena sa nepodarila.')}</p>
      )}
    </CollapsibleSection>
  )
}
