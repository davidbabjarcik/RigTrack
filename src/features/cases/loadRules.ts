// Pravidlá ukladania case do vozidla (0213); plán nakladania ich dodrží.

export const LOAD_RULES = ['no_stack', 'floor_only', 'no_rotate'] as const
export type LoadRule = (typeof LOAD_RULES)[number]

export const LOAD_RULE_LABELS: Record<LoadRule, { label: string; hint: string }> = {
  no_stack: { label: 'Nič navrch', hint: 'Na case sa pri nakladaní nič nepoloží (krehké, šikmé veko).' },
  floor_only: { label: 'Len na podlahu', hint: 'Case sa nekladie na iný (ťažký, na kolieskach).' },
  no_rotate: { label: 'Neotáčať', hint: 'Ostane natočený tak, ako sú zapísané rozmery.' },
}

/** Pravidlá z databázy; neznáme sa zahodia. */
export function readLoadRules(value: unknown): LoadRule[] {
  return Array.isArray(value) ? LOAD_RULES.filter((rule) => value.includes(rule)) : []
}
