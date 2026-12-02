import { getSupabase } from '@/lib/supabase/client'
import { loadingOrder, type CargoSpace, type LoadPlan, type LoadSpot, type Placement, type Unplaced } from './model'
import type { LoadPrefs } from './prefs'

// Snímka plánu nakladania na zdieľanie (0214): vozidlá s kusmi v poradí nakladania. Server ju ešte prečistí.

export type SharedLoadingPlacement = {
  name: string
  x: number
  y: number
  z: number
  length: number
  width: number
  height: number
  weight_kg: number
  rotated: boolean
  on: string | null
  spot: LoadSpot | null
  pinned: boolean
}
export type SharedLoadingVehicle = {
  name: string
  length: number
  width: number
  height: number
  payload_kg: number | null
  weight_kg: number
  obstacles: { label: string; x: number; y: number; z: number; length: number; width: number; height: number }[]
  placements: SharedLoadingPlacement[]
}
export type SharedLoading = { vehicles: SharedLoadingVehicle[]; unplaced: string[]; note: string }

const baseId = (id: string) => id.split('#')[0]

/** Snímka z vypočítaného plánu; `reasons` dá k nezmesteným kusom dôvod slovom. */
export function loadingSnapshot(plan: LoadPlan, prefs: LoadPrefs, reason: (item: Unplaced) => string, note = ''): SharedLoading {
  return {
    vehicles: plan.loads.map((load) => ({
      name: load.space.name,
      length: load.space.length,
      width: load.space.width,
      height: load.space.height,
      payload_kg: load.space.payloadKg,
      weight_kg: load.weightKg,
      obstacles: load.space.obstacles.map(({ label, x, y, z, length, width, height }) => ({ label, x, y, z, length, width, height })),
      placements: loadingOrder(load.placements).map((placement) => ({
        name: placement.name,
        x: placement.x,
        y: placement.y,
        z: placement.z,
        length: placement.length,
        width: placement.width,
        height: placement.height,
        weight_kg: placement.weightKg,
        rotated: placement.rotated,
        on: placement.on,
        spot: prefs.places[baseId(placement.id)] ?? null,
        pinned: prefs.vehicles[baseId(placement.id)] === load.space.id,
      })),
    })),
    unplaced: plan.unplaced.map((item) => `${item.parcel.name} – ${reason(item)}`),
    note,
  }
}

/** Zdieľané vozidlo späť ako priestor a kusy na nákres (id sú len pre kľúče a vzory v SVG). */
export function sharedSpace(vehicle: SharedLoadingVehicle, index: number): { space: CargoSpace; placements: Placement[] } {
  return {
    space: { id: `shared-${index}`, name: vehicle.name, payloadKg: vehicle.payload_kg, length: vehicle.length, width: vehicle.width, height: vehicle.height, obstacles: vehicle.obstacles },
    placements: vehicle.placements.map((placement, at) => ({
      id: `p${at}`,
      name: placement.name,
      x: placement.x,
      y: placement.y,
      z: placement.z,
      length: placement.length,
      width: placement.width,
      height: placement.height,
      weightKg: placement.weight_kg,
      rotated: placement.rotated,
      on: placement.on,
    })),
  }
}

export const loadingVersionKeys = { count: (companyId: string, eventId: string) => ['company', companyId, 'events', eventId, 'loading-versions'] as const }

/** Uloží verziu plánu (snímku pre zdieľaný odkaz); vráti číslo verzie. */
export async function saveLoadingVersion(eventId: string, snapshot: SharedLoading): Promise<number> {
  const { data, error } = await getSupabase().rpc('save_loading_version', { _event_id: eventId, _plan: snapshot })
  if (error) throw error
  return data as number
}

export async function fetchLoadingVersionCount(companyId: string, eventId: string): Promise<number> {
  const { count, error } = await getSupabase().from('doc_versions').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('doc_type', 'loading').eq('doc_id', eventId)
  if (error) return 0
  return count ?? 0
}
