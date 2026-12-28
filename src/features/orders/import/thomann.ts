// Čítanie faktúr a dobropisov Thomann z textových riadkov PDF (anglická aj nemecká šablóna).
// Riadok položky:         001.00 100001 12 piece 5,00 EUR 60,00 EUR
// Zľava na položku:       3,00 % -1,80 EUR   alebo   Discount 3,00 % -1,80 EUR
// Zľava na celý doklad:   3,00 % Discount: -1,80 EUR
// Pod položkou je jeden či viac riadkov popisu. Príklady v tomto súbore sú vymyslené.

import { tf, tx } from '@/lib/i18n'

export type ParsedItemKind =
  /** Tovar, ktorý prišiel s týmto dokladom (aj súčasť setu alebo neskôr doposlaný kus za 0 €). */
  | 'goods'
  /** Set: cena je na tomto riadku, kusy sú vypísané pod ním za 0 €. */
  | 'set'
  | 'shipping'
  /** Zaplatené teraz; kusy prídu neskôr na ďalšej faktúre za 0 €. */
  | 'prepaid'
  /** Náhrada za reklamovaný alebo chýbajúci kus – počet kusov vo firme sa ňou nemení. */
  | 'replacement'

export type ParsedItem = {
  kind: ParsedItemKind
  /** Prázdne pri doprave a platbe vopred, aby sa k nim nezapamätalo, čo robiť s tovarom. */
  articleNumber: string
  name: string
  /** Celý popis z dokladu; podľa neho sa odhadne druh techniky. */
  description: string
  quantity: number
  /** Cena za kus po všetkých zľavách — toľko kus naozaj stál. */
  unitPrice: number
  /** Cena za kus tak, ako je vytlačená na doklade. */
  listPrice: number
  /** Celý riadok po všetkých zľavách; súčet riadkov je presne suma dokladu. */
  amount: number
}

export type ParsedDocument = {
  type: 'invoice' | 'credit'
  supplier: string
  number: string
  date: string | null
  currency: string
  items: ParsedItem[]
  /** Súčet všetkých zliav na doklade (riadkových aj spoločnej). */
  discount: number
  total: number
  /** O koľko sa súčet prečítaných riadkov líši od súčtu na doklade; nenulový = niečo sa neprečítalo. */
  difference: number
  /** Tovar vypísaný na doklade, ktorý ešte neprišiel ani nie je zaplatený. */
  later: { name: string; quantity: number }[]
  /** Faktúra, ku ktorej patrí dobropis alebo náhrada (prázdne = doklad ju neuvádza). */
  relatedInvoice: string
  /** Dobropis: tovar sa vrátil dodávateľovi, alebo ostal vo firme; null = doklad to neuvádza. */
  goodsReturned: boolean | null
}

