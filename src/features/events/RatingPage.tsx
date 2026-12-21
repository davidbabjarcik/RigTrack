import { useMutation, useQuery } from '@tanstack/react-query'
import { Check, Copy, ExternalLink, Pencil, Star } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Field, TextareaField } from '@/components/ui/field'
import { fetchLogoForDisplay, type LogoStyle } from '@/features/companies/branding'
import { logoClasses } from '@/features/companies/logoStyle'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { fetchPublicRating, isContact, rateEvent, reviewPlaces, type RatingInput, type ReviewLinks } from './ratingApi'

const LOGO_STYLES: LogoStyle[] = ['auto', 'original', 'plate', 'white', 'black']
const LINK_LABELS: Record<keyof ReviewLinks, string> = { google: 'Ohodnotiť na Google', facebook: 'Ohodnotiť na Facebooku', web: 'Ohodnotiť na našom webe' }
const EMPTY: RatingInput = { stars: 0, comment: '', name: '', company: '', contact: '' }

/** Dôvod od databázy (napr. uplynulo 30 dní) je napísaný pre klienta; iné chyby len všeobecne. */
const sendError = (error: unknown) => {
  const { code, message } = (error ?? {}) as { code?: string; message?: string }
  return code === '23514' && message ? `${message}.` : 'Hodnotenie sa nepodarilo odoslať. Skúste to znova.'
}

/**
 * Hodnotenie akcie klientom cez odkaz (bez prihlásenia): 1–5 hviezdičiek, poznámka, meno a kontakt. Do 30 dní sa dá
 * cez ten istý odkaz upraviť. Kto dá 4–5, uvidí odkazy na recenzie firmy (Google, Facebook, web) a svoj text si tam
 * môže skopírovať; hodnotenie samo nikam von nejde.
 */
