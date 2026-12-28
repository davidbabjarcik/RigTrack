import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CalendarPlus, Check, Copy, FileSignature, Link2, Link2Off, Receipt } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, LinkButton } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { addEventEquipment, eventKeys, saveEvent, setEventEquipmentQuantity } from '@/features/events/api'
import { addHiredGear } from '@/features/events/hired'
import { usePartners } from '@/features/partners/api'
import { formatDate, todayIso } from '@/lib/format'
import { offerKeys, saveOffer, shareOffer, sharedOfferUrl, unshareOffer, useOffer, type OfferFields } from './api'
import { pricedLines } from './model'
import { tx, tf } from '@/lib/i18n'

/** Pri uloženej ponuke: odkaz pre klienta (potvrdí / odmietne) a vytvorenie eventu z ponuky aj s technikou. */
export function OfferActions({ companyId, id, draft, canEdit }: { companyId: string; id: string; draft: OfferFields; canEdit: boolean }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const offer = useOffer(companyId, id)
  const partners = usePartners(companyId)
  const [copied, setCopied] = useState(false)
  const [eventForm, setEventForm] = useState<{ startsOn: string; endsOn: string } | null>(null)
  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: offerKeys.detail(companyId, id) }), queryClient.invalidateQueries({ queryKey: offerKeys.list(companyId) })])
  const share = useMutation({ mutationFn: () => shareOffer(id), onSettled: refresh })
  const unshare = useMutation({ mutationFn: () => unshareOffer(id), onSettled: refresh })
  const createEvent = useMutation({
    mutationFn: async (dates: { startsOn: string; endsOn: string }) => {
      const eventId = await saveEvent(companyId, null, {
        name: draft.title.trim() || 'Event z ponuky',
        client: draft.client.name.slice(0, 120),
        venue: draft.place,
        startsOn: dates.startsOn,
        endsOn: dates.endsOn,
        status: draft.status === 'accepted' ? 'confirmed' : 'planned',
        note: draft.number ? tf('Z cenovej ponuky č. {0}', draft.number) : 'Z cenovej ponuky',
        organizer: draft.client.name.slice(0, 120),
        organizerPerson: draft.client.contact.slice(0, 120),
        organizerPhone: '',
        organizerEmail: '',
        description: '',
        getInTime: '',
        showTime: '',
        showEndTime: '',
        setting: '',
        power: '',
        powerCount: null,
        powerNote: '',
        weatherPlace: '',
        kind: 'event',
      })
      // Technika z riadkov ceny (zo skladu) ide rovno na event.
      const gear = new Map<string, number>()
      const lines = pricedLines(draft.sections)
      for (const line of lines) if (line.equipmentId && line.quantity > 0) gear.set(line.equipmentId, (gear.get(line.equipmentId) ?? 0) + line.quantity)
      for (const [equipmentId, quantity] of gear) {
        await addEventEquipment(companyId, eventId, equipmentId)
        if (quantity > 1) await setEventEquipmentQuantity(eventId, equipmentId, quantity)
      }
      for (const line of lines) {
        const from = draft.hired[line.id]
        const quantity = Math.min(10000, Math.round(line.quantity))
        if (from && quantity > 0 && line.label.trim()) await addHiredGear(companyId, eventId, { partnerId: partners.data?.some((item) => item.id === from.partnerId) ? from.partnerId : null, supplier: from.supplier, name: line.label.trim().slice(0, 120), quantity, note: '' })
      }
      await saveOffer(companyId, id, { ...draft, eventId })
      return eventId
    },
    onSuccess: async (eventId) => {
      await Promise.all([refresh(), queryClient.invalidateQueries({ queryKey: eventKeys.list(companyId) })])
      navigate(`/events/${eventId}`)
    },
  })

  const data = offer.data
  const url = data?.shareToken ? sharedOfferUrl(data.shareToken) : ''

  return (
    <section className="flex flex-col gap-3 rounded-xl border bg-surface p-4" aria-label={tx('Odoslanie a event')}>
      {data?.respondedAt && (
        <p className={`rounded-lg p-3 text-sm ${data.status === 'accepted' ? 'bg-emerald-500/15' : 'bg-destructive/10'}`}>{tx('Klient ponuku')}{' '}{data.status === 'accepted' ? 'potvrdil' : 'odmietol'} {formatDate(data.respondedAt.slice(0, 10))}.
          {data.responseNote && tf(' Poznámka: {0}', data.responseNote)}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {url ? (
          <>
            <input aria-label={tx('Odkaz pre klienta')} readOnly className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-2 text-sm" value={url} onFocus={(e) => e.target.select()} />
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void navigator.clipboard.writeText(url).then(() => {
                  setCopied(true)
                  window.setTimeout(() => setCopied(false), 1500)
                })
              }}
            >
              {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              {copied ? tx('Skopírované') : tx('Kopírovať')}
            </Button>
            {canEdit && (
              <Button size="sm" variant="ghost" disabled={unshare.isPending} onClick={() => window.confirm(tx('Zrušiť odkaz? Klient ponuku cez neho už neotvorí.')) && unshare.mutate()}>
                <Link2Off className="size-4" aria-hidden />{tx('Zrušiť odkaz')}</Button>
            )}
          </>
        ) : (
          canEdit && (
            <Button size="sm" variant="outline" disabled={share.isPending} onClick={() => share.mutate()}>
              <Link2 className="size-4" aria-hidden />{tx('Odkaz pre klienta')}</Button>
          )
        )}
        {/* Prijatá ponuka k eventu: zmluva s cenou z ponuky a údajmi klienta. */}
        {draft.eventId && (draft.status === 'accepted' || data?.status === 'accepted') && (
          <LinkButton to={`/events/${draft.eventId}/contract`} size="sm">
            <FileSignature className="size-4" aria-hidden />{tx('Pripraviť zmluvu')}</LinkButton>
        )}
        {/* Prijatá ponuka: zálohová a konečná faktúra s cenou a údajmi z ponuky. */}
        {canEdit && (draft.status === 'accepted' || data?.status === 'accepted') && (
          <>
            <LinkButton to={`/invoices/new?offer=${id}&kind=advance`} size="sm" variant="outline">
              <Receipt className="size-4" aria-hidden />{tx('Zálohová faktúra')}</LinkButton>
            <LinkButton to={`/invoices/new?offer=${id}&kind=final`} size="sm" variant="outline">
              <Receipt className="size-4" aria-hidden />{tx('Faktúra')}</LinkButton>
          </>
        )}
        {canEdit && !draft.eventId && !eventForm && (
          <Button size="sm" variant="outline" onClick={() => setEventForm({ startsOn: todayIso(), endsOn: todayIso() })}>
            <CalendarPlus className="size-4" aria-hidden />{tx('Vytvoriť event z ponuky')}</Button>
        )}
      </div>
      {!url && canEdit && <p className="text-xs text-muted-foreground">{tx('Klient si cez odkaz ponuku pozrie bez prihlásenia a potvrdí ju alebo odmietne; príde vám upozornenie.')}</p>}
      {eventForm && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
          <Field label={tx('Od')} type="date" value={eventForm.startsOn} onChange={(e) => setEventForm({ startsOn: e.target.value, endsOn: e.target.value > eventForm.endsOn ? e.target.value : eventForm.endsOn })} />
          <Field label={tx('Do')} type="date" min={eventForm.startsOn} value={eventForm.endsOn} onChange={(e) => setEventForm({ ...eventForm, endsOn: e.target.value })} />
          <Button size="sm" disabled={createEvent.isPending || !eventForm.startsOn} onClick={() => createEvent.mutate(eventForm)}>
            {createEvent.isPending ? tx('Vytváram…') : tx('Vytvoriť event')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setEventForm(null)}>{tx('Zrušiť')}</Button>
          <p className="w-full text-xs text-muted-foreground">{tx('Event dostane názov, miesto a klienta z ponuky; technika v cenách (zo skladu aj od iných firiem) sa pridá na event.')}</p>
        </div>
      )}
      {(share.isError || unshare.isError || createEvent.isError) && <p className="text-sm text-destructive">{tx('Nepodarilo sa. Táto časť databázy ešte nemusí byť pripravená (migrácia 0097).')}</p>}
    </section>
  )
}