const MONEY = String.raw`(-?\s?[\d.,]+)`
const ITEM = new RegExp(String.raw`^(\d{3})\.(\d{2})\.?\s+(\S+)\s+(\d+)\s+\S+\s+${MONEY}(?:\s+([A-Z]{3}))?\s+${MONEY}(?:\s+[A-Z]{3})?$`)
const LINE_DISCOUNT = /^(?:Discount\s+)?[\d.,]+\s*%\s+-?\s*([\d.,]+)(?:\s+[A-Z]{3})?$/
const INVOICE_DISCOUNT = /^[\d.,]+\s*%\s*(?:Discount|Rabatt):\s*-?\s*([\d.,]+)/
const GOODS_TOTAL = /^(?:Value of goods|Warenwert):\s*([\d.,]+)/
const PAYMENT = /^(?:\D+\s)?([\d.,]+)\s+[A-Z]{3}(?:\s+\D+)?$/
// Riadky, ktorými sa končí popis položky: medzisúčet, súčty, pätička a hlavička ďalšej strany.
const END_OF_ITEM =
  /^(Amount carried forward|Übertrag|Value of goods|Warenwert|Thomann GmbH|thomann,|Pos\.\s+Article|PosNr\b|#_|(Invoice|Credit Note) Nr|Rechnungs-Nr|Lieferschein|Page \d+ of|Seite \d+)/i
// Od tohto riadku po koniec dokladu je tovar, ktorý dodávateľ iba avizuje.
const SENT_LATER = /^(The following items will be dispatched|Folgende (Artikel|Positionen))/i
const REPLACEMENT = /\breplacement for (your item|the returned goods|the missing item)/i
/** Kódy, ktoré nie sú tovar: doprava a poznámka k inej položke dokladu. */
const SHIPPING_CODE = '10'
const NOTE_CODE = '342'
const NAME_LIMIT = 60
// Tovar, ktorý sa pod jedným názvom predáva vo viacerých rozmeroch.
const SOLD_BY_SIZE = /\b(sling|strap|extension)\b/i
const SIZE = /(\d+(?:[.,]\d+)?)\s?(mm|cm|mtr|m|met(?:er|re)s?)\b(?!²)/gi
const BOX_SIZE = /(\d+(?:[.,]\d+)?)\s?x\s?(\d+(?:[.,]\d+)?)\s?x\s?(\d+(?:[.,]\d+)?)\s?(mm|cm)\b/i

/** „1.234,56“ → 123456 centov */
const cents = (value: string) => Math.round(Number(value.replace(/[\s.]/g, '').replace(',', '.')) * 100)
const money = (value: number) => Math.round(value) / 100

/** Rozmer z popisu: „60 x 40 x 40 cm“ pri kufri, inak šírka a dĺžka („25 mm x 4 m“) alebo len dĺžka. */
function sizeOf(name: string, description: string) {
  if (/\bcase\b/i.test(name)) {
    const box = BOX_SIZE.exec(description)
    return box ? `${box[1]} x ${box[2]} x ${box[3]} ${box[4]}` : ''
  }
  const found = [...description.slice(0, 140).matchAll(SIZE)].map((match) => {
    const unit = match[2].toLowerCase()
    return { value: match[1].replace(/[.,]0+$/, ''), unit: unit === 'mm' || unit === 'cm' ? unit : 'm' }
  })
  const length = found.find((size) => size.unit === 'm')
  if (!length) return ''
  const width = found.find((size) => size.unit !== 'm')
  return `${width ? `${width.value} ${width.unit} x ` : ''}${length.value} m`
}

/**
 * Popis na doklade je celý odsek: „Výrobca Model - opis, ďalšie parametre…“.
 * Názov je jeho začiatok po prvú čiarku, bodkočiarku alebo pomlčku s medzerou;
 * ak je aj tak dlhý, skráti sa na koniec prvej vety.
 */
export function shortName(description: string) {
  // Rozbalený alebo vystavený tovar má pred názvom „B-Stock with full warranty,“.
  const bStock = /^B-Stock\b[^,]*,\s*/i.exec(description)
  const text = description.slice(bStock?.[0].length ?? 0)
  // Čiarka medzi číslicami je desatinná („Kábel 3,0 m“), tam sa názov nekončí.
  const [first = '', second = ''] = text.split(/;|,(?!\d)|\s*-\s+|\s–\s/).map((part) => part.trim())
  let name = first
  // Jediné slovo pred čiarkou je iba značka: „Výrobca, Model 200, …“.
  if (!/\s/.test(first) && second) name = `${first} ${second}`
  // Krátke označenie za pomlčkou rozlišuje varianty: „Model 10 - SB, …“.
  else if (/^\S{1,4}$/.test(second) && text.startsWith(`${first} - ${second}`)) name = `${first} - ${second}`
  if (name.length > NAME_LIMIT) {
    const sentenceEnd = name.search(/\.\s+\p{Lu}|:\s/u)
    if (sentenceEnd > 0) name = name.slice(0, sentenceEnd)
  }
  if (name.length > NAME_LIMIT) {
    const phrase = name.slice(15).search(/\s(offers|is|are|with|for|designed|suitable|made)\s/)
    if (phrase >= 0) name = name.slice(0, 15 + phrase)
  }
  name = name
    .replace(/\s*\([^)]*$/, '')
    .replace(/(\s+(containing|consisting of|bestehend aus))?[\s:.]*$/i, '')
  // Bez čísla modelu by sa rôzne veľkosti toho istého tovaru volali rovnako.
  if (!/\d\s?(mm|cm|m)\b/i.test(name) && (!/\d/.test(name) || SOLD_BY_SIZE.test(name))) {
    const size = sizeOf(name, text.slice(name.length))
    if (size) name = `${name} ${size}`
  }
  return (bStock ? `${name} B-Stock` : name).slice(0, 200).trim()
}

export function looksLikeThomann(lines: string[]) {
  return lines.some((line) => /\bthomann (GmbH|e\. ?K\.)|^thomann,|musikhaus thomann/i.test(line))
}

type RawItem = {
  position: string
  part: string
  articleNumber: string
  quantity: number
  listPrice: number
  /** V centoch, po zľave na riadku. */
  amount: number
  discount: number
  description: string[]
  later: boolean
}

function readItems(lines: string[]) {
  const items: RawItem[] = []
  let current: RawItem | null = null
  let currency = 'EUR'
  let later = false
  for (const line of lines) {
    const item = ITEM.exec(line)
    if (item) {
      const [, position, part, articleNumber, quantity, listPrice, code, amount] = item
      current = { position, part, articleNumber, quantity: Number(quantity), listPrice: cents(listPrice) / 100, amount: cents(amount), discount: 0, description: [], later }
      if (code) currency = code
      items.push(current)
      continue
    }
    if (SENT_LATER.test(line)) {
      later = true
      current = null
      continue
    }
    const discount = LINE_DISCOUNT.exec(line)
    const last = items.at(-1)
    if (discount && last) {
      last.discount += cents(discount[1])
      last.amount -= cents(discount[1])
    } else if (END_OF_ITEM.test(line)) current = null
    else current?.description.push(line)
  }
  return { items, currency }
}

/** Rozdelí zľavu na riadky podľa ich ceny tak, aby súčet sedel na cent. */
function spreadDiscount(amounts: number[], discount: number) {
  const base = amounts.reduce((sum, amount) => sum + amount, 0)
  if (base <= 0 || discount === 0) return amounts
  const result = amounts.map((amount) => amount - Math.round((discount * amount) / base))
  // Zvyšok po zaokrúhlení patrí najdrahšiemu riadku, tam ho najmenej vidno.
  const largest = amounts.indexOf(Math.max(...amounts))
  result[largest] += base - discount - result.reduce((sum, amount) => sum + amount, 0)
  return result
}

/** Suma na úhradu; dve platby (napr. dobierka a zápočet dobropisu) sa sčítajú. Null = doklad platbu nemá. */
function readPaid(lines: string[]) {
  const start = lines.findIndex((line) => /^(Method of payment|Zahlungsart)/.test(line))
  if (start < 0) return null
  let paid: number | null = null
  for (const line of lines.slice(start + 1)) {
    const payment = PAYMENT.exec(line)
    if (!payment) break
    paid = (paid ?? 0) + cents(payment[1])
  }
  return paid
}

export function parseThomannDocument(rawLines: string[]): ParsedDocument {
  const lines = rawLines.map((line) => line.trim())
  const text = lines.join('\n')
  const { items: raw, currency } = readItems(lines)
  const delivered = raw.filter((item) => !item.later)

  const credit = /(?:Credit Note Nr\.?|Gutschrifts?-?\s?Nr\.?)\s*:?\s*(\d+)/i.exec(text)
  const number = credit ?? /(?:Invoice Nr\.?|Rechnungs-Nr\.?)\s*:?\s*(\d+)/i.exec(text)
  const date = /^(?:Date|Datum):\s*(\d{2})\.(\d{2})\.(\d{4})/m.exec(text)
  const replacement = REPLACEMENT.test(text)
  const related = /from invoice\s+(\d+)/i.exec(text)

  const isShipping = (item: RawItem) => item.articleNumber === SHIPPING_CODE || /^(International )?(Shipping|Versand)/i.test(item.description[0] ?? '')
  const invoiceDiscount = cents(lines.map((line) => INVOICE_DISCOUNT.exec(line)?.[1]).find(Boolean) ?? '0')
  // Zľava na celý doklad sa na dopravu nevzťahuje.
  const discounted = delivered.filter((item) => !isShipping(item))
  const spread = spreadDiscount(discounted.map((item) => item.amount), invoiceDiscount)
  const amounts = new Map(delivered.map((item) => [item, item.amount]))
  discounted.forEach((item, index) => amounts.set(item, spread[index]))

  const sum = delivered.reduce((total, item) => total + item.amount, 0)
  const printed = cents(lines.map((line) => GOODS_TOTAL.exec(line)?.[1]).find(Boolean) ?? '0')
  const paid = readPaid(lines)
  const total = paid ?? printed - invoiceDiscount

  const nameOf = (item: RawItem) => shortName(item.description.join(' ')) || tf('Tovar {0}', item.articleNumber)
  const sets = new Set(delivered.filter((item) => item.part !== '00').map((item) => item.position))
  const items: ParsedItem[] = []
  const later: ParsedDocument['later'] = raw.filter((item) => item.later).map((item) => ({ name: nameOf(item), quantity: item.quantity }))

  for (const item of delivered) {
    const amount = amounts.get(item)!
    const row = { description: item.description.join(' '), quantity: item.quantity, listPrice: item.listPrice, amount: money(amount), unitPrice: money(amount / item.quantity) }
    if (item.articleNumber === NOTE_CODE) {
      // „Please note: Position 002.00 (…) has already been charged…“ – poznámka patrí k inej položke.
      const target = /Position (\d{3})\.(\d{2})/.exec(item.description.join(' '))
      const goods = raw.find((other) => target && other !== item && other.position === target[1] && other.part === target[2])
      if (goods && amount > 0) items.push({ ...row, kind: 'prepaid', articleNumber: '', name: tf('{0} (zaplatené, príde neskôr)', nameOf(goods)) })
      else if (goods && !goods.later) later.push({ name: nameOf(goods), quantity: item.quantity })
      else if (amount > 0) items.push({ ...row, kind: 'prepaid', articleNumber: '', name: nameOf(item) })
    } else if (isShipping(item)) {
      items.push({ ...row, kind: 'shipping', articleNumber: '', name: tx('Doprava a poštovné') })
    } else {
      const kind: ParsedItemKind = item.part === '00' && sets.has(item.position) ? 'set' : replacement ? 'replacement' : 'goods'
      items.push({ ...row, kind, articleNumber: item.articleNumber, name: nameOf(item) })
    }
  }

  return {
    type: credit ? 'credit' : 'invoice',
    supplier: 'Thomann',
    number: number?.[1] ?? '',
    date: date ? `${date[3]}-${date[2]}-${date[1]}` : null,
    currency,
    items,
    discount: money(delivered.reduce((total, item) => total + item.discount, 0) + invoiceDiscount),
    total: money(total),
    difference: money(sum - printed),
    later,
    relatedInvoice: (credit || replacement ? related?.[1] : '') ?? '',
    goodsReturned: !credit ? null : /for the returned item/i.test(text) ? true : /do not send back/i.test(text) ? false : null,
  }
}
