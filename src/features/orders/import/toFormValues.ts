import { formatMoney } from '@/lib/format'
import { CURRENCIES, EMPTY_ITEM, type CreditValues, type ItemMode, type OrderFormValues, type RememberedArticle } from '../model'
import { guessGearKind } from './gearKind'
import type { ParsedDocument, ParsedItem } from './thomann'
import { tf } from '@/lib/i18n'

/** Ten istý tovar za tú istú cenu na dvoch riadkoch je jedna položka, aby z neho nevznikla technika dvakrát. */
function mergeRepeated(items: ParsedItem[]) {
  const merged: ParsedItem[] = []
  for (const item of items) {
    const same = merged.find((other) => item.kind === 'goods' && other.kind === 'goods' && other.articleNumber === item.articleNumber && other.unitPrice === item.unitPrice)
    if (same) Object.assign(same, { quantity: same.quantity + item.quantity, amount: same.amount + item.amount })
    else merged.push({ ...item })
  }
  return merged
}

/**
 * Predvyplní formulár objednávky z prečítanej faktúry.
 *
 * Pri tovare, ktorý už raz prišiel (podľa kódu), sa zopakuje minulé rozhodnutie:
 * spotrebný materiál sa znova nepridá do techniky, kusy evidované zvlášť sa znova
 * založia zvlášť a tovar na množstvo sa pripočíta k tej istej položke.
 * Nový tovar: 1 kus = samostatná položka, viac kusov = jedna položka s počtom.
 * `repeated` sú kódy, ktoré prídu aj na ďalšej práve nahrávanej faktúre – tie dostanú položku s počtom hneď.
 * Hlavička setu, platba vopred a náhrada za reklamovaný kus sa do techniky nepridávajú.
 * Používateľ všetko pred uložením môže zmeniť.
 */
export function invoiceToFormValues(
  invoice: ParsedDocument,
  remembered: Map<string, RememberedArticle>,
  today: string,
  repeated: ReadonlySet<string> = new Set(),
): OrderFormValues {
  const currency = CURRENCIES.find((code) => code === invoice.currency) ?? 'EUR'
  const noteParts = []
  if (invoice.discount > 0) {
    noteParts.push(tf('Ceny za kus sú po zľave (zľava na faktúre spolu {0}).', formatMoney(invoice.discount, currency)))
  }
  if (invoice.later.length > 0) noteParts.push(tf('Príde neskôr: {0}.', invoice.later.map((item) => `${item.quantity}× ${item.name}`).join(', ')))
  if (invoice.relatedInvoice) noteParts.push(tf('Náhrada k faktúre {0}, do techniky sa nepridáva.', invoice.relatedInvoice))

  return {
    source: 'shop',
    supplier: invoice.supplier,
    seller: '',
    orderNumber: invoice.number,
    orderedAt: invoice.date ?? today,
    currency,
    note: noteParts.join(' '),
    documentTotal: invoice.total,
    discount: invoice.discount,
    items: mergeRepeated(invoice.items).map((item) => {
      const memory = remembered.get(item.articleNumber)
      let mode: ItemMode = item.quantity > 1 || repeated.has(item.articleNumber) ? 'bulk' : 'separate'
      let equipmentId = ''
      if (item.kind === 'shipping') {
        mode = 'shipping'
      } else if (item.kind !== 'goods') {
        mode = 'covered'
      } else if (memory?.mode === 'none' || memory?.mode === 'separate') {
        mode = memory.mode
      } else if (memory) {
        // Položka s počtom: pripočítať k nej, ak ešte existuje; inak ju založiť nanovo.
        mode = memory.equipmentId ? 'existing' : 'bulk'
        equipmentId = memory.equipmentId ?? ''
      }
      return {
        ...EMPTY_ITEM,
        name: item.name,
        articleNumber: item.articleNumber,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        mode,
        equipmentId,
        category: memory?.category ?? '',
        kind: guessGearKind(item.description),
      }
    }),
  }
}

/** Dobropis tak, ako sa zapíše k nákupu. */
export function toCreditValues(credit: ParsedDocument, today: string): CreditValues {
  return {
    number: credit.number,
    creditedOn: credit.date ?? today,
    amount: credit.total,
    goodsReturned: credit.goodsReturned,
    items: credit.items.map((item) => ({ name: item.name, articleNumber: item.articleNumber, quantity: item.quantity, amount: item.amount })),
    note: '',
  }
}
