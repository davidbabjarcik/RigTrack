import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Copy, Link2, Mail, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/format'
import { tf, tx } from '@/lib/i18n'
import type { CompanyEvent } from './model'
import { contactHref, createEventRating, deleteEventRating, fetchEventRatings, fetchRatingPrivate, ratingKeys, ratingLink } from './ratingApi'

const starsText = (stars: number | null) => '★'.repeat(stars ?? 0) + '☆'.repeat(5 - (stars ?? 0))

/**
 * Po evente: požiadať klienta o hodnotenie (odkaz na skopírovanie alebo e-mail organizátorovi) a jeho hodnotenie,
 * keď príde. Odkaz a kontakt klienta vidí len ten, kto upravuje eventy; hodnotenie zmaže len admin. Text klienta
 * firma prepísať nevie – upraví ho len klient cez svoj odkaz.
 */
export function EventRatingCard({ companyId, event, canEdit, isAdmin }: { companyId: string; event: CompanyEvent; canEdit: boolean; isAdmin: boolean }) {
  const queryClient = useQueryClient()
  const ratings = useQuery({ queryKey: ratingKeys.list(companyId), queryFn: () => fetchEventRatings(companyId), retry: false })
  const rating = ratings.data?.find((item) => item.eventId === event.id)
  const secret = useQuery({ queryKey: ratingKeys.private(companyId, event.id), queryFn: () => fetchRatingPrivate(event.id), enabled: canEdit && Boolean(rating), retry: false })
  const [copied, setCopied] = useState<'link' | 'text' | null>(null)
  const create = useMutation({ mutationFn: () => createEventRating(event.id), onSettled: () => queryClient.invalidateQueries({ queryKey: ratingKeys.list(companyId) }) })
  const remove = useMutation({
    mutationFn: () => deleteEventRating(event.id),
    onSuccess: () => {
      // Zmazaním zanikol aj odkaz – starý sa už nesmie ponúknuť.
      create.reset()
      queryClient.removeQueries({ queryKey: ratingKeys.private(companyId, event.id) })
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ratingKeys.list(companyId) }),
  })
  const copy = (what: 'link' | 'text', value: string) =>
    void navigator.clipboard.writeText(value).then(() => {
      setCopied(what)
      window.setTimeout(() => setCopied(null), 1500)
    })
  if (ratings.isError || ratings.isPending) return null
  const token = (rating ? secret.data?.token : undefined) ?? create.data

  if (rating?.ratedAt) {
    const contact = secret.data?.contact ?? ''
    const href = contactHref(contact)
    const author = [rating.authorName, rating.authorCompany].filter(Boolean).join(', ')
    return (
      <section className="mb-4 rounded-xl border bg-surface p-4" aria-label={tx('Hodnotenie od klienta')}>
        <p className="flex flex-wrap items-center gap-2 font-medium">
          <Star className="size-4 fill-amber-400 text-amber-500" aria-hidden />
          {tx('Hodnotenie od klienta:')} <span className="text-amber-600">{starsText(rating.stars)}</span>
          <span className="text-sm font-normal text-muted-foreground">{formatDate(rating.ratedAt.slice(0, 10))}</span>
          {rating.editedAt && <span className="text-sm font-normal text-muted-foreground">{tf('(upravené {0})', formatDate(rating.editedAt.slice(0, 10)))}</span>}
        </p>
        {(author || contact) && (
          <p className="mt-1 flex flex-wrap gap-x-3 text-sm break-words">
            {author && <span>{author}</span>}
            {contact && (href ? <a href={href} className="text-accent hover:underline">{contact}</a> : <span>{contact}</span>)}
          </p>
        )}
        {rating.comment && <p className="mt-1 text-sm break-words whitespace-pre-wrap">{rating.comment}</p>}
        <div className="mt-3 flex flex-wrap gap-2 print:hidden">
          <Button size="sm" variant="outline" onClick={() => copy('text', [starsText(rating.stars), rating.comment].filter(Boolean).join('\n'))}>
            {copied === 'text' ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied === 'text' ? tx('Skopírované') : tx('Kopírovať hodnotenie')}
          </Button>
          {token && (
            <Button size="sm" variant="outline" onClick={() => copy('link', ratingLink(token))}>
              {copied === 'link' ? <Check className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
              {copied === 'link' ? tx('Skopírované') : tx('Kopírovať odkaz pre klienta')}
            </Button>
          )}
          {isAdmin && (
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive"
              disabled={remove.isPending}
              onClick={() => window.confirm(tx('Zmazať hodnotenie od klienta? Nedá sa obnoviť a jeho odkaz prestane fungovať.')) && remove.mutate()}
            >
              <Trash2 className="size-4" aria-hidden />
              {tx('Zmazať hodnotenie')}
            </Button>
          )}
        </div>
        {remove.isError && <p role="alert" className="mt-2 text-sm text-destructive">{tx('Hodnotenie sa nepodarilo zmazať.')}</p>}
      </section>
    )
  }
  if (!canEdit) return null
  // Odkaz už existuje, len sa ešte načítava – neponúkať medzitým „Vytvoriť odkaz“.
  if (rating && !token && secret.isPending) return null
  const url = token ? ratingLink(token) : ''
  const mail = event.organizerEmail && url
    ? `mailto:${encodeURIComponent(event.organizerEmail)}?subject=${encodeURIComponent(tf('Ako sa vám páčil event {0}?', event.name))}&body=${encodeURIComponent(tf('Dobrý deň, budeme radi za krátke hodnotenie: {0}', url))}`
    : ''

  return (
    <section className="mb-4 flex flex-col gap-2 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4" aria-label={tx('Hodnotenie od klienta')}>
      <p className="flex items-center gap-2 font-medium">
        <Star className="size-4 text-amber-500" aria-hidden />
        {url ? tx('Odkaz na hodnotenie pre klienta') : tx('Event skončil – požiadajte klienta o hodnotenie')}
      </p>
      {url ? (
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label={tx('Odkaz na hodnotenie pre klienta')} readOnly className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-2 text-sm" value={url} onFocus={(focused) => focused.target.select()} />
          <Button size="sm" variant="outline" onClick={() => copy('link', url)}>
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? tx('Skopírované') : tx('Kopírovať')}
          </Button>
          {mail && (
            <a href={mail} className="inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-sm font-medium hover:bg-muted">
              <Mail className="size-4" aria-hidden />{tx('Poslať e-mailom')}
            </a>
          )}
        </div>
      ) : (
        <div>
          <Button size="sm" disabled={create.isPending} onClick={() => create.mutate()}>{tx('Vytvoriť odkaz na hodnotenie')}</Button>
        </div>
      )}
      <p className="text-xs text-muted-foreground">{tx('Klient dá hviezdičky, poznámku a nechá meno a kontakt; do 30 dní to môže cez ten istý odkaz upraviť. Kto dá 4–5, uvidí odkazy na vaše recenzie (Google, Facebook, web – nastavíte v Nastaveniach).')}</p>
      {create.isError && <p className="text-sm text-destructive">{tx('Odkaz sa nepodarilo vytvoriť (migrácia 0184).')}</p>}
    </section>
  )
}
