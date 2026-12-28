// Zľavy za dlhší prenájom (14.12): firma si nastaví stupne „od X dní −Y %“. Použijú sa pri nových výpožičkách
// a riadkoch ponúk a uložia sa k nim, takže neskoršia zmena stupňov staré doklady nemení.

export type DiscountTier = { from: number; pct: number }

export const MAX_TIERS = 6

/** Stupne z nastavení firmy: len platné, bez duplicitných dní, zoradené podľa dní. */
export function discountTiers(value: unknown): DiscountTier[] {
  if (!Array.isArray(value)) return []
  const byFrom = new Map<number, number>()
  for (const entry of value) {
    const from = Number((entry as DiscountTier | null)?.from)
    const pct = Number((entry as DiscountTier | null)?.pct)
    if (Number.isInteger(from) && from >= 2 && from <= 3650 && pct > 0 && pct <= 100) byFrom.set(from, Math.round(pct * 100) / 100)
  }
  return [...byFrom]
    .map(([from, pct]) => ({ from, pct }))
    .sort((a, b) => a.from - b.from)
    .slice(0, MAX_TIERS)
}

/** Zľava v % pre daný počet účtovaných dní: platí najvyšší dosiahnutý stupeň, inak 0. */
export function discountFor(tiers: DiscountTier[], days: number) {
  return tiers.reduce((pct, tier) => (days >= tier.from ? tier.pct : pct), 0)
}

/** Suma po zľave, zaokrúhlená na centy. */
export function withDiscount(amount: number, pct: number | null | undefined) {
  const share = Math.min(100, Math.max(0, pct ?? 0)) / 100
  return Math.round(amount * (1 - share) * 100) / 100
}

/** „10 %“, „7,5 %“ */
export const formatPct = (pct: number) => `${String(pct).replace('.', ',')} %`
