// Cenová ponuka s vlastnými časťami (0096): časti A, B, C… (aj A1, A2), ceny, zhrnutie a celková cena.
import type { Equipment } from '@/features/equipment/model'
import type { EventEquipment } from '@/features/events/model'
import { withDiscount } from '@/features/rental/discounts'
import { formatMoney } from '@/lib/format'
import { tf } from '@/lib/i18n'

/** Riadok ceny v časti: technika zo skladu (cena z cenníka prenájmu) alebo vlastná položka (napr. doprava). */
export type OfferLine = { id: string; equipmentId: string | null; label: string; quantity: number; days: number; unitPrice: number; /** Zľava za dlhší prenájom v %. */ discountPct?: number }
/** Od koho je požičaný riadok ceny a koľko zaň firma platí (za kus a deň, bez DPH). Ukladá sa mimo častí ponuky, aby to klient cez odkaz nedostal. */
export type HiredFrom = { partnerId: string | null; supplier: string; cost?: number }
/** Ako sa ráta cena časti: napísaná ručne, alebo súčet riadkov (technika a vlastné položky). */
export type PriceMode = 'manual' | 'lines'

export type OfferPart = {
  id: string
  title: string
  description: string
  /** Zoznam (napr. technika) – jeden riadok = jedna odrážka. */
  items: string
  /** „Cena zahŕňa: …“ */
  includes: string
  price: number | null
  /** Text namiesto ceny (napr. „podľa dopytu“). */
  priceNote: string
  priceMode: PriceMode
  lines: OfferLine[]
  /** Podčasti (A1, A2…) – len jedna úroveň. */
  parts: OfferPart[]
}
export type OfferClient = {
  name: string
  address: string
  ico: string
  dic: string
  contact: string
  /** Právna forma (s.r.o., OZ…) a štatutár – nepovinné. */
  legalForm?: string
  statutory?: string
}
/** Za koho sa ponuka vystavuje (s.r.o., živnosť…). */
export type OfferIssuer = {
  name: string
  address: string
  ico: string
  dic: string
  icDph: string
  contact: string
  vatPayer: boolean
  /** Na faktúry (0185): účet a zápis v registri (OR / ŽR). */
  iban?: string
  registerNote?: string
}
export const EMPTY_ISSUER: OfferIssuer = { name: '', address: '', ico: '', dic: '', icDph: '', contact: '', vatPayer: true }
export type VatMode = 'with' | 'plus' | 'none'
export type OfferStatus = 'draft' | 'sent' | 'accepted' | 'rejected'
export type Offer = {
  id: string
  eventId: string | null
  number: string
  status: OfferStatus
  client: OfferClient
  issuerId: string | null
  issuer: OfferIssuer
  /** Max. rozpočet klienta (null = bez limitu). */
  budget: number | null
  title: string
  place: string
  serviceDates: string
  issuedOn: string
  sections: OfferPart[]
  /** Požičané riadky ceny podľa ich id. */
  hired: Record<string, HiredFrom>
  vatMode: VatMode
  vatPct: number
  totalOverride: number | null
  notes: string
  authorName: string
  updatedAt: string
  /** Odkaz pre klienta (0097): token, kedy a s akou poznámkou klient odpovedal. */
  shareToken?: string | null
  respondedAt?: string | null
  responseNote?: string
}

export const OFFER_STATUS_LABELS: Record<OfferStatus, string> = { draft: 'koncept', sent: 'poslaná', accepted: 'prijatá', rejected: 'odmietnutá' }
export const VAT_MODE_LABELS: Record<VatMode, string> = { with: 'Ceny s DPH', plus: 'Ceny + DPH', none: 'Bez DPH (neplatca)' }
export const EMPTY_CLIENT: OfferClient = { name: '', address: '', ico: '', dic: '', contact: '' }

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2))
export const emptyPart = (title = ''): OfferPart => ({ id: newId(), title, description: '', items: '', includes: '', price: null, priceNote: '', priceMode: 'manual', lines: [], parts: [] })
export const newLine = (patch: Partial<OfferLine> = {}): OfferLine => ({ id: newId(), equipmentId: null, label: '', quantity: 1, days: 1, unitPrice: 0, ...patch })