export function RatingPage() {
  const { token = '' } = useParams()
  const rating = useQuery({ queryKey: ['event-rating', token], queryFn: () => fetchPublicRating(token), retry: false })
  const [draft, setDraft] = useState(EMPTY)
  const [editing, setEditing] = useState(false)
  const [checked, setChecked] = useState(false)
  const [copied, setCopied] = useState<'yes' | 'failed' | null>(null)
  const send = useMutation({
    mutationFn: () => rateEvent(token, draft),
    onSuccess: async () => {
      await rating.refetch()
      setEditing(false)
      setChecked(false)
    },
  })
  // Logo firmy (prispôsobené svetlému aj tmavému režimu); bez loga ostane názov firmy.
  const logoPath = rating.data?.logoPath ?? ''
  const logo = useQuery({ queryKey: ['event-rating-logo', logoPath], queryFn: () => fetchLogoForDisplay(logoPath), enabled: Boolean(logoPath), retry: false, staleTime: Infinity })

  if (rating.isPending) return <p className="min-h-dvh bg-background p-8 text-center text-sm text-muted-foreground">Načítavam…</p>
  if (!rating.data) {
    return <p className="min-h-dvh bg-background p-8 text-center text-sm text-muted-foreground">Odkaz na hodnotenie sa nenašiel. Kontaktujte toho, kto vám ho poslal.</p>
  }
  const data = rating.data
  const when = data.startsOn === data.endsOn ? formatDate(data.startsOn) : `${formatDate(data.startsOn)} – ${formatDate(data.endsOn)}`
  const links = (Object.keys(LINK_LABELS) as (keyof ReviewLinks)[]).filter((key) => data.links?.[key])
  const change = (patch: Partial<RatingInput>) => setDraft((current) => ({ ...current, ...patch }))
  const nameMissing = !draft.name.trim()
  const contactMissing = !isContact(draft.contact)
  const edit = () => {
    send.reset()
    setCopied(null)
    setDraft({ stars: data.stars ?? 0, comment: data.comment, name: data.name ?? '', company: data.company ?? '', contact: data.contact ?? '' })
    setEditing(true)
  }
  // Schránka býva v prehliadači vnútri iných aplikácií (pošta, správy) zakázaná – vtedy treba text skopírovať ručne.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(data.comment)
      setCopied('yes')
      window.setTimeout(() => setCopied(null), 2000)
    } catch {
      setCopied('failed')
    }
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
    <main className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 py-10 sm:py-16">
      <header>
        {logo.data?.url ? (
          <img src={logo.data.url} alt={data.companyName} className={cn('mb-2 h-14 max-w-56 object-contain object-left', logoClasses(LOGO_STYLES.includes(data.logoStyle as LogoStyle) ? (data.logoStyle as LogoStyle) : 'auto', logo.data.tone))} />
        ) : (
          <p className="text-sm text-muted-foreground">{data.companyName}</p>
        )}
        <h1 className="mt-1 text-2xl font-semibold">Ako sme sa vám páčili?</h1>
        <p className="mt-1 text-muted-foreground">{data.event} · {when}</p>
      </header>

      {data.ratedAt && !editing ? (
        <section className="flex flex-col gap-4 rounded-xl border bg-surface p-4 shadow-sm">
          <p className="text-lg">Ďakujeme za hodnotenie {'★'.repeat(data.stars ?? 0)}{'☆'.repeat(5 - (data.stars ?? 0))}</p>
          {data.comment && <p className="text-sm break-words whitespace-pre-wrap">{data.comment}</p>}
          {(data.comment || data.canEdit) && (
            <div className="flex flex-wrap gap-2">
              {data.comment && (
                <Button variant="outline" onClick={() => void copy()}>
                  {copied === 'yes' ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                  {copied === 'yes' ? 'Skopírované' : 'Kopírovať text'}
                </Button>
              )}
              {data.canEdit && (
                <Button variant="outline" onClick={edit}>
                  <Pencil className="size-4" aria-hidden />
                  Upraviť hodnotenie
                </Button>
              )}
            </div>
          )}
          {copied === 'failed' && <p role="alert" className="text-sm text-destructive">Text sa nepodarilo skopírovať. Označte ho prstom alebo myšou a skopírujte ho ručne.</p>}
          {(data.stars ?? 0) >= 4 && links.length > 0 && (
            <>
              <p className="text-sm text-muted-foreground">
                Recenziu nám môžete nechať aj {reviewPlaces(links)}. {data.comment && 'Napíšte novú, alebo skopírujte svoj text odtiaľto a vložte ho tam. '}Pomôže to ďalším klientom, ktorí nás hľadajú.
              </p>
              <div className="flex flex-col gap-2">
                {links.map((key) => (
                  <a key={key} href={data.links[key]} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-medium text-primary-foreground hover:opacity-90">
                    <ExternalLink className="size-4" aria-hidden />
                    {LINK_LABELS[key]}
                  </a>
                ))}
              </div>
            </>
          )}
          {(data.stars ?? 0) < 4 && <p className="text-sm text-muted-foreground">Mrzí nás, že nie všetko bolo podľa predstáv. Vaše hodnotenie sme dostali a ozveme sa vám.</p>}
        </section>
      ) : (
        <form
          noValidate
          className="flex flex-col gap-4 rounded-xl border bg-surface p-4 shadow-sm"
          onSubmit={(submitted) => {
            submitted.preventDefault()
            setChecked(true)
            if (draft.stars > 0 && !nameMissing && !contactMissing) send.mutate()
          }}
        >
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Hodnotenie</legend>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`${value} z 5`}
                  aria-pressed={draft.stars === value}
                  onClick={() => change({ stars: value })}
                  className="rounded-md p-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <Star className={cn('size-10', value <= draft.stars ? 'fill-amber-400 text-amber-500' : 'text-muted-foreground/40')} aria-hidden />
                </button>
              ))}
            </div>
          </fieldset>
          <TextareaField label="Čo sa vám páčilo alebo čo zlepšiť (nepovinné)" maxLength={1000} value={draft.comment} onChange={(changed) => change({ comment: changed.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Meno a priezvisko *"
              autoComplete="name"
              maxLength={120}
              error={checked && nameMissing ? 'Napíšte svoje meno.' : undefined}
              value={draft.name}
              onChange={(changed) => change({ name: changed.target.value })}
            />
            <Field label="Firma (nepovinné)" autoComplete="organization" maxLength={160} value={draft.company} onChange={(changed) => change({ company: changed.target.value })} />
          </div>
          <Field
            label="E-mail alebo telefón *"
            autoComplete="email"
            maxLength={160}
            error={checked && contactMissing ? 'Napíšte e-mail alebo telefónne číslo.' : undefined}
            value={draft.contact}
            onChange={(changed) => change({ contact: changed.target.value })}
          />
          <p className="text-xs text-muted-foreground">
            Meno a kontakt uvidí len {data.companyName} ·{' '}
            <a href={`${import.meta.env.BASE_URL}ochrana-sukromia`} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
              Ochrana súkromia
            </a>
          </p>
          <Button type="submit" className="h-12" disabled={draft.stars === 0 || send.isPending}>{editing ? 'Uložiť zmeny' : 'Odoslať hodnotenie'}</Button>
          {editing && <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Zrušiť</Button>}
          {send.isError && <p role="alert" className="text-sm text-destructive">{sendError(send.error)}</p>}
        </form>
      )}
    </main>
    </div>
  )
}
