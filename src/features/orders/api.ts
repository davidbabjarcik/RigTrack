import { resolveLookup } from '@/features/equipment/api'
import { storeCompanyPhoto } from '@/features/equipment/photo'
import { parseUnitRanges, type Lookup } from '@/features/equipment/model'
import { getSupabase } from '@/lib/supabase/client'
import { isMissingColumn, isMissingTable } from '@/lib/supabase/errors'
import {
  exactTotal,
  NOTHING_ADDED,
  type CreditValues,
  type FoundLine,
  type ItemMode,
  type OrderCredit,
  type OrderDetail,
  type OrderFormValues,
  type OrderSource,
  type OrderSummary,
  type Purchase,
  type RememberedArticle,
} from './model'

export const orderKeys = {
  list: (companyId: string) => ['company', companyId, 'orders'] as const,
  detail: (companyId: string, id: string) => ['company', companyId, 'orders', id] as const,
  creditNumbers: (companyId: string) => ['company', companyId, 'orders', 'credits'] as const,
  lineSearch: (companyId: string, query: string) => ['company', companyId, 'orders', 'lines', query] as const,
  purchases: (companyId: string, equipmentId: string) => ['company', companyId, 'equipment', equipmentId, 'purchases'] as const,
}

const OVERVIEW_COLUMNS = 'id, source, supplier, seller, photo_path, order_number, ordered_at, currency, note, item_count, total'
// Údaje z 0060 a z 0230 s 0231; bez migrácie sa objednávky načítajú bez nich.
let extraColumns = ', created_at, ordered_by, for_us, for_whom, add_to_stock, has_invoice'
let costColumns = ', shipping, discount, credited, for_partner_id, edited_at, edited_by_name, others'
const columns = () => OVERVIEW_COLUMNS + extraColumns + costColumns
/** Chýbajúci stĺpec sa nedá spoznať podľa kódu chyby, preto sa najprv vynechajú tie z novšej migrácie. */
function fallBack(error: { code?: string; message?: string } | null) {
  if (costColumns && isMissingColumn(error, 'credited')) costColumns = ''
  else if (extraColumns && isMissingColumn(error, 'for_us')) extraColumns = ''
  else return false
  return true
}

/** PostgREST vráti naraz najviac 1000 riadkov. */
const PAGE = 1000
/** Koľko kódov alebo id sa zmestí do jednej adresy. */
const IN_CHUNK = 100
const chunks = <T,>(values: T[]) => Array.from({ length: Math.ceil(values.length / IN_CHUNK) }, (_, index) => values.slice(index * IN_CHUNK, (index + 1) * IN_CHUNK))

type OverviewRow = {
  id: string
  source: OrderSource
  supplier: string
  seller: string
  photo_path: string
  order_number: string
  ordered_at: string
  currency: string
  note: string
  item_count: number
  total: number | string
  created_at?: string
  ordered_by?: string | null
  for_us?: boolean
  for_whom?: string
  add_to_stock?: boolean
  has_invoice?: boolean
  shipping?: number | string
  discount?: number | string
  credited?: number | string
  for_partner_id?: string | null
  edited_at?: string | null
  edited_by_name?: string
  others?: { whom: string; partner_id: string | null; amount: number }[]
}

function toSummary(row: OverviewRow): OrderSummary {
  return {
    id: row.id,
    source: row.source,
    supplier: row.supplier,
    seller: row.seller,
    photoPath: row.photo_path,
    orderNumber: row.order_number,
    orderedAt: row.ordered_at,
    currency: row.currency,
    note: row.note,
    itemCount: row.item_count,
    total: Number(row.total),
    createdAt: row.created_at,
    orderedBy: row.ordered_by ?? null,
    forUs: row.for_us ?? true,
    forWhom: row.for_whom ?? '',
    addToStock: row.add_to_stock ?? true,
    hasInvoice: row.has_invoice ?? true,
    shipping: Number(row.shipping ?? 0),
    discount: Number(row.discount ?? 0),
    credited: Number(row.credited ?? 0),
    forPartnerId: row.for_partner_id ?? null,
    editedAt: row.edited_at ?? null,
    editedByName: row.edited_by_name ?? '',
    others: row.others?.map((share) => ({ whom: share.whom, partnerId: share.partner_id, amount: Number(share.amount) })),
  }
}

