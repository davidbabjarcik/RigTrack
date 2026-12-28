import { z } from 'zod'
import { EQUIPMENT_KINDS } from '@/features/equipment/model'
import { formatMoney } from '@/lib/format'
import { tf, tx } from '@/lib/i18n'

export const CURRENCIES = ['EUR', 'CZK', 'USD', 'GBP'] as const

// Zodpovedá režimom funkcie create_order v migráciách.
export const ITEM_MODES = ['separate', 'bulk', 'existing', 'link', 'none', 'covered', 'shipping'] as const
export type ItemMode = (typeof ITEM_MODES)[number]

export const MODE_LABELS: Record<ItemMode, string> = {
  separate: 'Nová technika — každý kus zvlášť',
  bulk: 'Nová technika — jedna položka s počtom',
  existing: 'Pripočítať k existujúcej technike',
  link: 'Už to mám v technike – len prepojiť (faktúra ku kusom)',
  none: 'Nepridávať do techniky (len evidovať nákup)',
  covered: 'Set, náhrada alebo platba vopred (technika je z iného riadku)',
  shipping: 'Doprava, poštovné alebo poplatok',
}

/** Položky, z ktorých technika nevzniká nikdy, nech je pri nákupe nastavené čokoľvek. */
export const NOTHING_ADDED: readonly ItemMode[] = ['link', 'covered', 'shipping']

/** Najviac kusov, ktoré sa dajú naraz založiť ako samostatné položky. */
export const MAX_SEPARATE = 200

const text = (max: number) => z.string().trim().max(max, { error: () => tf('Najviac {0} znakov', max) })

/** Odkiaľ je nákup: z obchodu, alebo z bazáru či inzerátu (aj zahraničného). */
export const ORDER_SOURCES = ['shop', 'marketplace'] as const
export type OrderSource = (typeof ORDER_SOURCES)[number]

export const SOURCE_LABELS: Record<OrderSource, string> = { shop: 'Obchod', marketplace: 'Bazár / inzerát' }

/** Bazáre a inzertné portály, ktoré formulár ponúkne; dá sa napísať aj iný. */
export const MARKETPLACES = [
  'Bazoš.sk',
  'Bazoš.cz',
  'Bazoš.at',
  'Bazoš.pl',
  'Hudebnibazar.cz',
  'Sbazar.cz',
  'Kleinanzeigen',
  'Willhaben',
  'eBay',
  'Reverb',
  'Marktplaats',
  'Allegro',
  'OLX',
  'Facebook Marketplace',
]

const itemSchema = z
  .object({
    name: text(200).min(1, 'Zadajte názov'),
    articleNumber: text(60),
    quantity: z.number('Zadajte počet').int('Celé číslo').min(1, 'Aspoň 1').max(100000),
    unitPrice: z.number('Zadajte cenu').min(0, 'Cena nemôže byť záporná'),
    mode: z.enum(ITEM_MODES),
    equipmentId: z.string(),
    /** Pri prepojení: ktoré kusy (napr. „1-4“); prázdne = celá položka. */
    unitNumbers: z.string().max(400).optional(),
    equipmentName: text(120),
    /** Názov kategórie; neexistujúca sa pri uložení založí. */
    category: text(80),
    kind: z.enum(EQUIPMENT_KINDS),
  })
  .superRefine((item, ctx) => {
    if ((item.mode === 'existing' || item.mode === 'link') && !item.equipmentId) {
      ctx.addIssue({ code: 'custom', path: ['equipmentId'], message: 'Vyberte techniku' })
    }
    if (item.mode === 'separate' && item.quantity > MAX_SEPARATE) {
      ctx.addIssue({
        code: 'custom',
        path: ['quantity'],
        message: tf('Zvlášť možno založiť najviac {0} kusov; zvoľte položku s počtom', MAX_SEPARATE),
      })
    }
  })

