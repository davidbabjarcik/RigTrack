import { getSupabase } from '@/lib/supabase/client'
import type { ReviewCredit, ReviewPurchase } from './review'

const PAGE = 1000

export const reviewKeys = {
  reviewed: (companyId: string) => ['company', companyId, 'equipment-reviews'] as const,
  sources: (companyId: string) => ['company', companyId, 'equipment-review-sources'] as const,
}

/** Všetky riadky po tisícoch, viac databáza naraz nevráti. */
async function all<T>(load: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>) {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await load(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...(data as T[]))
    if ((data as T[]).length < PAGE) return rows
  }
}

export async function fetchReviewed(companyId: string) {
  const rows = await all<{ equipment_id: string }>((from, to) => getSupabase().from('equipment_reviews').select('equipment_id').eq('company_id', companyId).order('equipment_id').range(from, to))
  return rows.map((row) => row.equipment_id)
}

export async function fetchReviewSources(companyId: string): Promise<{ purchases: ReviewPurchase[]; credits: ReviewCredit[] }> {
  type PurchaseRow = { equipment_id: string; order_item_id: string; order_id: string; supplier: string; ordered_at: string; quantity: number; article_number: string; item_name: string }
  type CreditRow = { order_id: string; goods_returned: boolean | null; items: { name: string; article_number: string; quantity: number; amount: number }[] }
  const [purchases, credits, linked] = await Promise.all([
    all<PurchaseRow>((from, to) =>
      getSupabase().from('equipment_purchases').select('equipment_id, order_item_id, order_id, supplier, ordered_at, quantity, article_number, item_name').eq('company_id', companyId).order('order_item_id').order('equipment_id').range(from, to),
    ),
    all<CreditRow>((from, to) => getSupabase().from('order_credits').select('order_id, goods_returned, items').eq('company_id', companyId).order('id').range(from, to)),
    all<{ id: string }>((from, to) => getSupabase().from('order_items').select('id').eq('company_id', companyId).eq('mode', 'link').order('id').range(from, to)),
  ])
  const links = new Set(linked.map((row) => row.id))
  return {
    purchases: purchases.map((row) => ({ equipmentId: row.equipment_id, orderItemId: row.order_item_id, orderId: row.order_id, supplier: row.supplier, orderedAt: row.ordered_at, quantity: row.quantity, articleNumber: row.article_number, name: row.item_name, linked: links.has(row.order_item_id) })),
    credits: credits.map((row) => ({ orderId: row.order_id, goodsReturned: row.goods_returned, items: row.items.map((item) => ({ name: item.name, articleNumber: item.article_number, quantity: item.quantity, amount: item.amount })) })),
  }
}

/** Potvrdí, že počet v technike sedí. Druhé potvrdenie (z iného zariadenia) nič nezmení. */
export async function markReviewed(companyId: string, equipmentId: string) {
  const { error } = await getSupabase().from('equipment_reviews').insert({ company_id: companyId, equipment_id: equipmentId })
  if (error && error.code !== '23505') throw error
}

export async function unmarkReviewed(companyId: string, equipmentId: string) {
  const { error } = await getSupabase().from('equipment_reviews').delete().eq('company_id', companyId).eq('equipment_id', equipmentId)
  if (error) throw error
}

export async function setEquipmentStatus(companyId: string, equipmentId: string, status: string) {
  const { data, error } = await getSupabase().from('equipment').update({ status }).eq('company_id', companyId).eq('id', equipmentId).select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('Not updated')
}