export async function fetchOrders(companyId: string): Promise<OrderSummary[]> {
  const all: OrderSummary[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await getSupabase()
      .from('orders_overview')
      .select(columns())
      .eq('company_id', companyId)
      .order('ordered_at', { ascending: false })
      .order('id')
      .range(from, from + PAGE - 1)
    if (fallBack(error)) return fetchOrders(companyId)
    if (error) throw error
    all.push(...(data as unknown as OverviewRow[]).map(toSummary))
    if (data!.length < PAGE) return all
  }
}

export async function fetchOrder(companyId: string, id: string): Promise<OrderDetail | null> {
  const db = getSupabase()
  const [order, items, links, credits] = await Promise.all([
    db.from('orders_overview').select(columns()).eq('company_id', companyId).eq('id', id).maybeSingle(),
    fetchItems(companyId, id),
    fetchLinks(companyId, id),
    fetchCredits(companyId, id),
  ])
  if (fallBack(order.error)) return fetchOrder(companyId, id)
  const error = order.error ?? items.error ?? links.error
  if (error) throw error
  if (!order.data) return null

  const linkRows = links.data as unknown as { order_item_id: string; equipment_id: string; quantity: number; unit_numbers?: number[] }[]
  const itemRows = items.data as unknown as {
    id: string
    name: string
    article_number: string
    quantity: number
    unit_price: number | string
    category_id: string | null
    mode?: ItemMode
    for_us?: boolean
    for_whom?: string
    for_partner_id?: string | null
    edited_at?: string | null
    edited_by_name?: string
    order_item_equipment?: { quantity: number; taken_out: number | null }[]
  }[]
  return {
    ...toSummary(order.data as unknown as OverviewRow),
    lines: itemRows.map((row) => ({
      id: row.id,
      name: row.name,
      articleNumber: row.article_number,
      quantity: row.quantity,
      unitPrice: Number(row.unit_price),
      categoryId: row.category_id,
      mode: row.mode ?? 'none',
      forUs: row.for_us ?? true,
      // 0 = celá položka je v koši, inak o koľko kusov sa znížil počet.
      takenOut: (row.order_item_equipment ?? []).reduce((sum, link) => sum + (link.taken_out === null ? 0 : link.taken_out || link.quantity), 0),
      forWhom: row.for_whom ?? '',
      forPartnerId: row.for_partner_id ?? null,
      editedAt: row.edited_at ?? null,
      editedByName: row.edited_by_name ?? '',
      equipment: linkRows
        .filter((link) => link.order_item_id === row.id)
        .map((link) => ({ equipmentId: link.equipment_id, quantity: link.quantity, unitNumbers: link.unit_numbers ?? [] })),
    })),
    credits,
  }
}

/** Položky nákupu; bez migrácie 0231 bez toho, pre koho boli. */
async function fetchItems(companyId: string, orderId: string) {
  const query = (columns: string) => getSupabase().from('order_items').select(columns).eq('company_id', companyId).eq('order_id', orderId).order('position')
  const base = 'id, name, article_number, quantity, unit_price, category_id, mode'
  const result = await query(base + ', for_us, for_whom, for_partner_id, edited_at, edited_by_name, order_item_equipment(quantity, taken_out)')
  return isMissingColumn(result.error, 'for_us') ? query(base) : result
}

type CreditRow = {
  id: string
  credit_number: string
  credited_on: string
  amount: number | string
  goods_returned: boolean | null
  items: { name: string; article_number: string; quantity: number; amount: number }[]
  note: string
}

