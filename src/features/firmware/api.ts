import { useQuery } from '@tanstack/react-query'
import { getSupabase } from '@/lib/supabase/client'
import type { CheckStatus, FirmwareEntry, FirmwareModel } from './firmware'

export const firmwareKeys = {
  models: (companyId: string) => ['company', companyId, 'firmware', 'models'] as const,
  entries: (companyId: string) => ['company', companyId, 'firmware', 'entries'] as const,
}

const check = <T,>(result: { data: T; error: unknown }) => {
  if (result.error) throw result.error
  return result.data
}

type ModelRow = {
  id: string
  manufacturer: string
  model: string
  latest_version: string
  url: string
  note: string
  check_status: CheckStatus
  checked_at: string | null
  detected_version: string | null
  pending_request: number | null
}

export async function fetchFirmwareModels(companyId: string): Promise<FirmwareModel[]> {
  const rows = check(
    await getSupabase()
      .from('firmware_models')
      .select('id, manufacturer, model, latest_version, url, note, check_status, checked_at, detected_version, pending_request')
      .eq('company_id', companyId)
      .order('manufacturer')
      .order('model'),
  ) as ModelRow[]
  return rows.map((row) => ({
    id: row.id,
    manufacturer: row.manufacturer,
    model: row.model,
    latestVersion: row.latest_version,
    url: row.url,
    note: row.note,
    checkStatus: row.check_status,
    checkedAt: row.checked_at,
    detectedVersion: row.detected_version,
    pending: row.pending_request !== null,
  }))
}

export async function fetchFirmwareEntries(companyId: string): Promise<FirmwareEntry[]> {
  const rows = check(await getSupabase().from('equipment_firmware').select('equipment_id, unit, version, updated_on').eq('company_id', companyId)) as {
    equipment_id: string
    unit: number
    version: string
    updated_on: string
  }[]
  return rows.map((row) => ({ equipmentId: row.equipment_id, unit: row.unit, version: row.version, updatedOn: row.updated_on }))
}

/** Bez migrácie 0215 tabuľky chýbajú – stránka ukáže hlášku namiesto prázdneho zoznamu. */
export function useFirmwareModels(companyId: string) {
  return useQuery({ queryKey: firmwareKeys.models(companyId), queryFn: () => fetchFirmwareModels(companyId), retry: false })
}

export function useFirmwareEntries(companyId: string) {
  return useQuery({ queryKey: firmwareKeys.entries(companyId), queryFn: () => fetchFirmwareEntries(companyId), retry: false })
}

export type ModelFields = { manufacturer: string; model: string; latestVersion: string; url: string; note: string }

export async function saveFirmwareModel(companyId: string, id: string | null, fields: ModelFields) {
  const db = getSupabase()
  const editable = { latest_version: fields.latestVersion.trim(), url: fields.url.trim(), note: fields.note.trim() }
  if (id) {
    const updated = check(await db.from('firmware_models').update(editable).eq('id', id).select('id')) as unknown[]
    if (updated.length === 0) throw new Error('Model sa nenašiel alebo ho nemôžete upraviť.')
    return
  }
  check(await db.from('firmware_models').insert({ ...editable, company_id: companyId, manufacturer: fields.manufacturer.trim(), model: fields.model.trim() }).select('id'))
}

/** Potvrdenie verzie, ktorú našiel robot (alebo ručne zistenej) ako najnovšej. */
export async function confirmLatest(id: string, version: string) {
  check(await getSupabase().from('firmware_models').update({ latest_version: version.trim() }).eq('id', id).select('id'))
}

export async function deleteFirmwareModel(id: string) {
  check(await getSupabase().from('firmware_models').delete().eq('id', id).select('id'))
}

export async function requestFirmwareCheck(id: string) {
  check(await getSupabase().rpc('request_firmware_check', { _model_id: id }))
}

/**
 * Verzia pri položke (`unit` 0) alebo kuse. Prázdna verzia záznam zmaže. Najprv úprava, inak nový riadok
 * (práva na úpravu sú len na verziu a dátum, preto nie upsert).
 */
export async function saveFirmwareVersion(companyId: string, equipmentId: string, unit: number, version: string, updatedOn: string) {
  const db = getSupabase()
  const value = version.trim()
  if (!value) {
    check(await db.from('equipment_firmware').delete().eq('equipment_id', equipmentId).eq('unit', unit).select('id'))
    return
  }
  const updated = check(await db.from('equipment_firmware').update({ version: value, updated_on: updatedOn }).eq('equipment_id', equipmentId).eq('unit', unit).select('id')) as unknown[]
  if (updated.length === 0) check(await db.from('equipment_firmware').insert({ company_id: companyId, equipment_id: equipmentId, unit, version: value, updated_on: updatedOn }).select('id'))
}

/** Celá položka aktualizovaná: verzia pri položke a zmazané verzie jednotlivých kusov. */
export async function setWholeItem(companyId: string, equipmentId: string, version: string, updatedOn: string) {
  check(await getSupabase().from('equipment_firmware').delete().eq('equipment_id', equipmentId).neq('unit', 0).select('id'))
  await saveFirmwareVersion(companyId, equipmentId, 0, version, updatedOn)
}
