import { PaperSheet } from '@/components/print/PaperSheet'
import { PrintButton } from '@/components/print/PrintButton'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Eye, Save, Trash2 } from 'lucide-react'
import { useEffect, useState, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { Button } from '@/components/ui/button'
import { useCompany } from '@/features/companies/company-context'
import { useCompanyProfile } from '@/features/companies/profile'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { eventDates } from '@/features/events/plan'
import { fetchPlace, planKeys } from '@/features/events/planApi'
import { useEvents } from '@/features/events/useEvents'
import { useCompanyPrefs } from '@/features/print/api'
import { discountFor, discountTiers, formatPct } from '@/features/rental/discounts'
import { formatDate, formatMoney, todayIso } from '@/lib/format'
import { can } from '@/lib/permissions'
import { buildQuote, DEFAULT_QUOTE, type QuoteSettings } from './model'
import { deleteQuote, QUOTE_STATUS_LABELS, quoteNumber, saveQuote, savedQuoteKeys, setQuoteStatus, useSavedQuotes, type QuoteDoc, type QuoteStatus } from './saved'
import { tx, tf } from '@/lib/i18n'

const PRINT_CSS = `
@page { size: A4; margin: 14mm; @top-left { content: ""; } @top-center { content: ""; } @top-right { content: ""; } @bottom-left { content: ""; } @bottom-center { content: ""; } @bottom-right { content: ""; } }
@media print { html, body { background: #fff !important; } }
`

function loadSettings(companyId: string): QuoteSettings {
  try {
    const saved = localStorage.getItem(`rigtrack.quote.${companyId}`)
    return saved ? { ...DEFAULT_QUOTE, ...(JSON.parse(saved) as Partial<QuoteSettings>), rentalDays: null } : DEFAULT_QUOTE
  } catch {
    return DEFAULT_QUOTE
  }
}

function NumberInput({ label, value, onChange, step = 'any', placeholder }: { label: string; value: number | null; onChange: (value: number | null) => void; step?: string; placeholder?: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium">
      {label}
      <input
        type="number"
        inputMode="decimal"
        min={0}
        step={step}
        className="h-10 rounded-lg border bg-background px-2 text-sm"
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(Number.isFinite(e.target.valueAsNumber) ? Math.max(0, e.target.valueAsNumber) : null)}
      />
    </label>
  )
}

