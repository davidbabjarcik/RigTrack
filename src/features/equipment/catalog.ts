import { useQuery } from '@tanstack/react-query'
import { getSupabase } from '@/lib/supabase/client'
import type { EquipmentAttributes, EquipmentKind } from './model'

// Spoločný katalóg techniky (0146): oficiálne značky a modely s technickými údajmi. Firma, ktorá zadá model mimo
// katalógu, pošle návrh; vývojár ho overí. Do katalógu idú len údaje modelu, nikdy kusa ani firmy.

/** verified – údaje overil vývojár (0153); prevzaté z katalógov výrobcov sú neoverené, kým ich niekto neskontroluje. */
export type CatalogEntry = { id: string; kind: EquipmentKind; manufacturer: string; model: string; attributes: EquipmentAttributes; verified: boolean }
export type CatalogReviewItem = Omit<CatalogEntry, 'verified'> & { name: string; companies: number; submittedAt: string }

/** Druhy techniky, pri ktorých sa ponúka výber značky a modelu z katalógu. */
export const CATALOG_KINDS: EquipmentKind[] = ['audio', 'light', 'video', 'dj', 'truss', 'stage', 'cable', 'it', 'appliance', 'consumable', 'general']

/**
 * Technické údaje modelu, ktoré sa smú dostať do katalógu (a z neho späť do formulára). Bez ceny, sériových čísel,
 * IP adries, poznámok, servisu, farby, stavu a ďalších údajov konkrétneho kusa alebo firmy.
 */
export const CATALOG_KEYS = [
  'connector', 'powerW', 'rackU', 'rackWidth', 'depthMm', 'rearSupport', 'lightSource', 'lightType', 'cableVariant', 'dipSwitches', 'nodeProtocols', 'nodePorts',
  'trussType', 'trussShape', 'stageType', 'stageSize', 'audioType', 'djType', 'videoType', 'cameraSensor', 'hdmiOut',
  'itType', 'applianceType', 'ampKind', 'ampPresetSlots', 'mixerKind', 'mixerChannels', 'micKind', 'cableType',
  'rfRange', 'micType', 'standSize', 'wirelessRx', 'wirelessTxs', 'powered', 'rmsW', 'peakW', 'woofer', 'maxSplDb', 'connectors',
  'poleMount', 'subDesign', 'programW', 'maxSplPeakDb', 'sensitivityDb', 'impedanceOhm', 'freqRange', 'freqResponse',
  'coverage', 'crossover', 'biamp', 'hfDriver', 'weightKg', 'boxWidthCm', 'boxDepthCm', 'boxHeightCm', 'dmxModes',
  'ampW2', 'ampW4', 'ampW8', 'ampBridge4', 'ampBridge8', 'lengthM', 'thomannCode', 'compatibleAmps',
  'ledPanel', 'ledProcessor', 'display', 'rackRole',
] as const

/** Polia formulára, ktoré katalóg vyplní (rovnaké názvy ako vo formulári techniky). */
export const CATALOG_FORM_KEYS = [
  // Kód Thomann sa z databázy techniky predvyplní aj do formulára (odkaz na produkt pri technike).
  ...CATALOG_KEYS.filter((key) => key !== 'ledPanel' && key !== 'ledProcessor' && key !== 'display' && key !== 'compatibleAmps' && key !== 'rackRole'),
  'isLedPanel', 'ledPitchMm', 'ledWidthMm', 'ledHeightMm', 'ledPxW', 'ledPxH', 'ledWeightKg', 'ledMaxW', 'ledAvgW',
  'isLedProcessor', 'isDisplay', 'displayType', 'displayResW', 'displayResH', 'displayDiagonalIn', 'displayLumens',
  'procOutputs', 'procPixels', 'procInputs', 'procChip', 'procControl', 'procHdmi', 'procDvi', 'procSdi', 'procDp',
  'procVga', 'procInputW', 'procInputH',
] as const

/** Len technické údaje modelu (podľa CATALOG_KEYS), prázdne vynechané. */
export function catalogAttributes(attributes: EquipmentAttributes): EquipmentAttributes {
  const source = attributes as Record<string, unknown>
  const picked: Record<string, unknown> = {}
  for (const key of CATALOG_KEYS) {
    const value = source[key]
    if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) continue
    picked[key] = value
  }
  return picked as EquipmentAttributes
}