export const orderSchema = z.object({
  source: z.enum(ORDER_SOURCES),
  supplier: text(120).min(1, 'Zadajte dodávateľa'),
  /** Meno predajcu pri bazári. */
  seller: text(120),
  orderNumber: text(80),
  orderedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Zadajte dátum'),
  currency: z.enum(CURRENCIES),
  note: text(2000),
  items: z.array(itemSchema).min(1, 'Pridajte aspoň jednu položku'),
  /** Kto objednal (člen firmy); prázdne = ten, kto zapisuje. */
  orderedBy: z.string().optional(),
  /** Nie pre nás: kúpené pre klienta / kolegu – nezaráta sa do našich nákladov. */
  forUs: z.boolean().optional(),
  forWhom: text(120).optional(),
  /** Firma z kontaktov, pre ktorú to bolo; meno ostáva v `forWhom`. */
  forPartnerId: z.string().nullable().optional(),
  /** Vypnuté = žiadna položka sa nepridá do techniky. */
  addToStock: z.boolean().optional(),
  hasInvoice: z.boolean().optional(),
  /** Suma podľa dokladu a zľava na ňom; vyplní ich načítanie z PDF. */
  documentTotal: z.number().min(0).nullable().optional(),
  discount: z.number().min(0).optional(),
})

export type OrderFormValues = z.infer<typeof orderSchema>
export type OrderItemValues = OrderFormValues['items'][number]

/** Údaje o nákupe, ktoré platia, kým ich človek nezmení. */
export const newOrderFlags = (userId: string) => ({ orderedBy: userId, forUs: true, forWhom: '', forPartnerId: null, addToStock: true, hasInvoice: true })

export const EMPTY_ITEM: OrderItemValues = {
  name: '',
  articleNumber: '',
  quantity: 1,
  unitPrice: 0,
  mode: 'separate',
  equipmentId: '',
  equipmentName: '',
  category: '',
  kind: 'general',
}

/**
 * Odkaz na tovar u dodávateľa podľa kódu tovaru. Zatiaľ iba Thomann: hľadanie podľa čísla
 * artiklu ho presmeruje do obchodu v jazyku návštevníka. Pre iných dodávateľov null.
 */
export function supplierProductUrl(supplier: string, articleNumber: string) {
  const code = articleNumber.trim()
  if (!code || !/thomann/i.test(supplier)) return null
  return `https://www.thomann.de/intl/search_dir.html?sw=${encodeURIComponent(code)}`
}

/** „1 položka“, „3 položky“, „8 položiek“ */
export function itemsLabel(count: number) {
  if (count === 1) return tx('1 položka')
  if (count >= 2 && count <= 4) return tf('{0} položky', count)
  return tf('{0} položiek', count)
}

/** Súčet v centoch, aby sa nesčítavali chyby zaokrúhlenia desatinných čísel. */
export function orderTotal(items: { quantity: number; unitPrice: number }[]) {
  const cents = items.reduce((sum, item) => {
    const line = Math.round(item.unitPrice * 100) * item.quantity
    return sum + (Number.isFinite(line) ? line : 0)
  }, 0)
  return cents / 100
}

/**
 * Suma podľa dokladu, kým sa od nej riadky líšia len zaokrúhlením cien za kus (najviac pol centa na kus).
 * Keď človek riadky zmenil, suma dokladu už neplatí a ráta sa ich súčet.
 */
export function exactTotal(items: { quantity: number; unitPrice: number }[], documentTotal: number | null | undefined) {
  if (documentTotal == null) return null
  const pieces = items.reduce((sum, item) => sum + (Number.isFinite(item.quantity) ? item.quantity : 0), 0)
  return Math.abs(orderTotal(items) - documentTotal) <= pieces * 0.005 + 0.02 ? documentTotal : null
}

/** Čo sa s tovarom daného kódu urobilo naposledy; predvolí sa to aj pri ďalšom importe. */
export type RememberedArticle = {
  mode: ItemMode
  /** Technika, ku ktorej sa tovar pripísal (iba pri bulk/existing a ak ešte existuje). */
  equipmentId: string | null
  /** Názov kategórie riadku. */
  category: string
}

