// Firmvér techniky: verzie po kusoch, porovnanie s najnovšou verziou modelu a koľko kusov je pozadu.
import { unitIdsOf, type Equipment } from '@/features/equipment/model'

/** Čísla vo verzii („v2.10.3 build 7“ → [2, 10, 3, 7]); rovnako ako `firmware_version_parts` v databáze. */
export function versionParts(version: string) {
  return (version.match(/\d{1,6}/g) ?? []).map(Number)
}

/** Porovnanie verzií po číslach: 2.10 > 2.9, 1.2 < 1.2.1. Záporné = `a` je staršia. */
export function compareVersions(a: string, b: string) {
  const left = versionParts(a)
  const right = versionParts(b)
  for (let index = 0; index < Math.max(left.length, right.length); index++) {
    if (index >= left.length) return -1
    if (index >= right.length) return 1
    if (left[index] !== right[index]) return left[index] - right[index]
  }
  return 0
}

/** Stránky výrobcov, ktoré smie robot čítať (rovnaký zoznam ako `firmware_url_allowed` v databáze). */
export const FIRMWARE_DOMAINS = [
  'shure.com', 'pioneerdj.com', 'alphatheta.com', 'sennheiser.com', 'sennheiser-sites.com', 'neumann.com', 'audio-technica.com',
  'behringer.com', 'midasconsoles.com', 'musictribe.com', 'allen-heath.com', 'digico.biz', 'soundcraft.com', 'yamaha.com',
  'yamahaproaudio.com', 'steinberg.net', 'rcf.it', 'dbtechnologies.com', 'l-acoustics.com', 'd-and-b.com', 'jblpro.com',
  'crownaudio.com', 'powersoft.com', 'lab-gruppen.com', 'wisycom.com', 'lectrosonics.com', 'rode.com', 'denondj.com', 'rane.com',
  'native-instruments.com', 'serato.com', 'roland.com', 'ma-lighting.com', 'avolites.com', 'chamsys.co.uk', 'robe.cz',
  'claypaky.com', 'martin.com', 'chauvetprofessional.com', 'chauvetdj.com', 'elationlighting.com', 'adj.com', 'ayrton.eu',
  'glp.de', 'blackmagicdesign.com', 'novastar.tech', 'luminex.be', 'obsidiancontrol.com', 'github.com',
] as const

/** Len https a len povolená doména výrobcu (alebo jej subdoména). */
export function firmwareUrlAllowed(url: string) {
  if (url.length > 500 || /\s/.test(url)) return false
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || (parsed.port && parsed.port !== '443')) return false
  const host = parsed.hostname.toLowerCase()
  return FIRMWARE_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`))
}

export type CheckStatus = 'new' | 'ok' | 'newer' | 'changed' | 'unreadable' | 'blocked' | 'failed'

/** Sledovaný model: najnovšia verzia a stránka výrobcu; `detectedVersion` navrhol robot, potvrdzuje človek. */
export type FirmwareModel = {
  id: string
  manufacturer: string
  model: string
  latestVersion: string
  url: string
  note: string
  checkStatus: CheckStatus
  checkedAt: string | null
  detectedVersion: string | null
  pending: boolean
}

/** Zapísaná verzia: `unit` 0 = celá položka (všetky kusy), inak číslo kusu. */
export type FirmwareEntry = { equipmentId: string; unit: number; version: string; updatedOn: string }

const norm = (text: string) => text.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/\s+/g, ' ')

/** Patrí položka techniky k modelu? Model bez názvu modelu = všetko od výrobcu. */
export function matchesModel(item: Pick<Equipment, 'manufacturer' | 'model'>, model: Pick<FirmwareModel, 'manufacturer' | 'model'>) {
  if (norm(item.manufacturer) !== norm(model.manufacturer)) return false
  return !model.model.trim() || norm(item.model) === norm(model.model)
}

export type UnitVersion = { unit: number; version: string; updatedOn: string | null; behind: boolean; unknown: boolean }
export type ItemFirmware = { item: Equipment; perUnit: boolean; whole: FirmwareEntry | null; units: UnitVersion[] }
export type ModelOverview = { model: FirmwareModel; items: ItemFirmware[]; total: number; behind: number; unknown: number }

/** Kusy po položkách: vlastná verzia kusu, inak verzia celej položky; `behind` = staršia než najnovšia. */
export function itemFirmware(item: Equipment, entries: FirmwareEntry[], latest: string): ItemFirmware {
  const own = entries.filter((entry) => entry.equipmentId === item.id)
  const whole = own.find((entry) => entry.unit === 0) ?? null
  const perUnit = item.trackUnits && item.quantity > 1
  const ids = perUnit ? unitIdsOf(item) : [0]
  const units = ids.map((unit) => {
    const entry = own.find((row) => row.unit === unit && unit !== 0) ?? whole
    const version = entry?.version ?? ''
    return {
      unit,
      version,
      updatedOn: entry?.updatedOn ?? null,
      unknown: !version,
      behind: Boolean(version && latest.trim() && compareVersions(version, latest) < 0),
    }
  })
  return { item, perUnit, whole, units }
}

/** Prehľad modelu: koľko kusov má, koľko je pozadu a pri koľkých verziu nepoznáme. Nerozlíšená položka sa ráta celým počtom. */
export function modelOverview(model: FirmwareModel, equipment: Equipment[], entries: FirmwareEntry[]): ModelOverview {
  const items = equipment.filter((item) => matchesModel(item, model)).map((item) => itemFirmware(item, entries, model.latestVersion))
  let total = 0
  let behind = 0
  let unknown = 0
  for (const entry of items) {
    const weight = entry.perUnit ? 1 : Math.max(entry.item.quantity, 1)
    for (const unit of entry.units) {
      total += weight
      if (unit.behind) behind += weight
      if (unit.unknown) unknown += weight
    }
  }
  return { model, items, total, behind, unknown }
}

// Druhy bez firmvéru – nenavrhujú sa.
const NO_FIRMWARE = new Set<Equipment['kind']>(['cable', 'truss', 'stage', 'consumable'])

/** Návrhy modelov na sledovanie: výrobca + model z techniky, ktoré ešte nie sú sledované (najčastejšie prvé). */
export function modelSuggestions(equipment: Equipment[], tracked: Pick<FirmwareModel, 'manufacturer' | 'model'>[]) {
  const counts = new Map<string, { manufacturer: string; model: string; count: number }>()
  for (const item of equipment) {
    if (!item.manufacturer.trim() || !item.model.trim() || NO_FIRMWARE.has(item.kind)) continue
    const key = `${norm(item.manufacturer)}|${norm(item.model)}`
    const current = counts.get(key) ?? { manufacturer: item.manufacturer.trim(), model: item.model.trim(), count: 0 }
    current.count += Math.max(item.quantity, 1)
    counts.set(key, current)
  }
  return [...counts.values()]
    .filter((entry) => !tracked.some((model) => norm(model.manufacturer) === norm(entry.manufacturer) && norm(model.model) === norm(entry.model)))
    .sort((a, b) => b.count - a.count || a.manufacturer.localeCompare(b.manufacturer, 'sk') || a.model.localeCompare(b.model, 'sk'))
}