/**
 * Zosilňovače, ktoré box poháňajú (napr. L-Acoustics: len ich vlastné zosilňovače) a koľko boxov zvládne jeden výstup
 * a celý zosilňovač – podľa výrobcu (Amplification reference). Uložené pri modeli boxu v databáze techniky.
 */
export type CompatibleAmp = { model: string; perOutput: number; total: number; note?: string }

export function compatibleAmps(entry: Pick<CatalogEntry, 'attributes'> | undefined): CompatibleAmp[] {
  const value = (entry?.attributes as Record<string, unknown> | undefined)?.compatibleAmps
  if (!Array.isArray(value)) return []
  return value.filter(
    (amp): amp is CompatibleAmp => typeof amp === 'object' && amp !== null && typeof amp.model === 'string' && Number.isFinite(amp.perOutput) && Number.isFinite(amp.total),
  )
}

/** „LA12X (3 na výstup, 3 na zosilňovač) · LA4X (…)“ */
export function ampsText(amps: CompatibleAmp[], t: (sk: string, en: string) => string = (sk) => sk) {
  return amps
    .map((amp) => `${amp.model} (${amp.perOutput} ${t('na výstup', 'per output')}, ${amp.total} ${t('na zosilňovač', 'per amplifier')}${amp.note ? `, ${amp.note}` : ''})`)
    .join(' · ')
}

const ampKey = (text: string) => text.toLowerCase().replace(/[\s()-]/g, '').replace(/i$/, '')

/** Je technika daný zosilňovač? (LA7.16 aj LA7.16i, podľa modelu alebo názvu.) */
function isAmp(item: { manufacturer: string; model: string; name: string }, brand: string, ampModel: string) {
  if (item.manufacturer.trim().toLowerCase() !== brand.trim().toLowerCase()) return false
  const wanted = ampKey(ampModel)
  return ampKey(item.model) === wanted || ampKey(item.name).includes(wanted)
}

export type AmpReminder = { key: string; text: string }

/**
 * Pripomienky k zosilňovačom na evente / vo výpožičke: box, ktorý potrebuje konkrétne zosilňovače (L-Acoustics),
 * a žiadny z nich tam nie je – alebo ich je málo na počet boxov (počíta sa, akoby poháňali len tieto boxy).
 */
export function ampReminders(
  items: { manufacturer: string; model: string; name: string; kind: EquipmentKind; quantity: number }[],
  catalog: CatalogEntry[],
  where: string,
  t: (sk: string, en: string) => string = (sk) => sk,
): AmpReminder[] {
  const boxes = new Map<string, { entry: CatalogEntry; count: number }>()
  for (const item of items) {
    const entry = findCatalogEntry(catalog, item.kind, item.manufacturer, item.model)
    if (!entry || compatibleAmps(entry).length === 0) continue
    const current = boxes.get(entry.id) ?? { entry, count: 0 }
    current.count += item.quantity
    boxes.set(entry.id, current)
  }
  const result: AmpReminder[] = []
  for (const { entry, count } of boxes.values()) {
    const amps = compatibleAmps(entry)
    const present = amps.map((amp) => ({ amp, quantity: items.filter((item) => isAmp(item, entry.manufacturer, amp.model)).reduce((sum, item) => sum + item.quantity, 0) })).filter((row) => row.quantity > 0)
    const box = `${count} × ${entry.manufacturer} ${entry.model}`
    const list = amps.map((amp) => amp.model).join(', ')
    if (present.length === 0) {
      result.push({ key: `amp:${entry.id}`, text: `${where.charAt(0).toUpperCase()}${where.slice(1)} ${t('je', 'is')} ${box}, ${t('ale žiadny zosilňovač, ktorý ho poháňa – len', 'but no amplifier that drives it – only')} ${entry.manufacturer}: ${list}.` })
      continue
    }
    const capacity = present.reduce((sum, row) => sum + row.amp.total * row.quantity, 0)
    if (count > capacity) {
      const have = present.map((row) => `${row.quantity} × ${row.amp.model} (${row.amp.total} ${t('boxy', 'boxes')})`).join(', ')
      result.push({ key: `amp-capacity:${entry.id}`, text: `${box}: ${t('zosilňovače', 'amplifiers')} ${where} (${have}) ${t('zvládnu najviac', 'handle at most')} ${capacity} – ${t('pridajte ďalší zosilňovač', 'add another amplifier')}.` })
    }
  }
  return result
}