export type OrderSummary = {
  id: string
  source: OrderSource
  supplier: string
  seller: string
  /** Nepovinná fotka nákupu (tovar, inzerát, bloček). */
  photoPath: string
  orderNumber: string
  orderedAt: string
  currency: string
  note: string
  itemCount: number
  total: number
  /** Údaje z 0060; bez migrácie predvolené (pre nás, do techniky, s faktúrou). */
  createdAt?: string
  orderedBy?: string | null
  forUs?: boolean
  forWhom?: string
  addToStock?: boolean
  hasInvoice?: boolean
  /** Z 0230: doprava a poplatky, zľava na doklade a vrátené dobropismi; bez migrácie nula. */
  shipping?: number
  discount?: number
  credited?: number
  forPartnerId?: string | null
  /** Kto a kedy zmenil údaje nákupu po zapísaní (0231). */
  editedAt?: string | null
  editedByName?: string
  /** Položky, ktoré neboli pre nás; undefined = databáza ich ešte nepozná (0231). */
  others?: PurchaseShare[]
}

/** Časť nákupu pre niekoho iného. */
export type PurchaseShare = { whom: string; partnerId: string | null; amount: number }

const round = (amount: number) => Math.round(amount * 100) / 100

/** Koľko nákup naozaj stál: suma dokladu bez dobropisov. */
export const netTotal = (order: Pick<OrderSummary, 'total' | 'credited'>) => round(order.total - (order.credited ?? 0))

/** Čo z nákupu nebolo pre nás a pre koho: celý nákup, alebo jeho jednotlivé položky. */
export function othersOf(order: OrderSummary): PurchaseShare[] {
  if (order.forUs === false) return [{ whom: order.forWhom ?? '', partnerId: order.forPartnerId ?? null, amount: netTotal(order) }]
  return order.others ?? []
}

/** Koľko nákup stál nás: bez dobropisov a bez toho, čo bolo pre niekoho iného. */
export const ourCost = (order: OrderSummary) => Math.max(0, round(netTotal(order) - othersOf(order).reduce((sum, share) => sum + share.amount, 0)))

export const ORDER_SORTS = ['ordered_desc', 'ordered_asc', 'created_desc', 'created_asc', 'total_desc', 'total_asc'] as const
export type OrderSort = (typeof ORDER_SORTS)[number]
export const ORDER_SORT_LABELS: Record<OrderSort, string> = {
  ordered_desc: 'Dátum kúpy – najnovšie',
  ordered_asc: 'Dátum kúpy – najstaršie',
  created_desc: 'Naposledy pridané',
  created_asc: 'Najskôr pridané',
  total_desc: 'Najvyššia cena',
  total_asc: 'Najnižšia cena',
}

export const ORDER_FLAGS = ['noInvoice', 'noStock', 'credited', 'shipping', 'discount'] as const
export const ORDER_FLAG_LABELS: Record<(typeof ORDER_FLAGS)[number], string> = {
  noInvoice: 'Bez faktúry',
  noStock: 'Nepridané do techniky',
  credited: 'S dobropisom',
  shipping: 'S dopravou alebo poplatkom',
  discount: 'So zľavou',
}

export type OrderFilter = {
  search: string
  orderedBy: string
  /** „us“ = pre nás, „others“ = nie pre nás. */
  forWhom: '' | 'us' | 'others'
  source: '' | OrderSource
  year: string
  /** Názov obchodu či bazáru; veľkosť písmen nerozhoduje. */
  supplier: string
  /** „noInvoice“ = bez faktúry, „noStock“ = nepridané do techniky, „credited“ = s dobropisom, „shipping“ = s dopravou. */
  flag: '' | (typeof ORDER_FLAGS)[number]
  sort: OrderSort
}

export const NO_ORDER_FILTER: OrderFilter = { search: '', orderedBy: '', forWhom: '', source: '', year: '', supplier: '', flag: '', sort: 'ordered_desc' }

export const ORDER_LINK_KEYS = ['q', 'supplier', 'year', 'flag', 'for', 'by'] as const

