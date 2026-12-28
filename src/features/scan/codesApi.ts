import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { tx } from '@/lib/i18n'
import { getSupabase } from '@/lib/supabase/client'
import { scanResolver, type ItemCode } from './codes'

export const codeKeys = { list: (companyId: string) => ['company', companyId, 'item-codes'] as const }

const PAGE = 1000

export async function fetchItemCodes(companyId: string): Promise<ItemCode[]> {
  const codes: ItemCode[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await getSupabase()
      .from('item_codes')
      .select('id, code, equipment_id, unit_number, case_id')
      .eq('company_id', companyId)
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw error
    const rows = data as { id: string; code: string; equipment_id: string | null; unit_number: number | null; case_id: string | null }[]
    codes.push(...rows.map((row) => ({ id: row.id, code: row.code, equipmentId: row.equipment_id, unit: row.unit_number, caseId: row.case_id })))
    if (rows.length < PAGE) return codes
  }
}

/** Bez migrácie 0232 tabuľka chýba – vtedy fungujú len QR štítky a sériové čísla. */
export function useItemCodes(companyId: string) {
  return useQuery({ queryKey: codeKeys.list(companyId), queryFn: () => fetchItemCodes(companyId), retry: false })
}

export async function addItemCode(companyId: string, target: Omit<ItemCode, 'id'>): Promise<ItemCode> {
  const { data, error } = await getSupabase()
    .from('item_codes')
    .insert({ company_id: companyId, code: target.code, equipment_id: target.equipmentId, unit_number: target.unit, case_id: target.caseId })
    .select('id')
    .single()
  if (error) throw error
  return { ...target, id: (data as { id: string }).id }
}

/** Kódy na štítky: uložia sa naraz, buď všetky z dávky, alebo žiadny. */
export async function addItemCodes(companyId: string, items: Omit<ItemCode, 'id'>[]) {
  for (let from = 0; from < items.length; from += 500) {
    const rows = items.slice(from, from + 500).map((item) => ({ company_id: companyId, code: item.code, equipment_id: item.equipmentId, unit_number: item.unit, case_id: item.caseId }))
    const { error } = await getSupabase().from('item_codes').insert(rows)
    if (error) throw error
  }
}

export async function deleteItemCode(id: string) {
  const { error } = await getSupabase().from('item_codes').delete().eq('id', id)
  if (error) throw error
}

/** Čo znamená naskenovaný text: QR z RigTracku, priradený čiarový kód či RFID čip, alebo sériové číslo. */
export function useScanTarget(companyId: string) {
  const codes = useItemCodes(companyId)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const resolve = useMemo(() => scanResolver(codes.data ?? [], equipment.data ?? []), [codes.data, equipment.data])
  const unknown = codes.isPending || equipment.isPending ? tx('Kódy sa ešte načítavajú, skúste o chvíľu.') : tx('✗ Tento kód nie je priradený k žiadnej technike ani case.')
  return { resolve, unknown }
}
