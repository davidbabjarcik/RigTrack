// Viac dokladov naraz: čo je pripravené, čo treba skontrolovať, čo už je uložené a v akom poradí sa ukladá.
import { supplierKey, type OrderSummary } from '../model'
import type { ParsedDocument } from './thomann'
import { formatMoney } from '@/lib/format'
import { errorDetail } from '@/lib/supabase/errors'
import { tf, tx } from '@/lib/i18n'

/** Jeden súbor vo výbere. */
export type ImportEntry = {
  id: string
  fileName: string
  /** null = súbor sa nedá použiť, prečo je v `problem`. */
  document: ParsedDocument | null
  problem: string
}

export type EntryState =
  | 'ready'
  /** Dá sa uložiť, ale až keď sa na to človek pozrie. */
  | 'check'
  | 'unreadable'
  /** Ten istý doklad je vo výbere druhýkrát. */
  | 'duplicate'
  /** Firma ho už má v objednávkach. */
  | 'stored'
  /** Uložený teraz. */
  | 'saved'

export type PlannedEntry = ImportEntry & {
  state: EntryState
  /** Uložený nákup; pri dobropise ten, ku ktorému patrí. */
  orderId: string
  /** Pri dobropise faktúra z toho istého výberu, ku ktorej patrí a ktorá ešte nie je uložená. */
  invoiceEntryId: string
  reason: string
}

type Known = {
  orders: OrderSummary[]
  credits: { number: string; orderId: string }[]
  /** Uložené v tomto výbere: id súboru → id nákupu. */
  saved?: Record<string, string>
  /** Ručne vybraný nákup k dobropisu: `order:id` alebo `entry:id`. */
  chosen?: Record<string, string>
}

const rank = (document: ParsedDocument | null) => (document === null ? 2 : document.type === 'credit' ? 1 : 0)

/** Faktúry od najstaršej, za nimi dobropisy – tak, ako sa budú ukladať. */
function savingOrder(a: ImportEntry, b: ImportEntry) {
  return (
    rank(a.document) - rank(b.document) ||
    (a.document?.date ?? '').localeCompare(b.document?.date ?? '') ||
    (a.document?.number ?? '').localeCompare(b.document?.number ?? '', undefined, { numeric: true })
  )
}

/** Čo s každým súborom vo výbere; poradie je poradím ukladania. */
export function planImport(entries: ImportEntry[], { orders, credits, saved = {}, chosen = {} }: Known): PlannedEntry[] {
  const storedOrder = (supplier: string, number: string) =>
    orders.find((order) => number && order.orderNumber.trim() === number && supplierKey(order.supplier).includes(supplierKey(supplier)))?.id ?? ''
  const seen = new Set<string>()

  return [...entries].sort(savingOrder).map((entry) => {
    const plan = (state: EntryState, more: Partial<PlannedEntry> = {}): PlannedEntry => ({ ...entry, state, orderId: '', invoiceEntryId: '', reason: '', ...more })
    const { document } = entry
    if (!document) return plan('unreadable', { reason: entry.problem })
    if (saved[entry.id]) return plan('saved', { orderId: saved[entry.id] })

    const stored = document.type === 'invoice' ? storedOrder(document.supplier, document.number) : (credits.find((credit) => document.number && credit.number === document.number)?.orderId ?? '')
    if (stored) return plan('stored', { orderId: stored })
    const key = `${document.type}:${document.number}`
    if (document.number && seen.has(key)) return plan('duplicate')
    seen.add(key)

    const problems: string[] = []
    if (!document.number || !document.date) problems.push(tx('Na doklade sa nenašlo číslo alebo dátum.'))
    if (document.difference !== 0) problems.push(tf('Súčet prečítaných riadkov sa od dokladu líši o {0}.', formatMoney(Math.abs(document.difference), document.currency)))
    const target = document.type === 'credit' ? creditTarget(entry, entries, chosen[entry.id], saved, storedOrder) : { orderId: '', invoiceEntryId: '' }
    if (document.type === 'credit' && !target.orderId && !target.invoiceEntryId) {
      problems.push(document.relatedInvoice ? tf('Faktúra {0}, ku ktorej patrí, nie je v objednávkach ani vo výbere.', document.relatedInvoice) : tx('Na dobropise nie je číslo faktúry. Vyberte, ku ktorému nákupu patrí.'))
    }
    return plan(problems.length > 0 ? 'check' : 'ready', { ...target, reason: problems.join(' ') })
  })
}

