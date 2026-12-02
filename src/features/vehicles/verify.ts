import type { DeadlineKey } from './model'

// Overenie termínov vozidla na oficiálnych stránkach: tie majú CAPTCHA a nemajú API, takže overuje človek
// (Overiť otvorí stránku) a v appke potom potvrdí dátum (Overené) – server zapíše, kto a kedy.

export type CheckKey = 'stk' | 'ek' | 'pzp' | 'vignette'
export type DeadlineCheck = { until: string; on: string; byName: string }
export type DeadlineChecks = Partial<Record<CheckKey, DeadlineCheck>>

/** Termíny, ktoré sa dajú overiť, a kde. */
export const VERIFIABLE: Partial<Record<DeadlineKey, { check: CheckKey; site: 'stk' | 'vignette' }>> = {
  stkUntil: { check: 'stk', site: 'stk' },
  ekUntil: { check: 'ek', site: 'stk' },
  pzpUntil: { check: 'pzp', site: 'stk' },
  vignetteUntil: { check: 'vignette', site: 'vignette' },
}

/** EČV bez medzier a pomlčiek, veľkými písmenami (tak ho chcú obe stránky). */
export const cleanPlate = (plate: string) => plate.replace(/[^0-9A-Za-z]/g, '').toUpperCase()

/** Odkaz na overenie: STK, EK a PZP na stkonline.sk priamo s EČV, diaľničná známka na eznamka.sk (EČV sa zadá ručne). */
export function verifyUrl(site: 'stk' | 'vignette', plate: string) {
  if (site === 'vignette') return 'https://eznamka.sk/selfcare/modification/select/select-vignettes/?operation=Check'
  return `https://www.stkonline.sk/spz/${encodeURIComponent(cleanPlate(plate))}`
}

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Overenia z databázy; čokoľvek v inom tvare sa zahodí. */
export function readChecks(value: unknown): DeadlineChecks {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const result: DeadlineChecks = {}
  for (const key of ['stk', 'ek', 'pzp', 'vignette'] as const) {
    const item = (value as Record<string, unknown>)[key] as Record<string, unknown> | undefined
    if (!item || typeof item !== 'object') continue
    const until = String(item.until ?? '')
    const on = String(item.on ?? '')
    if (!DATE.test(until) || !DATE.test(on)) continue
    result[key] = { until, on, byName: typeof item.byName === 'string' ? item.byName : '' }
  }
  return result
}

/** Overenie platí len pre dátum, ktorý bol overený; po ručnej zmene dátumu treba overiť znova. */
export function checkOf(checks: DeadlineChecks, key: DeadlineKey, date: string | null) {
  const target = VERIFIABLE[key]
  if (!target || !date) return null
  const check = checks[target.check]
  return check && check.until === date ? check : null
}

/** Rozpracované overenia (kliknuté Overiť, nepotvrdené Overené) – len v tomto prehliadači. */
export type PendingChecks = Partial<Record<CheckKey, string>>

const pendingKey = (vehicleId: string) => `rigtrack.verifyPending.${vehicleId}`

export function readPending(vehicleId: string): PendingChecks {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(pendingKey(vehicleId)) ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    const result: PendingChecks = {}
    for (const key of ['stk', 'ek', 'pzp', 'vignette'] as const) {
      const day = (value as Record<string, unknown>)[key]
      if (typeof day === 'string' && DATE.test(day)) result[key] = day
    }
    return result
  } catch {
    return {}
  }
}

export function writePending(vehicleId: string, pending: PendingChecks) {
  try {
    if (Object.keys(pending).length === 0) localStorage.removeItem(pendingKey(vehicleId))
    else localStorage.setItem(pendingKey(vehicleId), JSON.stringify(pending))
  } catch {
    // Bez úložiska sa upozornenie len neukáže.
  }
}

/** Overenie ostalo nedokončené: od kliknutia na Overiť nikto nepotvrdil aktuálny dátum. */
export function isPending(openedOn: string | undefined, check: DeadlineCheck | null) {
  if (!openedOn) return false
  return !check || check.on < openedOn
}
