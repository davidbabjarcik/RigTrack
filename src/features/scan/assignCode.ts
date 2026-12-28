import { useQuery } from '@tanstack/react-query'
import { useMemo, useRef, useState } from 'react'
import { caseTitle } from '@/features/cases/model'
import { useCases } from '@/features/cases/useCases'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import type { Equipment } from '@/features/equipment/model'
import { tf, tx } from '@/lib/i18n'
import { isProductCode, isUsableCode, nextUnitWithoutCode, normalizeCode, type ItemCode } from './codes'
import { addItemCode, useItemCodes } from './codesApi'
import { units } from './inventory'
import { parseQr } from './qr'

/** Technika (prípadne jeden jej kus), alebo case. */
export type CodeTarget = { equipment: Equipment; unit: number | null } | { caseId: string }

/** Sleduje sa technika po kusoch? Vtedy každý kód patrí inému kusu. */
export const codesByUnit = (item: Pick<Equipment, 'trackUnits' | 'quantity'>) => item.trackUnits && item.quantity > 1

const merge = (saved: ItemCode[], added: ItemCode[]) => [...saved, ...added.filter((item) => !saved.some((other) => other.id === item.id))]

/** Priraďovanie naskenovaných kódov; `active` = skenuje sa (na mená vecí, ktoré už kód majú). */
export function useAssignCode(companyId: string, active: boolean) {
  const codes = useItemCodes(companyId)
  const cases = useCases(companyId)
  const all = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId), enabled: active })
  // Čipy z RFID čítačky prichádzajú rýchlo za sebou, zoznam z databázy by nestíhal.
  const added = useRef<ItemCode[]>([])
  const [shown, setShown] = useState<ItemCode[]>([])
  const known = useMemo(() => merge(codes.data ?? [], shown), [codes.data, shown])
  const keep = (next: ItemCode[]) => {
    added.current = next
    setShown(next)
  }

  const nameOf = (item: ItemCode) => {
    if (item.caseId) {
      const box = cases.data?.find((candidate) => candidate.id === item.caseId)
      return box ? caseTitle(box) : tx('case v koši')
    }
    const name = all.data?.find((candidate) => candidate.id === item.equipmentId)?.name ?? tx('technika v koši')
    return item.unit ? `${name} #${item.unit}` : name
  }

  const assign = async (text: string, target: CodeTarget): Promise<string> => {
    const equipment = 'equipment' in target ? target.equipment : null
    const caseId = 'caseId' in target ? target.caseId : null
    const isMine = (item: ItemCode) => (equipment ? item.equipmentId === equipment.id : item.caseId === caseId)
    if (parseQr(text)) return tx('✗ Toto je QR štítok z RigTracku, ten sa priraďovať nemusí.')
    const code = normalizeCode(text)
    if (!isUsableCode(code)) return tx('✗ Kód musí mať 3 až 200 znakov.')
    const current = merge(codes.data ?? [], added.current)
    const holder = current.find((item) => item.code === code)
    if (holder) return tf(isMine(holder) ? 'Tento kód už je uložený: {0}' : '✗ Tento kód už má {0}.', nameOf(holder))
    // Kód výrobku z obalu majú všetky kusy rovnaký, preto patrí celej položke.
    let unit: number | null = null
    if (equipment && codesByUnit(equipment) && !isProductCode(code)) {
      unit = ('unit' in target ? target.unit : null) ?? nextUnitWithoutCode(units(equipment), current.filter(isMine))
      if (unit === null) return tx('✗ Každý kus už svoj kód má.')
    }
    try {
      const saved = await addItemCode(companyId, { code, equipmentId: equipment?.id ?? null, unit, caseId })
      keep([...added.current, saved])
    } catch (error) {
      return (error as { code?: string }).code === '23505' ? tx('✗ Tento kód už má iná technika alebo case, možno v koši.') : tx('✗ Kód sa neuložil. Skúste to znova.')
    }
    return unit ? tf('✓ Kus #{0} má kód {1}', unit, code) : tf('✓ Uložené: {0}', code)
  }

  /** Po odstránení kódu z databázy. */
  const forget = (id: string) => keep(added.current.filter((item) => item.id !== id))

  return { codes, known, assign, forget }
}