/** Vytlačiteľný dokument ponuky (živej aj uloženej). */
function QuoteDocument({ doc, number }: { doc: QuoteDoc; number?: string }) {
  const money = (value: number) => formatMoney(value, 'EUR')
  return (
    <>
      <header className="mb-6 flex flex-wrap justify-between gap-4 border-b border-neutral-400 pb-3">
        <div>
          <h1 className="text-2xl font-semibold">{tx('Cenová ponuka')}{number && tf(' č. {0}', number)}</h1>
          <p className="text-sm">
            {doc.eventName} · {doc.eventDates}
            {doc.venue && ` · ${doc.venue}`}
          </p>
          {doc.client && <p className="text-sm">{tx('Pre:')}{' '}{doc.client}</p>}
        </div>
        <div className="text-right text-sm">
          <p className="font-semibold">{doc.firm.name}</p>
          {doc.firm.address && <p>{doc.firm.address}</p>}
          {doc.firm.ico && (
            <p>{tx('IČO')}{' '}{doc.firm.ico}
              {doc.firm.dic && tf(' · DIČ {0}', doc.firm.dic)}
            </p>
          )}
          {doc.firm.contact && <p>{doc.firm.contact}</p>}
        </div>
      </header>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b-2 border-black text-left">
            <th className="py-1 pr-2">{tx('Položka')}</th>
            <th className="py-1 pr-2">{tx('Množstvo')}</th>
            <th className="py-1 pr-2 text-right">{tx('Cena/j.')}</th>
            <th className="py-1 text-right">{tx('Spolu')}</th>
          </tr>
        </thead>
        <tbody>
          {doc.lines.map((line) => (
            <tr key={line.label} className="border-b border-neutral-300">
              <td className="py-1 pr-2">{tx(line.label)}</td>
              <td className="py-1 pr-2">{line.detail}</td>
              <td className="py-1 pr-2 text-right">{money(line.unitPrice)}</td>
              <td className="py-1 text-right">{money(line.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="mt-4 ml-auto flex w-full max-w-xs flex-col gap-1 text-sm">
        <div className="flex justify-between">
          <dt>{tx('Medzisúčet')}</dt>
          <dd>{money(doc.subtotal)}</dd>
        </div>
        {doc.discount > 0 && (
          <div className="flex justify-between">
            <dt>{tx('Zľava na techniku')}{' '}{formatPct(doc.discountPct)}</dt>
            <dd>−{money(doc.discount)}</dd>
          </div>
        )}
        {doc.withVat && (
          <>
            <div className="flex justify-between">
              <dt>{tx('Základ')}</dt>
              <dd>{money(doc.base)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{tx('DPH')}{' '}{doc.vatPct} %</dt>
              <dd>{money(doc.vat)}</dd>
            </div>
          </>
        )}
        <div className="flex justify-between border-t-2 border-black pt-1 text-base font-semibold">
          <dt>{tx('Spolu')}{doc.withVat ? tx(' s DPH') : ''}</dt>
          <dd>{money(doc.total)}</dd>
        </div>
      </dl>
      <p className="mt-8 text-xs text-neutral-600">{tx('Ponuka zo dňa')}{' '}{formatDate(doc.issuedOn)}{tx(', platná do')}{' '}{formatDate(doc.validUntil)}{tx('. Ceny prenájmu techniky sú za kus a deň.')}</p>
    </>
  )
}

/** Cenová ponuka z eventu: technika s cenami prenájmu, doprava, obsluha, zľava a DPH – na tlač / PDF, s históriou uložených verzií. */
export function QuotePage() {
  const sheet = useRef<HTMLDivElement>(null)
  const { id = '' } = useParams()
  const company = useCompany().active!
  const companyId = company.companyId
  const canEdit = can(company, 'events.edit')
  const queryClient = useQueryClient()
  const events = useEvents(companyId)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const place = useQuery({ queryKey: planKeys.place(companyId, id), queryFn: () => fetchPlace(companyId, id), retry: false })
  const profile = useCompanyProfile(companyId)
  const saved = useSavedQuotes(companyId, id)
  const [viewing, setViewing] = useState<string | null>(null)
  const [settings, setSettings] = useState<QuoteSettings>(() => loadSettings(companyId))
  const set = (patch: Partial<QuoteSettings>) => setSettings((current) => ({ ...current, ...patch }))
  const prefs = useCompanyPrefs(companyId)
  // Ručne prepísaná zľava pri firme so stupňami zliav (nepamätá sa, ako dni prenájmu).
  const [typedDiscount, setTypedDiscount] = useState<number | null>(null)
  const refresh = () => queryClient.invalidateQueries({ queryKey: savedQuoteKeys.ofEvent(companyId, id) })
  const save = useMutation({ mutationFn: (doc: QuoteDoc) => saveQuote(companyId, id, doc), onSuccess: (newId) => setViewing(newId), onSettled: refresh })
  const status = useMutation({ mutationFn: ({ quoteId, value }: { quoteId: string; value: QuoteStatus }) => setQuoteStatus(quoteId, value), onSettled: refresh })
  const remove = useMutation({ mutationFn: deleteQuote, onSuccess: () => setViewing(null), onSettled: refresh })
  useEffect(() => {
    try {
      // Dni prenájmu sú pre každý event iné – nepamätajú sa.
      localStorage.setItem(`rigtrack.quote.${companyId}`, JSON.stringify({ ...settings, rentalDays: null }))
    } catch {
      // Bez úložiska sa nastavenie len nezapamätá.
    }
  }, [companyId, settings])

  if (events.isPending || equipment.isPending || prefs.isPending) return <LoadingBlock />
  const event = events.data?.find((item) => item.id === id)
  if (!event) return <ErrorBlock message={tx('Event sa nenašiel.')} />
  const days = eventDates(event.startsOn, event.endsOn).length
  const tiers = discountTiers(prefs.data?.rentalDiscounts)
  const autoDiscount = discountFor(tiers, settings.rentalDays ?? days)
  // So stupňami zliav sa zľava riadi počtom dní, kým ju človek neprepíše; bez nich sa pamätá posledná zadaná.
  const discountPct = tiers.length > 0 ? (typedDiscount ?? autoDiscount) : settings.discountPct
  const quote = buildQuote(event.equipment, equipment.data ?? [], days, place.data?.distanceKm ?? null, { ...settings, discountPct })
  const money = (value: number) => formatMoney(value, 'EUR')
  const firm = profile.data
  const today = todayIso()
  const validUntil = new Date(Date.parse(today) + settings.validDays * 86_400_000).toISOString().slice(0, 10)
  const live: QuoteDoc = {
    eventName: event.name,
    eventDates: event.startsOn === event.endsOn ? formatDate(event.startsOn) : `${formatDate(event.startsOn)} – ${formatDate(event.endsOn)}`,
    venue: event.venue,
    client: [event.organizer, event.organizerPerson].filter(Boolean).join(', '),
    firm: {
      name: firm?.legalName || company.companyName,
      address: firm?.address ?? '',
      ico: firm?.ico ?? '',
      dic: firm?.dic ?? '',
      contact: [firm?.phone, firm?.email].filter(Boolean).join(' · '),
    },
    lines: quote.lines,
    subtotal: quote.subtotal,
    discount: quote.discount,
    discountPct,
    base: quote.base,
    vat: quote.vat,
    vatPct: settings.vatPct,
    withVat: settings.withVat,
    total: quote.total,
    issuedOn: today,
    validUntil,
  }
  const shown = saved.data?.find((item) => item.id === viewing)

  return (
    <div className="min-h-dvh bg-muted p-2 text-black sm:p-6 print:bg-white print:p-0">
      <style>{PRINT_CSS}</style>
      <div className="mb-6 flex flex-col gap-4 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to={`/events/${id}`} className="inline-flex items-center gap-1 text-sm text-neutral-600 hover:text-black">
            <ArrowLeft className="size-4" aria-hidden />{tx('Späť na event')}</Link>
          <div className="flex flex-wrap gap-2">
            {canEdit && !shown && saved.isSuccess && (
              <Button variant="outline" disabled={save.isPending || live.lines.length === 0} onClick={() => save.mutate(live)}>
                <Save className="size-4" aria-hidden />
                {save.isPending ? tx('Ukladám…') : tx('Uložiť ponuku')}
              </Button>
            )}
            <PrintButton sheet={sheet} fileName="ponuka" marginMm={14} />
          </div>
        </div>

        {saved.isSuccess && saved.data.length > 0 && (
          <div className="rounded-xl border p-3">
            <p className="mb-2 text-sm font-medium">{tx('Uložené ponuky')}</p>
            <ul className="flex flex-col gap-1.5 text-sm">
              {saved.data.map((item) => (
                <li key={item.id} className={`flex flex-wrap items-center gap-2 rounded-lg px-2 py-1.5 ${item.id === viewing ? 'bg-amber-100' : ''}`}>
                  <span className="font-medium">č. {quoteNumber(item)}</span>
                  <span className="text-neutral-600">{formatDate(item.createdAt.slice(0, 10))}</span>
                  <span className="font-medium">{money(item.total)}</span>
                  {canEdit ? (
                    <select
                      aria-label={tf('Stav ponuky {0}', quoteNumber(item))}
                      className="h-8 rounded-md border px-1.5 text-sm"
                      value={item.status}
                      onChange={(e) => status.mutate({ quoteId: item.id, value: e.target.value as QuoteStatus })}
                    >
                      {Object.entries(QUOTE_STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span>{tx(QUOTE_STATUS_LABELS[item.status])}</span>
                  )}
                  <span className="ml-auto flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setViewing(item.id === viewing ? null : item.id)}>
                      <Eye className="size-4" aria-hidden />
                      {item.id === viewing ? tx('Späť na aktuálnu') : tx('Zobraziť')}
                    </Button>
                    {canEdit && (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={tf('Zmazať ponuku {0}', quoteNumber(item))}
                        onClick={() => window.confirm(tf('Zmazať uloženú ponuku č. {0}?', quoteNumber(item))) && remove.mutate(item.id)}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {shown ? (
          <p className="rounded-lg bg-amber-100 p-2 text-sm">{tx('Zobrazená je uložená ponuka č.')}{' '}{quoteNumber(shown)} z {formatDate(shown.createdAt.slice(0, 10))}{' '}{tx('– presne tak, ako bola uložená. Tlačí sa táto verzia.')}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 rounded-xl border p-3 sm:grid-cols-4">
              <NumberInput label={tx('Dni prenájmu')} value={settings.rentalDays ?? days} step="1" onChange={(value) => set({ rentalDays: value })} />
              <NumberInput label={tx('Doprava €/km')} value={settings.kmRate} onChange={(value) => set({ kmRate: value ?? 0 })} />
              <NumberInput label={tx('Ciest tam a späť')} value={settings.trips} step="1" onChange={(value) => set({ trips: value ?? 0 })} />
              <NumberInput label={tx('Obsluha – ľudí')} value={settings.crewCount} step="1" onChange={(value) => set({ crewCount: value ?? 0 })} />
              <NumberInput label={tx('Obsluha €/deň/osoba')} value={settings.crewDayRate} onChange={(value) => set({ crewDayRate: value ?? 0 })} />
              {tiers.length > 0 ? (
                <NumberInput label={tx('Zľava na techniku %')} value={typedDiscount} placeholder={tf('{0} (podľa dní)', autoDiscount)} onChange={(value) => setTypedDiscount(value === null ? null : Math.min(100, value))} />
              ) : (
                <NumberInput label={tx('Zľava na techniku %')} value={settings.discountPct} onChange={(value) => set({ discountPct: Math.min(100, value ?? 0) })} />
              )}
              <NumberInput label={tx('DPH %')} value={settings.vatPct} onChange={(value) => set({ vatPct: value ?? 0 })} />
              <NumberInput label={tx('Platnosť (dní)')} value={settings.validDays} step="1" onChange={(value) => set({ validDays: value ?? 14 })} />
              <label className="col-span-2 flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4" checked={settings.withVat} onChange={(e) => set({ withVat: e.target.checked })} />{tx('S DPH')}</label>
            </div>
            {!place.data?.distanceKm && <p className="text-sm text-neutral-600">{tx('Doprava sa nepočíta – v evente chýbajú km zo skladu (sekcia Doprava).')}</p>}
            {quote.unpriced.length > 0 && <p className="text-sm text-amber-700">{tx('Bez ceny prenájmu (nie sú v ponuke):')}{' '}{quote.unpriced.join(', ')}{tx('. Cenu doplníte v Technike.')}</p>}
          </>
        )}
        {(save.isError || status.isError || remove.isError) && <p className="text-sm text-red-700">{tx('Nepodarilo sa uložiť. Táto časť databázy ešte nemusí byť pripravená (migrácia 0093).')}</p>}
      </div>
      <PaperSheet translate sheetRef={sheet} marginMm={14}>

      {shown ? <QuoteDocument doc={shown.doc} number={quoteNumber(shown)} /> : <QuoteDocument doc={live} />}
      </PaperSheet>
    </div>
  )
}
