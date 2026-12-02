import { getSupabase } from '@/lib/supabase/client'
import { isMissingTable } from '@/lib/supabase/errors'
import type { LoadSpot } from './model'

// Voľby nakladania eventu pre celý tím (0211): čo k dverám, čo ku kabíne, ktorý kus do ktorého vozidla
// a s ktorými vozidlami nepočítať. Kľúč kusu je id case alebo „eq:<id techniky>“.

export type LoadPrefs = {
  places: Record<string, LoadSpot>
  vehicles: Record<string, string>
  excluded: string[]
}

/** Miesta vo vozidle na výber (null = vyberie výpočet). */
export const SPOTS: { id: LoadSpot | null; label: string; hint: string }[] = [
  { id: 'cab', label: 'Pri kabíne', hint: 'Naloží sa prvé, vyloží posledné' },
  { id: null, label: 'Hocikde', hint: 'Miesto vyberie výpočet' },
  { id: 'doors', label: 'Pri dverách', hint: 'Naloží sa posledné, vyloží prvé – napr. na ďalšom evente' },
]

/** Názov miesta do zoznamu poradia. */
export function spotLabel(spot: LoadSpot | undefined) {
  return spot ? SPOTS.find((option) => option.id === spot)!.label : null
}

export const EMPTY_PREFS: LoadPrefs = { places: {}, vehicles: {}, excluded: [] }

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const ITEM_KEY = new RegExp(`^(eq:)?${UUID}$`)
const VEHICLE_ID = new RegExp(`^${UUID}$`)

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

/** Voľby z databázy; čokoľvek v inom tvare sa zahodí. */
export function readPrefs(row: { places?: unknown; vehicles?: unknown; excluded?: unknown } | null | undefined): LoadPrefs {
  const places: Record<string, LoadSpot> = {}
  const vehicles: Record<string, string> = {}
  if (isObject(row?.places)) {
    for (const [key, value] of Object.entries(row.places)) if (ITEM_KEY.test(key) && (value === 'cab' || value === 'doors')) places[key] = value
  }
  if (isObject(row?.vehicles)) {
    for (const [key, value] of Object.entries(row.vehicles)) if (ITEM_KEY.test(key) && typeof value === 'string' && VEHICLE_ID.test(value)) vehicles[key] = value
  }
  const excluded = Array.isArray(row?.excluded) ? row.excluded.filter((id): id is string => typeof id === 'string' && VEHICLE_ID.test(id)) : []
  return { places, vehicles, excluded }
}

/** Nastaví miesto kusu; null ho zruší. */
export function withPlace(prefs: LoadPrefs, key: string, spot: LoadSpot | null): LoadPrefs {
  const places = { ...prefs.places }
  if (spot) places[key] = spot
  else delete places[key]
  return { ...prefs, places }
}

/** Pripne kus k vozidlu; null = vozidlo vyberie výpočet. */
export function withVehicle(prefs: LoadPrefs, key: string, vehicleId: string | null): LoadPrefs {
  const vehicles = { ...prefs.vehicles }
  if (vehicleId) vehicles[key] = vehicleId
  else delete vehicles[key]
  return { ...prefs, vehicles }
}

export function withExcluded(prefs: LoadPrefs, vehicleId: string): LoadPrefs {
  const excluded = prefs.excluded.includes(vehicleId) ? prefs.excluded.filter((id) => id !== vehicleId) : [...prefs.excluded, vehicleId]
  return { ...prefs, excluded }
}

/** Staršie „vykladá sa najskôr“ z prehliadača (do 12.19) – použije sa, kým event nemá uložené voľby. */
export function legacyPrefs(eventId: string): LoadPrefs {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(`rigtrack.loading.first.${eventId}`) ?? '[]')
    if (!Array.isArray(saved)) return EMPTY_PREFS
    return readPrefs({ places: Object.fromEntries(saved.filter((id) => typeof id === 'string').map((id) => [id, 'doors'])) })
  } catch {
    return EMPTY_PREFS
  }
}

export const loadingKeys = { prefs: (companyId: string, eventId: string) => ['company', companyId, 'events', eventId, 'loading-prefs'] as const }

/** Voľby eventu; `saved: false` = event ich ešte nemá, `available: false` = chýba migrácia 0211. */
export async function fetchLoadPrefs(companyId: string, eventId: string): Promise<{ prefs: LoadPrefs; saved: boolean; available: boolean }> {
  const { data, error } = await getSupabase().from('event_loading_prefs').select('places, vehicles, excluded').eq('company_id', companyId).eq('event_id', eventId).maybeSingle()
  if (isMissingTable(error, 'event_loading_prefs')) return { prefs: legacyPrefs(eventId), saved: false, available: false }
  if (error) throw error
  return data ? { prefs: readPrefs(data), saved: true, available: true } : { prefs: legacyPrefs(eventId), saved: false, available: true }
}

/** Uloží voľby (kto a kedy zapíše server). */
export async function saveLoadPrefs(companyId: string, eventId: string, prefs: LoadPrefs) {
  const values = { places: prefs.places, vehicles: prefs.vehicles, excluded: prefs.excluded }
  const updated = await getSupabase().from('event_loading_prefs').update(values).eq('company_id', companyId).eq('event_id', eventId).select('event_id')
  if (updated.error) throw updated.error
  if ((updated.data ?? []).length > 0) return
  const { error } = await getSupabase().from('event_loading_prefs').insert({ event_id: eventId, company_id: companyId, ...values })
  if (error) throw error
}
