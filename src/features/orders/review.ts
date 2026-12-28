// Upratanie techniky z nákupov: čo ešte treba prejsť a čo o tom vedia doklady.
import { isGone, type Equipment } from '@/features/equipment/model'
import type { CreditItem } from './model'

export type ReviewPurchase = { equipmentId: string; orderId: string; orderItemId: string; supplier: string; orderedAt: string; quantity: number; articleNumber: string; name: string; /** Len prepojený s technikou, ktorú firma mala už predtým; jej počtu sa netýka. */ linked: boolean }
export type ReviewCredit = { orderId: string; goodsReturned: boolean | null; items: CreditItem[] }

export type ReviewItem = {
  equipment: Equipment
  purchases: ReviewPurchase[]
  /** Kusy z týchto nákupov, ktoré sú aj na dobropise. */
  credited: number
}

/** Koľko kusov z nákupu je na dobropise; čo podľa dokladu ostalo vo firme, sa neráta. */
export function creditedPieces(purchase: ReviewPurchase, credits: ReviewCredit[]) {
  const same = (item: CreditItem) => (item.articleNumber && purchase.articleNumber ? item.articleNumber === purchase.articleNumber : item.name.trim().toLowerCase() === purchase.name.trim().toLowerCase())
  const pieces = credits
    .filter((credit) => credit.orderId === purchase.orderId && credit.goodsReturned !== false)
    .flatMap((credit) => credit.items.filter(same))
    .reduce((sum, item) => sum + item.quantity, 0)
  return Math.min(purchase.quantity, pieces)
}

/** Technika z nákupov podľa názvu; vyradená a predaná už nie. */
export function reviewItems(equipment: Equipment[], purchases: ReviewPurchase[], credits: ReviewCredit[]): ReviewItem[] {
  const byEquipment = new Map<string, ReviewPurchase[]>()
  for (const purchase of purchases) byEquipment.set(purchase.equipmentId, [...(byEquipment.get(purchase.equipmentId) ?? []), purchase])
  return equipment
    .filter((item) => byEquipment.has(item.id) && !isGone(item.status))
    .map((item) => {
      const own = byEquipment.get(item.id)!.sort((a, b) => b.orderedAt.localeCompare(a.orderedAt))
      return { equipment: item, purchases: own, credited: own.reduce((sum, purchase) => sum + creditedPieces(purchase, credits), 0) }
    })
    .sort((a, b) => a.equipment.name.localeCompare(b.equipment.name, 'sk', { numeric: true }))
}