/** Ku ktorému nákupu patrí dobropis: ručne vybranému, uloženému, alebo faktúre z toho istého výberu. */
function creditTarget(credit: ImportEntry, entries: ImportEntry[], chosen: string | undefined, saved: Record<string, string>, storedOrder: (supplier: string, number: string) => string) {
  const { supplier, relatedInvoice } = credit.document!
  if (chosen?.startsWith('order:')) return { orderId: chosen.slice('order:'.length), invoiceEntryId: '' }
  const invoice = chosen
    ? entries.find((entry) => `entry:${entry.id}` === chosen)
    : relatedInvoice
      ? entries.find((entry) => entry.document?.type === 'invoice' && entry.document.number === relatedInvoice)
      : undefined
  const orderId = (invoice && saved[invoice.id]) || storedOrder(supplier, invoice?.document?.number ?? relatedInvoice)
  return { orderId, invoiceEntryId: orderId ? '' : (invoice?.id ?? '') }
}

/** Dá sa uložiť – faktúra vždy, dobropis len keď vieme, ku ktorému nákupu patrí. */
export const canSave = (entry: PlannedEntry) =>
  entry.state === 'ready' || (entry.state === 'check' && (entry.document?.type === 'invoice' || Boolean(entry.orderId || entry.invoiceEntryId)))

/** Kódy tovaru na doklade, každý raz; bez dopravy a poplatkov. */
export const articleCodes = (document: ParsedDocument) => [...new Set(document.items.filter((item) => item.kind === 'goods' && item.articleNumber).map((item) => item.articleNumber))]

/** Kódy tovaru, ktoré prídu vo výbere viac ako raz; v technike to má byť jedna položka s počtom. */
export function repeatedArticles(entries: ImportEntry[]): Set<string> {
  const pieces = new Map<string, number>()
  for (const { document } of entries) {
    if (document?.type !== 'invoice') continue
    for (const item of document.items) {
      if (item.kind === 'goods' && item.articleNumber) pieces.set(item.articleNumber, (pieces.get(item.articleNumber) ?? 0) + item.quantity)
    }
  }
  return new Set([...pieces].filter(([, count]) => count > 1).map(([code]) => code))
}

/** Po toľkých neúspechoch za sebou nemá zmysel skúšať ďalej (výpadok, chýbajúce právo). */
const GIVE_UP_AFTER = 3

export type SaveSteps = {
  invoice: (entry: PlannedEntry) => Promise<string>
  credit: (entry: PlannedEntry, orderId: string) => Promise<void>
  /** Id nákupu, ak je doklad predsa uložený – pri výpadku sa mohla stratiť iba odpoveď. */
  findStored: (entry: PlannedEntry) => Promise<string>
  onResult: (entry: PlannedEntry, result: { orderId: string } | { error: string }) => void
  stopped: () => boolean
}

/** Uloží doklady jeden po druhom; neúspešný preskočí a ten istý nikdy nezapíše dvakrát. */
export async function saveEntries(entries: PlannedEntry[], steps: SaveSteps) {
  const savedInvoices = new Map<string, string>()
  let failures = 0
  for (const entry of entries) {
    if (steps.stopped() || failures >= GIVE_UP_AFTER) return
    let orderId: string
    let error: unknown
    try {
      if (entry.document?.type === 'credit') {
        orderId = entry.orderId || (savedInvoices.get(entry.invoiceEntryId) ?? '')
        if (!orderId) {
          steps.onResult(entry, { error: tx('Faktúra, ku ktorej patrí, nie je uložená.') })
          continue
        }
        await steps.credit(entry, orderId)
      } else {
        orderId = await steps.invoice(entry)
      }
    } catch (reason) {
      error = reason
      orderId = await steps.findStored(entry).catch(() => '')
    }
    if (orderId) {
      failures = 0
      if (entry.document?.type === 'invoice') savedInvoices.set(entry.id, orderId)
      steps.onResult(entry, { orderId })
    } else {
      failures += 1
      steps.onResult(entry, { error: errorDetail(error) || tx('Skontrolujte pripojenie a skúste to znova.') })
    }
  }
}