/** Filter z odkazu v štatistikách, napr. /orders?supplier=Thomann&year=2026; bez parametrov null. */
export function orderFilterFromLink(params: URLSearchParams): OrderFilter | null {
  if (!ORDER_LINK_KEYS.some((key) => params.has(key))) return null
  return {
    ...NO_ORDER_FILTER,
    search: params.get('q') ?? '',
    supplier: params.get('supplier') ?? '',
    orderedBy: params.get('by') ?? '',
    year: /^\d{4}$/.test(params.get('year') ?? '') ? params.get('year')! : '',
    flag: ORDER_FLAGS.find((flag) => flag === params.get('flag')) ?? '',
    forWhom: (['us', 'others'] as const).find((value) => value === params.get('for')) ?? '',
  }
}

/** Odkaz na zoznam nákupov s nastaveným filtrom; prázdne hodnoty sa vynechajú. */
export function ordersLink(filter: Partial<Record<(typeof ORDER_LINK_KEYS)[number], string>>) {
  const params = new URLSearchParams(Object.entries(filter).filter(([, value]) => value))
  return params.size > 0 ? `/orders?${params}` : '/orders'
}

/** Ten istý obchod napísaný rôzne („THOMANN“, „Thomann “) sa ráta spolu. */
export const supplierKey = (name: string) => name.trim().toLowerCase()

/** Obchody a bazáre, v ktorých firma nakupovala, podľa abecedy. */
export const supplierNames = (orders: OrderSummary[]) =>
  [...new Map(orders.map((order) => [supplierKey(order.supplier), order.supplier.trim()])).values()].sort((a, b) => a.localeCompare(b, 'sk'))

const plainText = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function filterOrders(orders: OrderSummary[], filter: OrderFilter) {
  const words = plainText(filter.search).split(/\s+/).filter(Boolean)
  const found = orders.filter((order) => {
    if (filter.orderedBy && order.orderedBy !== filter.orderedBy) return false
    if (filter.forWhom === 'us' && order.forUs === false) return false
    if (filter.forWhom === 'others' && othersOf(order).length === 0) return false
    if (filter.source && order.source !== filter.source) return false
    if (filter.year && !order.orderedAt.startsWith(filter.year)) return false
    if (filter.supplier && supplierKey(order.supplier) !== supplierKey(filter.supplier)) return false
    if (filter.flag === 'noInvoice' && order.hasInvoice !== false) return false
    if (filter.flag === 'noStock' && order.addToStock !== false) return false
    if ((filter.flag === 'credited' || filter.flag === 'shipping' || filter.flag === 'discount') && !order[filter.flag]) return false
    const haystack = plainText([order.supplier, order.seller, order.orderNumber, order.note, ...othersOf(order).map((share) => share.whom)].join(' '))
    return words.every((word) => haystack.includes(word))
  })
  const [field, direction] = filter.sort.split('_') as ['ordered' | 'created' | 'total', 'asc' | 'desc']
  const sign = direction === 'asc' ? 1 : -1
  const key = (order: OrderSummary) => (field === 'ordered' ? order.orderedAt : field === 'created' ? (order.createdAt ?? order.orderedAt) : netTotal(order))
  return [...found].sort((a, b) => {
    const x = key(a)
    const y = key(b)
    return sign * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y)))
  })
}

/** Súčty podľa meny – nákupy môžu byť v rôznych menách. */
export type Totals = Record<string, number>
type Group = { count: number; totals: Totals }
type Extras = { shipping: Totals; credited: Totals; discount: Totals }

export type PurchaseYear = Group & Extras & {
  year: string
  /** Obchod, v ktorom sa v tom roku minulo najviac. */
  topSupplier: string
}

export type OrderStats = Extras & {
  /** Nákupy pre nás, aj keď niektoré ich položky boli pre iných. */
  oursCount: number
  /** Minuté pre nás po odrátaní dobropisov. */
  totals: Totals
  /** Kúpené pre iných, spolu a podľa toho, pre koho. */
  forOthers: Totals
  byRecipient: (Group & { name: string; partnerId: string | null })[]
  byYear: PurchaseYear[]
  byMonth: (Group & { month: string })[]
  bySupplier: (Group & { name: string })[]
  byOrderer: (Group & { id: string | null })[]
}

