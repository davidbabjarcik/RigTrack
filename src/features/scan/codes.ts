// Čiarové kódy a RFID čipy: ktorej technike, kusu alebo case patrí naskenovaný text.
import type { UnitInfo } from '@/features/equipment/model'
import { parseQr, type QrTarget } from './qr'

export type ItemCode = { id: string; code: string; equipmentId: string | null; unit: number | null; caseId: string | null }
type PieceLike = { id: string; serialNumber: string; inventoryNumber: string; unitInfo?: Record<string, UnitInfo> }

/** Rovnaký zápis kódu bez ohľadu na čítačku: bez riadiacich znakov, veľké písmená, UPC-A aj zapísané ako EAN-13. */
export function normalizeCode(text: string) {
  // eslint-disable-next-line no-control-regex -- čítačky pridávajú na koniec aj neviditeľné znaky
  const code = text.replace(/[\u0000-\u001f\u007f]/g, '').trim().toUpperCase()
  return /^0\d{12}$/.test(code) ? code.slice(1) : code
}

export const isUsableCode = (code: string) => code.length >= 3 && code.length <= 200

/** Kód výrobku z obalu (EAN, UPC) – rovnaký majú všetky kusy toho istého modelu. */
export function isProductCode(code: string) {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(code)) return false
  const digits = [...code].reverse().map(Number)
  return digits.reduce((sum, digit, index) => sum + digit * (index % 2 === 1 ? 3 : 1), 0) % 10 === 0
}

/**
 * Pripraví hľadanie: QR z RigTracku, potom priradené kódy a nakoniec sériové a inventárne čísla
 * (výrobcovia ich na štítku mávajú aj ako čiarový kód). Číslo, ktoré majú dve veci, sa neháda.
 */
export function scanResolver(codes: ItemCode[], equipment: PieceLike[]): (text: string) => QrTarget | null {
  const known = new Map<string, QrTarget>()
  for (const item of codes) {
    const code = isProductCode(item.code) ? {} : { code: item.code }
    if (item.caseId) known.set(item.code, { kind: 'case', id: item.caseId, ...code })
    else if (item.equipmentId) known.set(item.code, { kind: 'equipment', id: item.equipmentId, ...(item.unit ? { unit: item.unit } : {}), ...code })
  }
  const numbers = new Map<string, QrTarget | null>()
  const addNumber = (text: string | undefined, id: string, unit?: number) => {
    const code = normalizeCode(text ?? '')
    if (!isUsableCode(code)) return
    const existing = numbers.get(code)
    if (existing === undefined) numbers.set(code, { kind: 'equipment', id, ...(unit ? { unit } : {}), code })
    else if (existing?.id !== id || existing.unit !== unit) numbers.set(code, null)
  }
  for (const piece of equipment) {
    addNumber(piece.serialNumber, piece.id)
    addNumber(piece.inventoryNumber, piece.id)
    for (const [unit, info] of Object.entries(piece.unitInfo ?? {})) {
      addNumber(info.serial, piece.id, Number(unit))
      addNumber(info.inv, piece.id, Number(unit))
    }
  }
  return (text) => {
    const code = normalizeCode(text)
    return parseQr(text) ?? known.get(code) ?? numbers.get(code) ?? null
  }
}

/** Prvý kus, ktorý ešte nemá vlastný kód. */
export function nextUnitWithoutCode(units: number[], codes: ItemCode[]) {
  const taken = new Set(codes.map((item) => item.unit))
  return units.find((unit) => !taken.has(unit)) ?? null
}