const round2 = (value: number) => Math.round(value * 100) / 100
export const lineTotal = (line: OfferLine) => withDiscount(line.quantity * line.days * line.unitPrice, line.discountPct)

/** Koľko zo súčtu riadkov ubrala zľava za dlhší prenájom (pri ručne napísanej cene nič). */
export function partDiscount(part: Partial<Pick<OfferPart, 'priceMode' | 'lines'>>) {
  if (part.priceMode !== 'lines') return 0
  return round2((part.lines ?? []).reduce((sum, line) => sum + round2(line.quantity * line.days * line.unitPrice) - lineTotal(line), 0))
}

/** Cena časti: ručná, alebo súčet riadkov. */
export function partPrice(part: Pick<OfferPart, 'price' | 'priceMode' | 'lines'>): number | null {
  if (part.priceMode === 'lines') return part.lines.length > 0 ? round2(part.lines.reduce((sum, line) => sum + lineTotal(line), 0)) : null
  return part.price
}

/** Doplní chýbajúce polia (staršie uložené ponuky, šablóny). */
export function normalizePart(part: Partial<OfferPart>): OfferPart {
  const base = emptyPart()
  return { ...base, ...part, id: part.id ?? base.id, lines: part.lines ?? [], priceMode: part.priceMode ?? 'manual', parts: (part.parts ?? []).map(normalizePart) }
}

/** Odrážky z riadkov časti („4 × Reprobox“). */
export const itemsFromLines = (lines: OfferLine[]) => lines.filter((line) => line.label.trim()).map((line) => `${line.quantity} × ${line.label.trim()}`).join('\n')

/** Číslo ponuky z dátumu vystavenia („2026-11-05“ → „20261105“). */
export const numberFromDate = (iso: string) => iso.replace(/-/g, '')

/** Označenie časti: A, B, C… a podčasti A1, A2… */
export function partCode(index: number, subIndex?: number) {
  const letter = String.fromCharCode(65 + (index % 26))
  return subIndex === undefined ? letter : `${letter}${subIndex + 1}`
}

/** „1 200,00 € s DPH“, „600,00 € + 23 % DPH“, alebo text namiesto ceny. */
export function priceLabel(part: Pick<OfferPart, 'price' | 'priceNote'> & Partial<Pick<OfferPart, 'priceMode' | 'lines'>>, vatMode: VatMode, vatPct: number) {
  const price = partPrice({ price: part.price, priceMode: part.priceMode ?? 'manual', lines: part.lines ?? [] })
  if (price === null) return part.priceNote.trim()
  const money = formatMoney(price, 'EUR')
  if (vatMode === 'with') return tf('{0} s DPH', money)
  if (vatMode === 'plus') return `${money} + ${String(vatPct).replace('.', ',')} % DPH`
  return money
}

export type SummaryRow = { code: string; title: string; price: number | null; priceNote: string }

/** Zhrnutie: každá časť a podčasť, ktorá má cenu alebo text ceny. */
export function summaryRows(sections: OfferPart[]): SummaryRow[] {
  const rows: SummaryRow[] = []
  sections.forEach((section, index) => {
    const price = partPrice(section)
    if (price !== null || section.priceNote.trim()) rows.push({ code: partCode(index), title: section.title, price, priceNote: section.priceNote })
    section.parts.forEach((part, subIndex) => {
      const subPrice = partPrice(part)
      if (subPrice !== null || part.priceNote.trim()) rows.push({ code: partCode(index, subIndex), title: part.title, price: subPrice, priceNote: part.priceNote })
    })
  })
  return rows
}