/** Odkaz na produkt v Thomanne podľa kódu (číslo artiklu); iný text sa vyhľadá. */
export function thomannUrl(code: string) {
  const value = code.trim()
  if (!value) return ''
  return /^\d{3,9}$/.test(value) ? `https://www.thomann.de/intl/prod_AR_${value}.html` : `https://www.thomann.de/intl/search_dir.html?sw=${encodeURIComponent(value)}`
}

/** Ktoré dôležité údaje modelu chýbajú (podľa druhu a typu) – pre Vývojár → Databáza techniky. */
export function catalogMissing(entry: Pick<CatalogEntry, 'kind' | 'attributes'>): string[] {
  const a = entry.attributes as Record<string, unknown>
  const has = (...keys: string[]) => keys.some((key) => a[key] !== undefined && a[key] !== null && a[key] !== '')
  const missing: string[] = []
  const need = (label: string, ...keys: string[]) => {
    if (!has(...keys)) missing.push(label)
  }
  const type = String(a.audioType ?? a.lightType ?? a.trussType ?? a.stageType ?? '')
  if (entry.kind === 'audio') {
    need('typ', 'audioType')
    if (['line_array', 'speaker', 'monitor', 'subwoofer', ''].includes(type)) {
      need('aktívny / pasívny', 'powered')
      need('výkon', 'rmsW', 'peakW', 'programW')
      need('frekvenčný rozsah', 'freqRange')
      need('max SPL / citlivosť', 'maxSplDb', 'maxSplPeakDb', 'sensitivityDb')
      if (a.powered !== 'active') need('impedancia', 'impedanceOhm')
      if (type !== 'subwoofer') need('vyžarovací uhol', 'coverage')
      need('meniče', 'woofer')
      need('váha', 'weightKg')
      need('rozmery', 'boxWidthCm')
    } else if (type === 'amplifier') {
      need('výkon 2 / 4 / 8 Ω', 'ampW4', 'ampW8', 'ampW2')
      need('váha', 'weightKg')
    } else if (type === 'mixer') need('počet kanálov', 'mixerChannels')
    else if (type === 'wireless' || type === 'iem') {
      need('frekvenčné pásmo', 'rfRange')
      need('prijímač', 'wirelessRx')
    } else if (type === 'microphone') need('typ mikrofónu', 'micType', 'micKind')
  } else if (entry.kind === 'light') {
    need('typ svetla', 'lightType')
    if (!type.startsWith('acc_')) {
      need('zdroj svetla', 'lightSource')
      need('príkon', 'powerW')
      need('DMX módy', 'dmxModes')
      need('váha', 'weightKg')
    }
  } else if (entry.kind === 'truss') {
    need('typ', 'trussType')
    if (type.startsWith('point')) need('dĺžka', 'lengthM')
    need('váha', 'weightKg')
  } else if (entry.kind === 'stage') {
    need('typ', 'stageType')
    need('veľkosť', 'stageSize')
    need('váha', 'weightKg')
  } else if (entry.kind === 'dj') need('typ', 'djType')
  else if (entry.kind === 'video') need('typ', 'videoType', 'ledPanel', 'ledProcessor', 'display')
  else if (entry.kind === 'it') need('typ', 'itType')
  else if (entry.kind === 'appliance') need('typ', 'applianceType')
  else if (entry.kind === 'cable') need('typ / konektor', 'cableType', 'connector')
  else if (Object.keys(a).length === 0) missing.push('všetko')
  need('kód Thomann', 'thomannCode')
  return missing
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Značky katalógu pre druh techniky (abecedne). */
export function catalogBrands(catalog: CatalogEntry[], kind: EquipmentKind) {
  const brands = new Map<string, string>()
  for (const entry of catalog) if (entry.kind === kind && !brands.has(entry.manufacturer.toLowerCase())) brands.set(entry.manufacturer.toLowerCase(), entry.manufacturer)
  return [...brands.values()].sort((a, b) => a.localeCompare(b, 'sk', { numeric: true }))
}

/** Modely značky v katalógu (abecedne). */
export function catalogModels(catalog: CatalogEntry[], kind: EquipmentKind, brand: string) {
  return catalog.filter((entry) => entry.kind === kind && same(entry.manufacturer, brand) && entry.model).sort((a, b) => a.model.localeCompare(b.model, 'sk', { numeric: true }))
}

export function findCatalogEntry(catalog: CatalogEntry[], kind: EquipmentKind, brand: string, model: string) {
  return catalog.find((entry) => entry.kind === kind && same(entry.manufacturer, brand) && same(entry.model, model))
}

export const catalogKeys = {
  all: ['equipment-catalog'] as const,
  review: ['equipment-catalog', 'review'] as const,
  feedback: ['equipment-catalog', 'feedback'] as const,
  usage: ['equipment-catalog', 'usage'] as const,
}

type Row = { id: string; kind: EquipmentKind; manufacturer: string; model: string; attributes: EquipmentAttributes | null; verified?: boolean | null }

/** Databáza vráti naraz najviac 1 000 riadkov – katalóg sa preto načíta po stranách. */
const CATALOG_PAGE = 1000

/** Celý katalóg; bez migrácie 0146 prázdny, bez 0153 všetko neoverené. */
export async function fetchCatalog(): Promise<CatalogEntry[]> {
  const loadAll = async (columns: string) => {
    const rows: Row[] = []
    for (let from = 0; from < 50 * CATALOG_PAGE; from += CATALOG_PAGE) {
      const { data, error } = await getSupabase().from('equipment_catalog').select(columns).order('manufacturer').order('id').range(from, from + CATALOG_PAGE - 1)
      if (error) return null
      rows.push(...(data as unknown as Row[]))
      if (data.length < CATALOG_PAGE) break
    }
    return rows
  }
  const rows = (await loadAll('id, kind, manufacturer, model, attributes, verified')) ?? (await loadAll('id, kind, manufacturer, model, attributes'))
  if (!rows) return []
  return rows.map((row) => ({ ...row, attributes: row.attributes ?? {}, verified: row.verified === true }))
}

export function useCatalog(enabled = true) {
  return useQuery({ queryKey: catalogKeys.all, queryFn: fetchCatalog, enabled, staleTime: 10 * 60_000, retry: false })
}

/**
 * Čo firma pri modeli z databázy zmenila alebo doplnila (len technické údaje). Prázdne = údaje sedia s databázou.
 * Polia, ktoré firma nevyplnila, sa neberú ako zmena.
 */
export function catalogChanges(entry: Pick<CatalogEntry, 'attributes'>, attributes: EquipmentAttributes): Record<string, unknown> {
  const mine = catalogAttributes(attributes) as Record<string, unknown>
  const theirs = entry.attributes as Record<string, unknown>
  const changes: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(mine)) {
    if (key === 'thomannCode' || key === 'compatibleAmps') continue
    if (JSON.stringify(value) !== JSON.stringify(theirs[key])) changes[key] = value
  }
  return changes
}

