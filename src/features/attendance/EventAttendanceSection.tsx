import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { CollapsibleSection } from '@/components/layout/CollapsibleSection'
import { Button } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { useAuth } from '@/features/auth/auth-context'
import { useCompanyProfile } from '@/features/companies/profile'
import { memberName, useMembers } from '@/features/companies/useMembers'
import type { CompanyEvent } from '@/features/events/model'
import { fetchPlace, fetchTravel, planKeys } from '@/features/events/planApi'
import { formatDate } from '@/lib/format'
import { attendanceKeys, correctAttendance, deleteAttendance, deleteMeeting, saveMeeting, useEventAttendance, useMeetings } from './api'
import {
  attendanceEnabled,
  currentMeeting,
  formatDistance,
  formatMinutes,
  isoToLocal,
  localToIso,
  PAUSE_LABELS,
  PLACE_KIND_LABELS,
  PLACE_KINDS,
  timeOf,
  workedMinutes,
  type PlaceKind,
} from './model'
import { CorrectForm } from './CorrectForm'
import { MyAttendanceCard } from './MyAttendanceCard'
import { tx, tf } from '@/lib/i18n'

type Props = { companyId: string; event: CompanyEvent; canEdit: boolean }

/** Stretávky eventu (kde a kedy) a dochádzka posádky. */
export function EventAttendanceSection({ companyId, event, canEdit }: Props) {
  const userId = useAuth().session?.user.id
  const queryClient = useQueryClient()
  const meetings = useMeetings(companyId, event.id)
  const attendance = useEventAttendance(companyId, event.id)
  const members = useMembers(companyId)
  const profile = useCompanyProfile(companyId)
  const place = useQuery({ queryKey: planKeys.place(companyId, event.id), queryFn: () => fetchPlace(companyId, event.id), retry: false, enabled: canEdit })
  const travel = useQuery({ queryKey: planKeys.travel(companyId, event.id), queryFn: () => fetchTravel(companyId, event.id), retry: false, enabled: canEdit })
  const [now] = useState(() => Date.now())
  const [enabled] = useState(attendanceEnabled)
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState({ date: event.startsOn, time: '', placeKind: 'company' as PlaceKind, address: '', radius: '300', note: '' })
  const [notFound, setNotFound] = useState(false)
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: attendanceKeys.meetings(companyId, event.id) })
    void queryClient.invalidateQueries({ queryKey: attendanceKeys.ofEvent(companyId, event.id) })
    void queryClient.invalidateQueries({ queryKey: attendanceKeys.mine(companyId) })
  }

  // Adresa sa predvyplní podľa zvoleného miesta; dá sa prepísať.
  const suggested = (kind: PlaceKind, date: string) =>
    kind === 'company'
      ? (profile.data?.warehouseAddress || profile.data?.address || '')
      : kind === 'event'
        ? (place.data?.address || event.venue || '')
        : kind === 'hotel'
          ? (travel.data?.find((day) => day.date === date && day.stayPlace)?.stayPlace ?? travel.data?.find((day) => day.stayPlace)?.stayPlace ?? '')
          : ''
  const address = form.address || suggested(form.placeKind, form.date)

  const add = useMutation({
    mutationFn: () =>
      saveMeeting(companyId, event.id, {
        meetAt: localToIso(form.date, form.time),
        placeKind: form.placeKind,
        address,
        radiusM: Math.max(50, Math.min(5000, Number(form.radius) || 300)),
        note: form.note,
      }),
    onSuccess: (found) => {
      setNotFound(!found)
      setForm((current) => ({ ...current, time: '', address: '', note: '' }))
    },
    onSettled: refresh,
  })
  const removeMeeting = useMutation({ mutationFn: deleteMeeting, onSettled: refresh })
  const correct = useMutation({
    mutationFn: ({ id, fields }: { id: string; fields: Parameters<typeof correctAttendance>[1] }) => correctAttendance(id, fields),
    onSuccess: () => setEditing(null),
    onSettled: refresh,
  })
  const removeAttendance = useMutation({ mutationFn: deleteAttendance, onSettled: refresh })

  if (meetings.isError) {
    return canEdit ? (
      <CollapsibleSection id="event.attendance" title={tx('Stretávka a dochádzka')}>
        <p className="rounded-xl border bg-surface p-4 text-sm text-muted-foreground">{tx('Táto časť databázy ešte nie je pripravená – kontaktujte vývojára aplikácie.')}</p>
      </CollapsibleSection>
    ) : null
  }
  const list = meetings.data ?? []
  const records = attendance.data ?? []
  const crew = event.crew.some((person) => person.memberId === userId && person.response !== 'no')
  const myOpen = records.find((item) => item.userId === userId && !item.endedAt) ?? null
  const meetingNow = currentMeeting(list, now)
  const showMine = enabled && crew && (myOpen || meetingNow)
  if (!canEdit && list.length === 0 && !showMine) return null

  return (
    <CollapsibleSection id="event.attendance" title={<>{tx('Stretávka a dochádzka (')}{list.length})</>}>
      {showMine && (
        <div className="mb-3">
          <MyAttendanceCard companyId={companyId} event={event} meeting={meetingNow} open={myOpen} />
        </div>
      )}
      {crew && !enabled && list.length > 0 && (
        <p className="mb-3 text-sm text-muted-foreground">{tx('Dochádzku podľa polohy si môžete zapnúť v Nastaveniach → Účet.')}</p>
      )}

      {list.length > 0 && (
        <ul className="mb-3 divide-y overflow-hidden rounded-xl border bg-surface">
          {list.map((meeting) => (
            <li key={meeting.id} className="flex items-start gap-3 px-4 py-3">
              <span className="min-w-0 flex-1 text-sm">
                <span className="block font-medium">
                  {formatDate(isoToLocal(meeting.meetAt).date)} o {timeOf(meeting.meetAt)} · {tx(PLACE_KIND_LABELS[meeting.placeKind])}
                </span>
                <span className="block text-muted-foreground">
                  {[meeting.address, meeting.lat === null && meeting.address && tx('bez polohy na mape'), tf('polomer {0}', formatDistance(meeting.radiusM)), meeting.note].filter(Boolean).join(' · ')}
                </span>
              </span>
              {canEdit && (
                <Button variant="ghost" size="sm" aria-label={tx('Zmazať stretávku')} disabled={removeMeeting.isPending} onClick={() => window.confirm(tx('Zmazať stretávku?')) && removeMeeting.mutate(meeting.id)}>
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {canEdit && (
        <form
          className="mb-3 grid gap-3 rounded-xl border bg-surface p-4 sm:grid-cols-2"
          onSubmit={(submit) => {
            submit.preventDefault()
            if (form.date && form.time) add.mutate()
          }}
        >
          <Field label={tx('Dátum stretávky')} type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <Field label={tx('Čas')} type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          <SelectField label={tx('Kde')} value={form.placeKind} onChange={(e) => setForm({ ...form, placeKind: e.target.value as PlaceKind, address: '' })}>
            {PLACE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {tx(PLACE_KIND_LABELS[kind])}
              </option>
            ))}
          </SelectField>
          <Field label={tx('Adresa')} maxLength={200} placeholder={tx('ulica, mesto')} value={address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <Field label={tx('Polomer (m)')} type="number" inputMode="numeric" min={50} max={5000} value={form.radius} onChange={(e) => setForm({ ...form, radius: e.target.value })} />
          <Field label={tx('Poznámka (nepovinné)')} maxLength={200} placeholder={tx('napr. pri bráne č. 2')} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          <div className="sm:col-span-2">
            <Button type="submit" disabled={add.isPending || !form.date || !form.time || !address.trim()}>
              {add.isPending ? tx('Hľadám adresu na mape…') : tx('Pridať stretávku')}
            </Button>
            {notFound && <p className="mt-2 text-sm text-accent">{tx('Adresu sa nepodarilo nájsť na mape – príchod sa nebude overovať polohou. Skúste ju napísať presnejšie (ulica, mesto).')}</p>}
            {add.isError && <p className="mt-2 text-sm text-destructive">{tx('Stretávku sa nepodarilo uložiť.')}</p>}
          </div>
        </form>
      )}

      {canEdit && records.length > 0 && (
        <>
          <h3 className="mb-2 text-sm font-medium text-muted-foreground">{tx('Dochádzka posádky')}</h3>
          <ul className="divide-y overflow-hidden rounded-xl border bg-surface text-sm">
            {records.map((item) => (
              <li key={item.id} className="px-4 py-3">
                <div className="flex items-start gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{memberName(members.data, item.userId) || tx('člen')}</span>
                    <span className="block text-muted-foreground">
                      {formatDate(isoToLocal(item.startedAt).date)} {timeOf(item.startedAt)} – {item.endedAt ? timeOf(item.endedAt) : 'pracuje'}
                      {' · '}
                      {formatMinutes(workedMinutes(item, now))}
                      {item.breakMinutes > 0 && tf(' · prestávky {0} min', item.breakMinutes)}
                      {item.waitMinutes > 0 && tf(' · čakanie {0} min', item.waitMinutes)}
                    </span>
                    <span className="block text-muted-foreground">
                      {[
                        item.verified ? tf('overené polohou{0}', item.distanceM !== null ? ` (${formatDistance(item.distanceM)})` : '') : tx('bez overenia polohou'),
                        item.pausedAt && tf('{0} od {1}', tx(PAUSE_LABELS[item.pauseKind ?? 'break']), timeOf(item.pausedAt)),
                        item.editedByName && tf('opravil(a) {0}', item.editedByName),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <Button variant="ghost" size="sm" aria-label={tx('Opraviť časy')} onClick={() => setEditing(editing === item.id ? null : item.id)}>
                    <Pencil className="size-4" aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={tx('Zmazať záznam dochádzky')}
                    disabled={removeAttendance.isPending}
                    onClick={() => window.confirm(tx('Zmazať záznam dochádzky? Zápis vo výkaze času ostane.')) && removeAttendance.mutate(item.id)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </div>
                {editing === item.id && (
                  <CorrectForm attendance={item} saving={correct.isPending} onCancel={() => setEditing(null)} onSave={(fields) => correct.mutate({ id: item.id, fields })} />
                )}
              </li>
            ))}
          </ul>
          {correct.isError && <p className="mt-2 text-sm text-destructive">{tx('Opravu sa nepodarilo uložiť.')}</p>}
        </>
      )}
    </CollapsibleSection>
  )
}