/** Dobropisy k nákupu; bez migrácie 0230 žiadne. */
async function fetchCredits(companyId: string, orderId: string): Promise<OrderCredit[]> {
  const { data, error } = await getSupabase()
    .from('order_credits')
    .select('id, credit_number, credited_on, amount, goods_returned, items, note')
    .eq('company_id', companyId)
    .eq('order_id', orderId)
    .order('credited_on')
    .order('id')
  if (isMissingTable(error, 'order_credits')) return []
  if (error) throw error
  return (data as CreditRow[]).map((row) => ({
    id: row.id,
    number: row.credit_number,
    creditedOn: row.credited_on,
    amount: Number(row.amount),
    goodsReturned: row.goods_returned,
    items: row.items.map((item) => ({ name: item.name, articleNumber: item.article_number, quantity: item.quantity, amount: item.amount })),
    note: row.note,
  }))
}

/** Zapíše dobropis k nákupu. Počet kusov v technike nemení. */
export async function createCredit(companyId: string, orderId: string, credit: CreditValues) {
  const { error } = await getSupabase()
    .from('order_credits')
    .insert({
      company_id: companyId,
      order_id: orderId,
      credit_number: credit.number.trim(),
      credited_on: credit.creditedOn,
      amount: credit.amount,
      goods_returned: credit.goodsReturned,
      items: credit.items.map((item) => ({ name: item.name, article_number: item.articleNumber, quantity: item.quantity, amount: item.amount })),
      note: credit.note.trim(),
    })
  if (error) throw error
}

export async function deleteCredit(companyId: string, id: string) {
  const { data, error } = await getSupabase().from('order_credits').delete().eq('company_id', companyId).eq('id', id).select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('Not deleted')
}

/** Čísla dobropisov, ktoré firma už má, a nákupy, ku ktorým patria. */
export async function fetchCreditNumbers(companyId: string): Promise<{ number: string; orderId: string }[]> {
  const all: { number: string; orderId: string }[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await getSupabase()
      .from('order_credits')
      .select('credit_number, order_id')
      .eq('company_id', companyId)
      .order('id')
      .range(from, from + PAGE - 1)
    if (isMissingTable(error, 'order_credits')) return []
    if (error) throw error
    all.push(...(data as { credit_number: string; order_id: string }[]).map((row) => ({ number: row.credit_number, orderId: row.order_id })))
    if (data!.length < PAGE) return all
  }
}

/**
 * Uloží objednávku. Kategórie zadané názvom, ktoré ešte neexistujú, najprv založí.
 * Riadok v kategórii označenej ako spotrebný materiál sa do techniky nikdy nepridáva.
 * Novej technike z Thomannu ostane číslo artiklu, takže má hneď odkaz na výrobok.
 */
export async function createOrder(companyId: string, values: OrderFormValues, categories: Lookup[]): Promise<string> {
  const known = [...categories]
  const items = []
  for (const item of values.items) {
    let category = known.find((c) => c.name.toLowerCase() === item.category.toLowerCase())
    if (!category && item.category) {
      const id = await resolveLookup(companyId, 'equipment_categories', item.category, known)
      category = { id: id!, name: item.category, consumable: false }
      known.push(category)
    }
    // „Nepridávať do techniky“ platí pre celú objednávku; čo nič nepridáva, si svoj druh nechá.
    const mode: ItemMode = !NOTHING_ADDED.includes(item.mode) && (category?.consumable || values.addToStock === false) ? 'none' : item.mode
    const thomannCode = /thomann/i.test(values.supplier) && /^\d{1,40}$/.test(item.articleNumber) ? item.articleNumber : ''
    items.push({
      name: item.name,
      article_number: item.articleNumber,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      mode,
      equipment_id: mode === 'existing' || mode === 'link' ? item.equipmentId : null,
      unit_numbers: mode === 'link' ? parseUnitRanges(item.unitNumbers ?? '') : [],
      equipment_name: item.equipmentName,
      category_id: category?.id ?? '',
      kind: item.kind,
      attributes: thomannCode ? { thomannCode } : {},
    })
  }

  const { data, error } = await getSupabase().rpc('create_order', {
    _company_id: companyId,
    _order: {
      source: values.source,
      supplier: values.supplier,
      // Predajca patrí len k nákupu z bazáru.
      seller: values.source === 'marketplace' ? values.seller : '',
      order_number: values.orderNumber,
      ordered_at: values.orderedAt,
      currency: values.currency,
      note: values.note,
      document_total: exactTotal(values.items, values.documentTotal),
      discount: values.discount ?? 0,
    },
    _items: items,
  })
  if (error) throw error
  const id = data as string
  await setOrderFlags(companyId, id, values)
  return id
}