function sumUp(rows: { currency: string; amount: number }[]) {
  const totals: Totals = {}
  for (const { currency, amount } of rows) if (amount) totals[currency] = round((totals[currency] ?? 0) + amount)
  return totals
}

function groupBy<T, K>(rows: T[], keyOf: (row: T) => K) {
  const groups = new Map<K, T[]>()
  for (const row of rows) {
    const found = groups.get(keyOf(row))
    if (found) found.push(row)
    else groups.set(keyOf(row), [row])
  }
  return [...groups]
}

/** Suma, podľa ktorej sa radí: eurá, inak prvá mena. */
export const mainAmount = (totals: Totals) => totals.EUR ?? Object.values(totals)[0] ?? 0
const byAmount = (a: Group, b: Group) => mainAmount(b.totals) - mainAmount(a.totals)

const sumOf = (orders: OrderSummary[], amountOf: (order: OrderSummary) => number) => sumUp(orders.map((order) => ({ currency: order.currency, amount: amountOf(order) })))
const group = (orders: OrderSummary[]): Group => ({ count: orders.length, totals: sumOf(orders, ourCost) })
const extras = (orders: OrderSummary[]): Extras => ({
  shipping: sumOf(orders, (order) => order.shipping ?? 0),
  credited: sumOf(orders, (order) => order.credited ?? 0),
  discount: sumOf(orders, (order) => order.discount ?? 0),
})
const suppliersOf = (orders: OrderSummary[]) =>
  groupBy(orders, (order) => supplierKey(order.supplier))
    .map(([, found]) => ({ name: found[0].supplier.trim(), ...group(found) }))
    .sort(byAmount)

/** Štatistiky nákupov: súčty (pre nás aj pre iných), po rokoch, mesiacoch, obchodoch a objednávateľoch. */
export function orderStats(orders: OrderSummary[]): OrderStats {
  const ours = orders.filter((order) => order.forUs !== false)
  const shares = orders.flatMap((order) => othersOf(order).map((share) => ({ ...share, currency: order.currency })))
  return {
    oursCount: ours.length,
    totals: group(ours).totals,
    ...extras(ours),
    forOthers: sumUp(shares),
    byRecipient: groupBy(shares, (share) => share.partnerId ?? plainText(share.whom).trim())
      .map(([, found]) => ({ name: found[0].whom, partnerId: found[0].partnerId, count: found.length, totals: sumUp(found) }))
      .sort(byAmount),
    byYear: groupBy(ours, (order) => order.orderedAt.slice(0, 4))
      .map(([year, found]) => ({ year, ...group(found), ...extras(found), topSupplier: suppliersOf(found)[0].name }))
      .sort((a, b) => b.year.localeCompare(a.year)),
    byMonth: groupBy(ours, (order) => order.orderedAt.slice(0, 7))
      .map(([month, found]) => ({ month, ...group(found) }))
      .sort((a, b) => b.month.localeCompare(a.month)),
    bySupplier: suppliersOf(ours),
    byOrderer: groupBy(ours, (order) => order.orderedBy ?? null)
      .map(([id, found]) => ({ id, ...group(found) }))
      .sort(byAmount),
  }
}

export type OrderLine = {
  id: string
  name: string
  articleNumber: string
  quantity: number
  unitPrice: number
  categoryId: string | null
  equipment: { equipmentId: string; quantity: number; unitNumbers: number[] }[]
  /** Ako položka súvisí s technikou (0083: „link“ = prepojená s existujúcou bez pripočítania). */
  mode: ItemMode
  /** Dodatočne označená ako kúpená pre niekoho iného (0231). */
  forUs: boolean
  /** Koľko kusov preto odišlo z techniky. */
  takenOut: number
  forWhom: string
  forPartnerId: string | null
  editedAt: string | null
  editedByName: string
}

export type StockEffect = { name: string; taken: number; left: number }

