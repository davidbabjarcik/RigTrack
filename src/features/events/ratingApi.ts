import { tx } from '@/lib/i18n'
import { getSupabase } from '@/lib/supabase/client'
import { isMissingColumn } from '@/lib/supabase/errors'

export type ReviewLinks = { google: string; facebook: string; web: string }
export const EMPTY_LINKS: ReviewLinks = { google: '', facebook: '', web: '' }
/** Odkazy na recenzie a od koľkých hviezdičiek ich klient uvidí (1 = každý, 4 = len pri 4–5; od 0220). */
export type ReviewSettings = ReviewLinks & { minStars: number }
export const EMPTY_REVIEW_SETTINGS: ReviewSettings = { ...EMPTY_LINKS, minStars: 1 }

export type EventRating = {
  eventId: string
  stars: number | null
  comment: string
  ratedAt: string | null
  /** Naposledy upravené cez odkaz (od 0219). */
  editedAt: string | null
  authorName: string
  authorCompany: string
}

/** Tajný odkaz a kontakt klienta – databáza ich dá len tomu, kto upravuje eventy (0219). */
export type RatingPrivate = { token: string; contact: string }

export const ratingKeys = {
  list: (companyId: string) => ['company', companyId, 'event-ratings'] as const,
  private: (companyId: string, eventId: string) => ['company', companyId, 'event-ratings', eventId] as const,
  links: (companyId: string) => ['company', companyId, 'review-links'] as const,
}