export type OrderFlags = Pick<OrderFormValues, 'orderedBy' | 'forUs' | 'forWhom' | 'forPartnerId' | 'addToStock' | 'hasInvoice'>

/**
 * Kto objednal, pre koho, či do techniky a či s faktúrou (0060). Predvolené hodnoty sa neposielajú,
 * takže bez migrácie sa objednávka uloží aj tak; vyplnené údaje vtedy ohlási chyba.
 */
export async function setOrderFlags(companyId: string, id: string, flags: OrderFlags) {
  const row: Record<string, unknown> = {}
  if (flags.orderedBy) row.ordered_by = flags.orderedBy
  if (flags.forUs !== undefined) row.for_us = flags.forUs
  if (flags.forWhom !== undefined) row.for_whom = flags.forUs === false ? flags.forWhom.trim() : ''
  if (flags.forUs === false && flags.forPartnerId) row.for_partner_id = flags.forPartnerId
  if (flags.addToStock !== undefined) row.add_to_stock = flags.addToStock
  if (flags.hasInvoice !== undefined) row.has_invoice = flags.hasInvoice
  const changed = Boolean(flags.orderedBy) || flags.forUs === false || flags.addToStock === false || flags.hasInvoice === false
  if (Object.keys(row).length === 0 || (!changed && !extraColumns)) return
  const { error } = await getSupabase().from('orders').update(row).eq('company_id', companyId).eq('id', id)
  if (error && !(isMissingColumn(error, 'for_us') && !changed)) throw error
}

/**
 * Nákup, alebo jedna jeho položka (itemId), nebola pre nás – alebo predsa bola. S `changeStock` sa technika,
 * ktorá z nej vznikla, odoberie z evidencie, resp. vráti späť. Vráti počet zmenených záznamov techniky.
 */
export async function setPurchaseForUs(orderId: string, itemId: string | null, change: { forUs: boolean; whom: string; partnerId: string | null; changeStock: boolean }) {
  const { data, error } = await getSupabase().rpc('set_purchase_for_us', {
    _order_id: orderId,
    _item_id: itemId,
    _for_us: change.forUs,
    _for_whom: change.whom.trim(),
    _partner_id: change.partnerId,
    _change_stock: change.changeStock,
  })
  if (error) throw error
  return data as number
}

/** Nahrá fotku nákupu aj s náhľadom do zoznamu a zapíše ju k objednávke. */
export async function saveOrderPhoto(companyId: string, orderId: string, file: File) {
  const path = await storeCompanyPhoto(companyId, `order-${orderId}`, file, { thumb: true })
  await setOrderPhoto(companyId, orderId, path)
}

async function setOrderPhoto(companyId: string, id: string, path: string) {
  const { data, error } = await getSupabase().from('orders').update({ photo_path: path }).eq('company_id', companyId).eq('id', id).select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('Not updated')
}

export async function deleteOrder(companyId: string, id: string) {
  const { data, error } = await getSupabase().from('orders').delete().eq('company_id', companyId).eq('id', id).select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('Not deleted')
}

