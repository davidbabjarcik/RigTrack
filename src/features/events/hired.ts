import { useQuery } from '@tanstack/react-query'
import { getSupabase } from '@/lib/supabase/client'

/** Technika požičaná od inej firmy na konkrétny event (0228). Vedie sa zvlášť popri vlastnej technike. */
export type HiredGear = {
  id: string
  partnerId: string | null
  supplier: string
  name: string
  quantity: number
  note: string
  /** Naložené na akciu (pack list). */
  outAt: string | null
  outByName: string
  /** Naložené späť z akcie (pack list). */
  backAt: string | null
  backByName: string
  /** Vrátené dodávateľovi. */
  returnedAt: string | null
  returnedByName: string
}

export type NewHiredGear = Pick<HiredGear, 'partnerId' | 'supplier' | 'name' | 'quantity' | 'note'>
export type HiredMark = 'out' | 'back' | 'returned'

export const hiredKeys = { ofEvent: (companyId: string, eventId: string) => ['company', companyId, 'events', eventId, 'hired'] as const }

type Row = {
  id: string
  partner_id: string | null
  supplier: string
  name: string
  quantity: number
  note: string
  out_at: string | null
  out_by_name: string
  back_at: string | null
  back_by_name: string
  returned_at: string | null
  returned_by_name: string
}

export async function fetchHiredGear(companyId: string, eventId: string): Promise<HiredGear[]> {
  const { data, error } = await getSupabase()
    .from('event_hired_gear')
    .select('id, partner_id, supplier, name, quantity, note, out_at, out_by_name, back_at, back_by_name, returned_at, returned_by_name')
    .eq('company_id', companyId)
    .eq('event_id', eventId)
    .order('created_at')
  // Databáza bez migrácie 0228: požičaná technika sa jednoducho neukáže.
  if (error?.code === '42P01' || error?.code === 'PGRST205') return []
  if (error) throw error
  return (data as Row[]).map((row) => ({
    id: row.id,
    partnerId: row.partner_id,
    supplier: row.supplier,
    name: row.name,
    quantity: row.quantity,
    note: row.note,
    outAt: row.out_at,
    outByName: row.out_by_name,
    backAt: row.back_at,
    backByName: row.back_by_name,
    returnedAt: row.returned_at,
    returnedByName: row.returned_by_name,
  }))
}

export function useHiredGear(companyId: string, eventId: string) {
  return useQuery({ enabled: eventId !== '', queryKey: hiredKeys.ofEvent(companyId, eventId), queryFn: () => fetchHiredGear(companyId, eventId), retry: false, refetchInterval: 15_000 })
}

export async function addHiredGear(companyId: string, eventId: string, item: NewHiredGear) {
  const { error } = await getSupabase()
    .from('event_hired_gear')
    .insert({ company_id: companyId, event_id: eventId, partner_id: item.partnerId, supplier: item.supplier.trim(), name: item.name.trim(), quantity: item.quantity, note: item.note.trim() })
  if (error) throw error
}

export async function deleteHiredGear(id: string) {
  const { data, error } = await getSupabase().from('event_hired_gear').delete().eq('id', id).select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('not deleted')
}

/** Odškrtnutie (alebo jeho zrušenie). Kto a kedy, zapíše databáza. */
export async function setHiredMark(id: string, mark: HiredMark, checked: boolean) {
  const at = checked ? new Date().toISOString() : null
  const column = mark === 'out' ? 'out_at' : mark === 'back' ? 'back_at' : 'returned_at'
  const { data, error } = await getSupabase().from('event_hired_gear').update({ [column]: at }).eq('id', id).select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('not saved')
}