/** Len https odkaz (to isté overuje databáza pri zobrazení klientovi). */
export const isSafeLink = (value: string) => value === '' || (/^https:\/\/[^\s<>"]+$/.test(value) && value.length >= 12 && value.length <= 500)

export async function fetchReviewLinks(companyId: string): Promise<ReviewSettings> {
  const read = (columns: string) => getSupabase().from('companies').select(columns).eq('id', companyId).single()
  let { data, error } = await read('review_links, review_links_min_stars')
  // Pred migráciou 0220 ešte bez voľby, komu odkazy ukázať.
  if (isMissingColumn(error, 'review_links_min_stars')) ({ data, error } = await read('review_links'))
  if (error) throw error
  const row = data as unknown as { review_links?: Record<string, unknown> | null; review_links_min_stars?: number }
  const raw = row.review_links ?? {}
  const text = (key: keyof ReviewLinks) => (typeof raw[key] === 'string' ? (raw[key] as string) : '')
  return { google: text('google'), facebook: text('facebook'), web: text('web'), minStars: row.review_links_min_stars ?? 1 }
}

export async function saveReviewLinks(companyId: string, settings: ReviewSettings) {
  const links: ReviewLinks = { google: settings.google.trim(), facebook: settings.facebook.trim(), web: settings.web.trim() }
  if (!Object.values(links).every(isSafeLink)) throw new Error('Odkaz musí začínať https://')
  const minStars = Math.min(5, Math.max(1, Math.round(settings.minStars) || 1))
  const update = (values: Record<string, unknown>) => getSupabase().from('companies').update(values).eq('id', companyId).select('id')
  let { data, error } = await update({ review_links: links, review_links_min_stars: minStars })
  if (isMissingColumn(error, 'review_links_min_stars')) ({ data, error } = await update({ review_links: links }))
  if (error) throw error
  if (!data || data.length === 0) throw new Error('Not updated')
}

export async function fetchEventRatings(companyId: string): Promise<EventRating[]> {
  const read = (columns: string) => getSupabase().from('event_ratings').select(columns).eq('company_id', companyId)
  let { data, error } = await read('event_id, stars, comment, rated_at, edited_at, author_name, author_company')
  // Pred migráciou 0219 ešte bez úprav a autora.
  if (isMissingColumn(error, 'edited_at')) ({ data, error } = await read('event_id, stars, comment, rated_at'))
  if (error) throw error
  type Row = { event_id: string; stars: number | null; comment: string; rated_at: string | null; edited_at?: string | null; author_name?: string; author_company?: string }
  return ((data ?? []) as unknown as Row[]).map((row) => ({
    eventId: row.event_id,
    stars: row.stars,
    comment: row.comment,
    ratedAt: row.rated_at,
    editedAt: row.edited_at ?? null,
    authorName: row.author_name ?? '',
    authorCompany: row.author_company ?? '',
  }))
}

export async function fetchRatingPrivate(eventId: string): Promise<RatingPrivate | null> {
  const { data, error } = await getSupabase().rpc('event_rating_private', { _event_id: eventId })
  if (error) throw error
  return (data as RatingPrivate | null) ?? null
}

/** Zmaže hodnotenie aj s odkazom (len admin – kontroluje databáza). */
export async function deleteEventRating(eventId: string) {
  const { error } = await getSupabase().rpc('delete_event_rating', { _event_id: eventId })
  if (error) throw error
}

export async function createEventRating(eventId: string): Promise<string> {
  const { data, error } = await getSupabase().rpc('create_event_rating', { _event_id: eventId })
  if (error) throw error
  return data as string
}

export const ratingLink = (token: string) => `${window.location.origin}${import.meta.env.BASE_URL}h/${token}`

export type PublicRating = {
  event: string
  startsOn: string
  endsOn: string
  companyName: string
  /** Logo firmy (od 0191; inak chýba). */
  logoPath?: string
  logoStyle?: string
  stars: number | null
  comment: string
  ratedAt: string | null
  /** Hodnotenie sa ešte dá upraviť (30 dní, od 0219); len vtedy prídu aj meno, firma a kontakt na predvyplnenie. */
  canEdit?: boolean
  name?: string
  company?: string
  contact?: string
  links: ReviewLinks
}

export type RatingInput = { stars: number; comment: string; name: string; company: string; contact: string }

export async function fetchPublicRating(token: string): Promise<PublicRating | null> {
  const { data, error } = await getSupabase().rpc('get_event_rating', { _token: token })
  if (error) throw error
  return (data as PublicRating | null) ?? null
}

/** Odošle hodnotenie; ak už existuje, upraví ho (do 30 dní). */
export async function rateEvent(token: string, { stars, comment, name, company, contact }: RatingInput) {
  const rating = { _token: token, _stars: stars, _comment: comment.trim() }
  let { error } = await getSupabase().rpc('rate_event', { ...rating, _name: name.trim(), _company: company.trim(), _contact: contact.trim() })
  // Databáza pred migráciou 0219: hodnotenie radšej uložiť bez mena a kontaktu než vôbec.
  if (error?.code === 'PGRST202') ({ error } = await getSupabase().rpc('rate_event', rating))
  if (error) throw error
}

/** Je v texte e-mail alebo telefónne číslo? (To isté overuje databáza.) */
export const isContact = (value: string) => /[^\s@]+@[^\s@]+\.[^\s@]{2,}/.test(value) || value.replace(/\D/g, '').length >= 6

/** Odkaz na kontakt, ktorý napísal klient: len čistý e-mail alebo číslo, čokoľvek iné ostane obyčajný text. */
export function contactHref(value: string) {
  const text = value.trim()
  if (/^[^\s@<>"',;:?&]+@[^\s@<>"',;:?&]+\.[^\s@<>"',;:?&]{2,}$/.test(text)) return `mailto:${encodeURIComponent(text)}`
  if (/^\+?[\d ()/.-]{6,30}$/.test(text) && isContact(text)) return `tel:${text.replace(/[^\d+]/g, '')}`
  return null
}

const REVIEW_PLACES: Record<keyof ReviewLinks, string> = { google: 'na Google', facebook: 'na Facebooku', web: 'na našom webe' }

/** Kde všade sa dá nechať recenzia: „na Google, na Facebooku alebo na našom webe“. */
export function reviewPlaces(keys: (keyof ReviewLinks)[]) {
  const places = keys.map((key) => tx(REVIEW_PLACES[key]))
  return places.length > 1 ? `${places.slice(0, -1).join(', ')} ${tx('alebo')} ${places[places.length - 1]}` : (places[0] ?? '')
}

/** Priemer a počet hodnotení (len ohodnotené). */
export function ratingSummary(ratings: Pick<EventRating, 'stars'>[]) {
  const rated = ratings.filter((rating) => rating.stars !== null)
  const average = rated.length > 0 ? Math.round((rated.reduce((sum, rating) => sum + rating.stars!, 0) / rated.length) * 10) / 10 : null
  return { count: rated.length, average }
}