/** Prepojenia položiek objednávky s technikou; bez migrácie 0083 bez čísel kusov. */
async function fetchLinks(companyId: string, orderId: string) {
  const query = (columns: string) => getSupabase().from('equipment_purchases').select(columns).eq('company_id', companyId).eq('order_id', orderId)
  const result = await query('order_item_id, equipment_id, quantity, unit_numbers')
  return isMissingColumn(result.error, 'unit_numbers') ? query('order_item_id, equipment_id, quantity') : result
}

/** Dodatočne prepojí položku objednávky s technikou, ktorú už máme (počet kusov sa nemení). */
export async function linkOrderItem(itemId: string, equipmentId: string, units: number[]) {
  const { error } = await getSupabase().rpc('link_order_item', { _item_id: itemId, _equipment_id: equipmentId, _units: units })
  if (error) throw error
}

export async function unlinkOrderItem(itemId: string, equipmentId: string) {
  const { error } = await getSupabase().rpc('unlink_order_item', { _item_id: itemId, _equipment_id: equipmentId })
  if (error) throw error
}

export async function fetchPurchases(companyId: string, equipmentId: string): Promise<Purchase[]> {
  const query = (columns: string) =>
    getSupabase().from('equipment_purchases').select(columns).eq('company_id', companyId).eq('equipment_id', equipmentId).order('ordered_at', { ascending: false })
  const base = 'order_id, source, supplier, seller, ordered_at, currency, quantity, unit_price, article_number'
  let { data, error } = await query(base + ', unit_numbers, has_invoice')
  // Bez migrácie 0083 nákupy bez čísel kusov a značky faktúry.
  if (isMissingColumn(error, 'unit_numbers') || isMissingColumn(error, 'has_invoice')) ({ data, error } = await query(base))
  if (error) throw error
  const rows = data as unknown as {
    order_id: string
    source: OrderSource
    supplier: string
    seller: string
    ordered_at: string
    currency: string
    quantity: number
    unit_price: number | string
    article_number: string
    unit_numbers?: number[]
    has_invoice?: boolean
  }[]
  return rows.map((row) => ({
    unitNumbers: row.unit_numbers ?? [],
    hasInvoice: row.has_invoice ?? true,
    orderId: row.order_id,
    source: row.source,
    supplier: row.supplier,
    seller: row.seller,
    orderedAt: row.ordered_at,
    currency: row.currency,
    quantity: row.quantity,
    unitPrice: Number(row.unit_price),
    articleNumber: row.article_number,
  }))
}

/**
 * Pre kódy tovaru daného dodávateľa vráti, čo sa s tovarom urobilo pri poslednej objednávke:
 * režim, kategóriu a (pri položke s počtom) techniku, ku ktorej sa pripísal.
 */