/** Čo sa stane s technikou, keď položky neboli pre nás; `left` 0 = ide do koša. Prepojená technika ostáva. */
export function stockEffects(lines: Pick<OrderLine, 'mode' | 'forUs' | 'equipment'>[], equipment: { id: string; name: string; quantity: number }[]): StockEffect[] {
  const taken = new Map<string, number>()
  for (const line of lines) {
    if (!line.forUs || !['separate', 'bulk', 'existing'].includes(line.mode)) continue
    for (const link of line.equipment) taken.set(link.equipmentId, (taken.get(link.equipmentId) ?? 0) + link.quantity)
  }
  const effects: StockEffect[] = []
  for (const [id, count] of taken) {
    const piece = equipment.find((item) => item.id === id)
    if (!piece) continue
    const effect = { name: piece.name, taken: Math.min(count, piece.quantity), left: Math.max(0, piece.quantity - count) }
    // Kusy evidované zvlášť majú rovnaký názov, v zozname stačí ich počet.
    const same = effect.left === 0 && effects.find((other) => other.name === effect.name && other.left === 0)
    if (same) same.taken += effect.taken
    else effects.push(effect)
  }
  return effects
}

/** Dobropis k nákupu: koľko sa vrátilo a za čo. Počet kusov v technike nemení. */
export type OrderCredit = {
  id: string
  number: string
  creditedOn: string
  amount: number
  /** Tovar sa vrátil dodávateľovi, alebo ostal u nás; null = neuvedené. */
  goodsReturned: boolean | null
  items: CreditItem[]
  note: string
}

export type CreditItem = { name: string; articleNumber: string; quantity: number; amount: number }

export type CreditValues = Omit<OrderCredit, 'id'>

export type OrderDetail = OrderSummary & { lines: OrderLine[]; credits: OrderCredit[] }

export type Purchase = {
  orderId: string
  source: OrderSource
  supplier: string
  seller: string
  orderedAt: string
  currency: string
  quantity: number
  unitPrice: number
  articleNumber: string
  /** Ktoré kusy nákup pokrýva (pri prepojení s existujúcou technikou); prázdne = bez čísel. */
  unitNumbers: number[]
  /** K objednávke je faktúra. */
  hasInvoice: boolean
}

/** Riadok objednávky nájdený hľadaním naprieč objednávkami (história cien). */
export type FoundLine = {
  id: string
  orderId: string
  name: string
  articleNumber: string
  quantity: number
  unitPrice: number
  supplier: string
  orderedAt: string
  currency: string
}

/** „1 200,00 € + 300,00 Kč“ – súčty vo viacerých menách. */
export function formatTotals(totals: Record<string, number>) {
  const entries = Object.entries(totals)
  if (entries.length === 0) return formatMoney(0, 'EUR')
  return entries.map(([currency, amount]) => formatMoney(amount, currency)).join(' + ')
}

/**
 * Riadky objednávky z „Treba kúpiť“: pripočítajú sa k existujúcej technike a počet je taký, aby zásoba bola
 * po nákupe nad hranicou (aspoň 1). Neznáme id sa vynechajú; bez nich jeden prázdny riadok.
 */
export function restockItems(
  equipment: { id: string; name: string; kind: string; quantity: number; minQuantity: number | null; categoryId: string | null; attributes?: { thomannCode?: string } }[],
  categories: { id: string; name: string }[],
  ids: string[],
): OrderItemValues[] {
  const rows = ids
    .map((id) => equipment.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .map((item) => ({
      ...EMPTY_ITEM,
      name: item.name,
      quantity: Math.max(1, (item.minQuantity ?? 0) - item.quantity + 1),
      mode: 'existing' as const,
      equipmentId: item.id,
      equipmentName: item.name,
      category: categories.find((category) => category.id === item.categoryId)?.name ?? '',
      kind: item.kind as OrderItemValues['kind'],
      // Thomann číslo zadané pri technike sa predvyplní ako kód tovaru.
      articleNumber: item.attributes?.thomannCode ?? '',
    }))
  return rows.length > 0 ? rows : [EMPTY_ITEM]
}