/** Súčet všetkých cien (časti aj podčasti). */
export function sumPrices(sections: OfferPart[]) {
  return Math.round(summaryRows(sections).reduce((sum, row) => sum + (row.price ?? 0), 0) * 100) / 100
}

/** Riadky ceny zo všetkých častí a podčastí, ktoré sa naozaj rátajú. */
export const pricedLines = (sections: OfferPart[]) =>
  sections.flatMap((section) => [section, ...section.parts]).filter((part) => part.priceMode === 'lines').flatMap((part) => part.lines)

/**
 * Koľko z ponuky ostane po zaplatení požičanej techniky, všetko bez DPH; null = v ponuke nič požičané nie je.
 * `missing` = koľkým požičaným riadkom chýba náklad.
 */
export function offerMargin(offer: Pick<Offer, 'sections' | 'hired' | 'totalOverride' | 'vatMode' | 'vatPct'>) {
  const lines = pricedLines(offer.sections).filter((line) => offer.hired[line.id])
  if (lines.length === 0) return null
  const total = offer.totalOverride ?? sumPrices(offer.sections)
  const revenue = round2(offer.vatMode === 'with' ? total / (1 + offer.vatPct / 100) : total)
  const cost = round2(lines.reduce((sum, line) => sum + round2(line.quantity * line.days * (offer.hired[line.id].cost ?? 0)), 0))
  return { revenue, cost, profit: round2(revenue - cost), missing: lines.filter((line) => offer.hired[line.id].cost === undefined).length }
}

/** Dodávatelia len pre riadky, ktoré v ponuke ešte sú. */
export function keepHired(sections: OfferPart[], hired: Record<string, HiredFrom>) {
  const ids = new Set(sections.flatMap((section) => [section, ...section.parts]).flatMap((part) => part.lines.map((line) => line.id)))
  return Object.fromEntries(Object.entries(hired).filter(([id]) => ids.has(id)))
}

/** Riadky „6 × Názov“ z techniky eventu (voliteľne len vybrané druhy), zoskupené podľa názvu. */
export function itemsFromEquipment(lines: EventEquipment[], equipment: Equipment[], kinds?: string[], hired: { name: string; quantity: number }[] = []) {
  const counts = new Map<string, number>()
  for (const line of lines) {
    const item = equipment.find((candidate) => candidate.id === line.equipmentId)
    if (!item || (kinds && kinds.length > 0 && !kinds.includes(item.kind))) continue
    const name = [item.manufacturer, item.model].filter(Boolean).join(' ') || item.name
    counts.set(name, (counts.get(name) ?? 0) + line.quantity)
  }
  for (const item of hired) counts.set(item.name, (counts.get(item.name) ?? 0) + item.quantity)
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'sk'))
    .map(([name, count]) => `${count} × ${name}`)
    .join('\n')
}

/** Odrážky z textu: prázdne riadky sa vynechajú, úvodné „-“ / „•“ sa odstránia. */
export const bulletLines = (items: string) =>
  items
    .split('\n')
    .map((line) => line.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean)

/** Kontakt vystavovateľa je jeden text po riadkoch; vo formulári ho rozdelíme na telefón, e-mail a web. */
export function splitContact(contact: string) {
  const lines = contact.split('\n').map((line) => line.trim()).filter(Boolean)
  const email = lines.find((line) => line.includes('@')) ?? ''
  const web = lines.find((line) => line !== email && /^(https?:\/\/|www\.)|^[^\s@]+\.[a-z]{2,}(\/\S*)?$/i.test(line)) ?? ''
  const phone = lines.find((line) => line !== email && line !== web && /\d{3}/.test(line)) ?? ''
  const other = lines.filter((line) => line !== email && line !== web && line !== phone)
  return { phone, email, web, other }
}

export const joinContact = (parts: { phone: string; email: string; web: string; other?: string[] }) =>
  [parts.phone, parts.email, parts.web, ...(parts.other ?? [])].map((line) => line.trim()).filter(Boolean).join('\n')