export async function fetchArticleMemory(
  companyId: string,
  supplier: string,
  articleNumbers: string[],
  categories: Lookup[],
): Promise<Map<string, RememberedArticle>> {
  const memory = new Map<string, RememberedArticle>()
  const codes = [...new Set(articleNumbers.filter(Boolean))]
  if (codes.length === 0) return memory

  type Line = { id: string; order_id: string; article_number: string; mode: ItemMode; category_id: string | null; unit_price: number | string }
  const db = getSupabase()
  const lines = await inChunks<Line>(codes, (part) =>
    db
      .from('order_lines')
      .select('id, order_id, article_number, mode, category_id, unit_price')
      .eq('company_id', companyId)
      .ilike('supplier', supplier)
      .in('article_number', part)
      .order('ordered_at', { ascending: false }),
  )
  // Nákup, z ktorého sa do techniky nepridalo nič, nehovorí nič o jednotlivom tovare.
  const unadded = await inChunks<{ id: string }>(
    [...new Set(lines.filter((line) => line.mode === 'none').map((line) => line.order_id))],
    (part) => db.from('orders').select('id').eq('company_id', companyId).eq('add_to_stock', false).in('id', part),
  )
  const skipped = new Set(unadded.map((order) => order.id))
  const latest = new Map<string, Line>()
  for (const line of lines) {
    // Ani set, náhrada a platba vopred; v starších nákupoch je náhrada zapísaná ako nepridaná za 0 €.
    const decided = line.mode === 'none' ? Number(line.unit_price) !== 0 && !skipped.has(line.order_id) : !['covered', 'shipping'].includes(line.mode)
    if (decided && !latest.has(line.article_number)) latest.set(line.article_number, line)
  }

  // Technika sa dohľadáva len tam, kde ide o jednu položku s počtom.
  const stocked = [...latest.values()].filter((line) => line.mode === 'bulk' || line.mode === 'existing')
  const links = await inChunks<{ order_item_id: string; equipment_id: string }>(
    stocked.map((line) => line.id),
    (part) => db.from('order_item_equipment').select('order_item_id, equipment_id').eq('company_id', companyId).in('order_item_id', part),
  )
  // Väzba môže ukazovať na techniku, ktorá je medzitým v koši.
  const alive = await inChunks<{ id: string }>(
    [...new Set(links.map((link) => link.equipment_id))],
    (part) => db.from('equipment').select('id').eq('company_id', companyId).in('id', part),
  )
  const equipmentByLine = new Map(links.filter((link) => alive.some((row) => row.id === link.equipment_id)).map((link) => [link.order_item_id, link.equipment_id]))

  for (const [code, line] of latest) {
    memory.set(code, { mode: line.mode, equipmentId: equipmentByLine.get(line.id) ?? null, category: categories.find((category) => category.id === line.category_id)?.name ?? '' })
  }
  return memory
}

/** Nákupy, v ktorých je niektorý z kódov tovaru – návrh, ku ktorému nákupu patrí dobropis bez čísla faktúry. */
export async function fetchOrdersWithArticles(companyId: string, articleNumbers: string[]): Promise<Set<string>> {
  const lines = await inChunks<{ order_id: string }>(articleNumbers, (part) =>
    getSupabase().from('order_lines').select('order_id').eq('company_id', companyId).in('article_number', part),
  )
  return new Set(lines.map((line) => line.order_id))
}

/** Dlhý zoznam kódov alebo id sa načíta po častiach, aby adresa nebola pridlhá. */
async function inChunks<T>(values: string[], query: (part: string[]) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const results = await Promise.all(chunks(values).map(query))
  const failed = results.find((result) => result.error)
  if (failed) throw failed.error
  return results.flatMap((result) => result.data as T[])
}

/** Hľadanie v položkách všetkých objednávok podľa názvu alebo kódu tovaru; najnovšie prvé. */
export async function searchOrderLines(companyId: string, query: string): Promise<FoundLine[]> {
  // Znaky so špeciálnym významom vo filtri PostgREST sa z hľadaného textu vypustia.
  const needle = query.replace(/[,()%*\\]/g, ' ').trim()
  if (needle.length < 2) return []
  const { data, error } = await getSupabase()
    .from('order_lines')
    .select('id, order_id, name, article_number, quantity, unit_price, supplier, ordered_at, currency')
    .eq('company_id', companyId)
    .or(`name.ilike.%${needle}%,article_number.ilike.%${needle}%`)
    .order('ordered_at', { ascending: false })
    .limit(50)
  if (error) throw error
  const rows = data as {
    id: string
    order_id: string
    name: string
    article_number: string
    quantity: number
    unit_price: number | string
    supplier: string
    ordered_at: string
    currency: string
  }[]
  return rows.map((row) => ({
    id: row.id,
    orderId: row.order_id,
    name: row.name,
    articleNumber: row.article_number,
    quantity: row.quantity,
    unitPrice: Number(row.unit_price),
    supplier: row.supplier,
    orderedAt: row.ordered_at,
    currency: row.currency,
  }))
}