/** Firma pri modeli z databázy potvrdí údaje („confirm“) alebo pošle zmenu („correction“). Chyba sa ignoruje. */
export async function submitCatalogFeedback(companyId: string, catalogId: string, type: 'confirm' | 'correction', attributes: Record<string, unknown> = {}) {
  await getSupabase().rpc('submit_catalog_feedback', { _company_id: companyId, _catalog_id: catalogId, _type: type, _attributes: attributes })
}

export type CatalogFeedback = { id: string; catalogId: string; type: 'confirm' | 'correction'; attributes: Record<string, unknown>; companies: number; submittedAt: string }

export async function fetchFeedbackQueue(): Promise<CatalogFeedback[]> {
  const { data, error } = await getSupabase().rpc('catalog_feedback_queue')
  if (error) throw error
  type FeedbackRow = { id: string; catalog_id: string; type: 'confirm' | 'correction'; attributes: Record<string, unknown> | null; companies: number; submitted_at: string }
  return (data as FeedbackRow[]).map((row) => ({ id: row.id, catalogId: row.catalog_id, type: row.type, attributes: row.attributes ?? {}, companies: Number(row.companies), submittedAt: row.submitted_at }))
}

/** Vývojár: prijať (potvrdenie = overené, zmena = zlúčiť do modelu a overiť) alebo zamietnuť. */
export async function resolveCatalogFeedback(id: string, accept: boolean, attributes?: Record<string, unknown>) {
  const { error } = await getSupabase().rpc('resolve_catalog_feedback', { _submission_id: id, _accept: accept, _attributes: attributes ?? null })
  if (error) throw error
}

/** Vývojár: koľko firiem a kusov používa model z databázy. */
export async function fetchCatalogUsage(): Promise<Map<string, { companies: number; pieces: number }>> {
  const { data, error } = await getSupabase().rpc('catalog_usage')
  if (error) throw error
  return new Map((data as { catalog_id: string; companies: number; pieces: number }[]).map((row) => [row.catalog_id, { companies: Number(row.companies), pieces: Number(row.pieces) }]))
}

/** Návrh do katalógu (model, ktorý tam nie je). Chyba sa ignoruje – technika firmy je uložená tak či tak. */
export async function submitCatalogEntry(companyId: string, entry: { kind: EquipmentKind; manufacturer: string; model: string; name: string; attributes: EquipmentAttributes }) {
  await getSupabase().rpc('submit_catalog_entry', {
    _company_id: companyId,
    _kind: entry.kind,
    _manufacturer: entry.manufacturer.trim(),
    _model: entry.model.trim(),
    _name: entry.name.trim(),
    _attributes: catalogAttributes(entry.attributes),
  })
}

// Vývojár: overovanie návrhov a správa katalógu.

export async function fetchReviewQueue(): Promise<CatalogReviewItem[]> {
  const { data, error } = await getSupabase().rpc('catalog_review_queue')
  if (error) throw error
  type ReviewRow = Row & { name: string; companies: number; submitted_at: string }
  return (data as ReviewRow[]).map((row) => ({ id: row.id, kind: row.kind, manufacturer: row.manufacturer, model: row.model, attributes: row.attributes ?? {}, name: row.name, companies: Number(row.companies), submittedAt: row.submitted_at }))
}

export async function approveCatalogEntry(submissionId: string, entry: Pick<CatalogEntry, 'kind' | 'manufacturer' | 'model' | 'attributes'>) {
  const { error } = await getSupabase().rpc('approve_catalog_entry', {
    _submission_id: submissionId,
    _kind: entry.kind,
    _manufacturer: entry.manufacturer.trim(),
    _model: entry.model.trim(),
    _attributes: catalogAttributes(entry.attributes),
  })
  if (error) throw error
}

export async function rejectCatalogEntry(submissionId: string, note: string) {
  const { error } = await getSupabase().rpc('reject_catalog_entry', { _submission_id: submissionId, _note: note })
  if (error) throw error
}

/** Vývojár: overiť (alebo zrušiť overenie) modelom; vráti počet zmenených. */
export async function verifyCatalogEntries(ids: string[], verified: boolean): Promise<number> {
  const { data, error } = await getSupabase().rpc('verify_catalog_entries', { _ids: ids, _verified: verified })
  if (error) throw error
  return Number(data ?? 0)
}

/** Vývojár: úprava modelu (druh, značka, model, údaje, overenie). Rovnaký model už v katalógu → chyba 23505. */
export async function updateCatalogEntry(entry: Pick<CatalogEntry, 'id' | 'kind' | 'manufacturer' | 'model' | 'attributes' | 'verified'>) {
  const { error } = await getSupabase().rpc('update_catalog_entry', {
    _id: entry.id,
    _kind: entry.kind,
    _manufacturer: entry.manufacturer.trim(),
    _model: entry.model.trim(),
    _attributes: entry.attributes,
    _verified: entry.verified,
  })
  if (error) throw error
}

export async function deleteCatalogEntry(id: string) {
  const { error } = await getSupabase().rpc('delete_catalog_entry', { _id: id })
  if (error) throw error
}

const norm = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim()

/** Značka zo zoznamu podľa výrobcu, názvu alebo modelu (celé slovo, najdlhšia zhoda). */
export function guessBrand(brands: string[], ...texts: string[]): string | undefined {
  const words = ` ${texts.map(norm).join(' ')} `
  return [...brands].sort((a, b) => b.length - a.length).find((brand) => norm(brand) && words.includes(` ${norm(brand)} `))
}
