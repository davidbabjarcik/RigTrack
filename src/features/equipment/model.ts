import { cleanCounters, MAX_COUNTERS } from './hours'
import { WHEEL_PLACES, type WheelPlace } from '@/lib/dimensions'
import { z } from 'zod'
import { DEFAULT_CHECK_DAYS, levelDays, type CheckLevel, type CheckLevelDays } from '@/features/checks/levels'
import type { CategoryColor } from './categoryColors'
import { COLOR_PARTS, colorMixName, type ColorPart, type ColorWheel, colorsFromChannels, type Gobo } from './dmxChannels'
import { normalizePort } from './dmxNode'
import { tf, tx } from '@/lib/i18n'

export const EQUIPMENT_STATUSES = ['available', 'loaned', 'in_service', 'damaged', 'archived', 'retired', 'sold'] as const
export type EquipmentStatus = (typeof EQUIPMENT_STATUSES)[number]

export const STATUS_LABELS: Record<EquipmentStatus, string> = {
  available: 'Dostupná',
  loaned: 'Vypožičaná',
  in_service: 'V servise',
  damaged: 'Poškodená',
  retired: 'Vyradená',
  archived: 'Archívna',
  sold: 'Predaná',
}

/** Technika, ktorú firma už nepoužíva: vyradená alebo predaná (v technike ostáva, ale nikde sa neponúka). */
export function isGone(status: EquipmentStatus) {
  return status === 'retired' || status === 'sold'
}

/** Dá sa dať na event alebo výpožičku: nie vyradená ani predaná; archívnu len CEO firmy. */
export function isUsable(status: EquipmentStatus, isCeo: boolean) {
  return !isGone(status) && (status !== 'archived' || isCeo)
}

// Druh určuje, na čo sa formulár pýta. Zodpovedá check constraint v 0007_equipment_details.sql.
// Poradie vo výbere: zvuk, svetlo, stage, pódium, káble, spotrebný materiál, ostatné.
export const EQUIPMENT_KINDS = ['audio', 'light', 'video', 'dj', 'truss', 'stage', 'cable', 'it', 'appliance', 'consumable', 'general'] as const
export type EquipmentKind = (typeof EQUIPMENT_KINDS)[number]

export const KIND_LABELS: Record<EquipmentKind, string> = {
  general: 'Ostatné / všeobecné',
  cable: 'Kábel',
  light: 'Svetlo',
  video: 'Video (LED, procesory, projektory)',
  dj: 'DJ technika',
  it: 'IT (mobil, tablet, notebook…)',
  appliance: 'Spotrebiče (kávovar, chladnička…)',
  audio: 'Zvuk',
  truss: 'Stage – hliník / truss',
  stage: 'Pódium (Nivtec a príslušenstvo)',
  consumable: 'Spotrebný materiál',
}

export const LIGHT_SOURCES = ['led', 'discharge', 'halogen', 'laser', 'other'] as const
export type LightSource = (typeof LIGHT_SOURCES)[number]

/** Typ hliníka: koľko-bodový truss, ground support, príslušenstvo, stojany a lifty. */
export const TRUSS_TYPES = ['point1', 'point2', 'point3', 'point4', 'ground_support', 'accessory', 'stand_lift'] as const
export type TrussType = (typeof TRUSS_TYPES)[number]
export const TRUSS_TYPE_LABELS: Record<TrussType, string> = {
  point1: '1-point truss',
  point2: '2-point truss',
  point3: '3-point truss',
  point4: '4-point truss',
  ground_support: 'Ground support',
  accessory: 'Príslušenstvo k trussu',
  stand_lift: 'Stojany / lifty',
}
/** Tvar dielu trussu: rovný, roh, T (tečko), kríž, kocka, kruh / oblúk. */
export const TRUSS_SHAPES = ['straight', 'corner', 'tee', 'cross', 'box', 'circle', 'other'] as const
export type TrussShape = (typeof TRUSS_SHAPES)[number]
export const TRUSS_SHAPE_LABELS: Record<TrussShape, string> = {
  straight: 'Rovný',
  corner: 'Roh',
  tee: 'T (tečko)',
  cross: 'Kríž',
  box: 'Kocka',
  circle: 'Kruh / oblúk',
  other: 'Iný tvar',
}

/** Pódium: dosky alebo príslušenstvo. */
export const WIRELESS_TX = ['handheld', 'bodypack', 'both'] as const
export type WirelessTx = (typeof WIRELESS_TX)[number]
export const WIRELESS_TX_LABELS: Record<WirelessTx, string> = { handheld: 'ručný mikrofón (handka)', bodypack: 'bodypack (madona / headset)', both: 'ručný aj bodypack' }
/** Druh vysielača v zozname. */
export const TRANSMITTER_KINDS = ['handheld', 'bodypack'] as const
export type TransmitterKind = (typeof TRANSMITTER_KINDS)[number]
export const TRANSMITTER_LABELS: Record<TransmitterKind, string> = { handheld: 'Ručný (handka)', bodypack: 'Bodypack (madona / headset)' }
export type WirelessTransmitter = { kind: TransmitterKind; model: string; count: number }

/** Kapsula ako text: „DPA d:facto 4018V“ (výrobca sa nezopakuje, ak už je v názve). */
export function capsuleLabel(capsule: { manufacturer: string; name: string }) {
  const name = capsule.name.trim()
  const maker = capsule.manufacturer.trim()
  return maker && !name.toLowerCase().startsWith(maker.toLowerCase()) ? `${maker} ${name}` : name
}

/** Vysielač ako text do zoznamu / detailu: „2× ručný MTH410“. */
export const transmitterLabel = (item: WirelessTransmitter) => `${item.count > 1 ? `${item.count}× ` : ''}${item.kind === 'handheld' ? tx('ručný') : 'bodypack'}${item.model ? ` ${item.model}` : ''}`

/**
 * Návrh názvu a modelu bezdrôtového systému z vyplnených polí, napr. „Wisycom MRK960 – 2× MTH410 + DPA d:facto 4018V“
 * a model „MRK960 + MTH410“. Kapsula sa pridá k ručným vysielačom. Len návrh – použije sa až po kliknutí.
 */
export function wirelessSuggestion(input: { manufacturer: string; receiver: string; transmitters: WirelessTransmitter[]; capsules: string[] }) {
  const receiver = input.receiver.trim()
  const models = [receiver, ...input.transmitters.map((item) => item.model.trim())].filter(Boolean)
  const model = [...new Set(models)].join(' + ')
  const capsule = input.capsules.join(' / ')
  const parts = input.transmitters
    .filter((item) => item.model.trim())
    .map((item) => `${item.count > 1 ? `${item.count}× ` : ''}${item.model.trim()}${item.kind === 'handheld' && capsule ? ` + ${capsule}` : ''}`)
  const head = [input.manufacturer.trim(), receiver].filter(Boolean).join(' ')
  const name = [head, parts.join(', ')].filter(Boolean).join(' – ')
  return { name: name.slice(0, 120), model: model.slice(0, 120) }
}

/** Vysielače systému – nový zoznam, alebo starý jeden vysielač z verzie 6.10. */
export function wirelessTransmitters(a: Pick<EquipmentAttributes, 'wirelessTxs' | 'wirelessTx' | 'wirelessTxModel'>): WirelessTransmitter[] {
  if (a.wirelessTxs?.length) return a.wirelessTxs
  if (!a.wirelessTx && !a.wirelessTxModel) return []
  if (a.wirelessTx === 'both') return [{ kind: 'handheld', model: a.wirelessTxModel ?? '', count: 1 }, { kind: 'bodypack', model: '', count: 1 }]
  return [{ kind: a.wirelessTx === 'bodypack' ? 'bodypack' : 'handheld', model: a.wirelessTxModel ?? '', count: 1 }]
}

export const STAGE_TYPES = ['deck', 'accessory'] as const
export type StageType = (typeof STAGE_TYPES)[number]
export const STAGE_TYPE_LABELS: Record<StageType, string> = { deck: 'Dosky', accessory: 'Príslušenstvo' }

/** Truss, ktorý má dĺžku dielu (1–4-point). */
export const isTrussSection = (type: TrussType | '' | undefined) => !type || type.startsWith('point')

/** Typ svetla v skupinách; „acc_“ je príslušenstvo (bez príkonu, zdroja a DMX). */
export const LIGHT_TYPE_GROUPS = [
  { label: 'Pohyblivé svetlá', types: ['moving_beam', 'moving_wash', 'moving_spot', 'moving_hybrid'] },
  { label: 'Statické svetlá', types: ['led_par', 'led_bar'] },
  { label: 'Efektové svetlá', types: ['blinder', 'strobe', 'pixel_line', 'laser', 'special_fx'] },
  { label: 'Profilové / divadelné', types: ['profile', 'fresnel'] },
  { label: 'Výrobníky', types: ['smoke', 'hazer', 'fazer'] },
  { label: 'Príslušenstvo', types: ['acc_hook', 'acc_clamp', 'acc_barndoor', 'acc_converter', 'acc_console', 'acc_license', 'acc_fluid', 'acc_other'] },
] as const
export const LIGHT_TYPES = LIGHT_TYPE_GROUPS.flatMap((group) => group.types)
export type LightType = (typeof LIGHT_TYPE_GROUPS)[number]['types'][number]
export const LIGHT_TYPE_LABELS: Record<LightType, string> = {
  moving_beam: 'Beam',
  moving_wash: 'Wash',
  moving_spot: 'Spot',
  moving_hybrid: 'Hybrid',
  led_par: 'LED PAR',
  led_bar: 'LED bar',
  blinder: 'Blinder',
  strobe: 'Strobo',
  pixel_line: 'Pixel line',
  laser: 'Laser',
  special_fx: 'Špeciálne efekty',
  profile: 'Profil',
  fresnel: 'Fresnel',
  smoke: 'Dymostroj',
  hazer: 'Hazer',
  fazer: 'Fazer',
  acc_hook: 'Háky',
  acc_clamp: 'Klemy',
  acc_barndoor: 'Klapky',
  acc_converter: 'Prevodníky (DMX / sieť)',
  acc_console: 'Mixpult na svetlá',
  acc_license: 'Licenčné kľúče',
  acc_fluid: 'Kvapaliny',
  acc_other: 'Iné príslušenstvo',
}

export const LIGHT_SOURCE_LABELS: Record<LightSource, string> = {
  led: 'LED',
  discharge: 'Výbojka',
  halogen: 'Halogén',
  laser: 'Laser',
  other: 'Iné',
}

// Horna a slimák sú to isté (hornový sub); staré „snail“ sa číta ako horna.
export const SUB_DESIGN_LABELS = { direct: 'Priamy (bass reflex)', horn: 'Horna (slimák)' } as const

/** Video okrem LED a obrazoviek: kamery, statívy, objektívy, gimbaly. */
export const VIDEO_TYPES = ['camera', 'tripod', 'lens', 'gimbal', 'other'] as const
export type VideoType = (typeof VIDEO_TYPES)[number]
export const VIDEO_TYPE_LABELS: Record<VideoType, string> = { camera: 'Kamera', tripod: 'Statív', lens: 'Objektív', gimbal: 'Gimbal', other: 'Iné video' }

/** Kamera: snímač (full frame, APS-C) alebo akčná kamera. */
export const CAMERA_SENSORS = ['full_frame', 'aps_c', 'action', 'other'] as const
export type CameraSensor = (typeof CAMERA_SENSORS)[number]
export const CAMERA_SENSOR_LABELS: Record<CameraSensor, string> = { full_frame: 'Full frame', aps_c: 'APS-C', action: 'Akčná kamera', other: 'Iný snímač' }

export const IT_TYPES = ['phone', 'tablet', 'laptop', 'computer', 'network', 'other'] as const
export type ItType = (typeof IT_TYPES)[number]
export const IT_TYPE_LABELS: Record<ItType, string> = { phone: 'Mobil', tablet: 'Tablet / iPad', laptop: 'Notebook', computer: 'Počítač', network: 'Router / sieť', other: 'Iné IT' }

export const APPLIANCE_TYPES = ['coffee', 'fridge', 'kettle', 'heater', 'other'] as const
export type ApplianceType = (typeof APPLIANCE_TYPES)[number]
export const APPLIANCE_TYPE_LABELS: Record<ApplianceType, string> = { coffee: 'Kávovar', fridge: 'Chladnička', kettle: 'Rýchlovarná kanvica', heater: 'Ohrievač', other: 'Iný spotrebič' }

/** Podtyp DJ techniky. */
export const DJ_TYPES = ['mixer', 'player', 'turntable', 'all_in_one', 'pc_controller', 'other'] as const
export type DjType = (typeof DJ_TYPES)[number]
export const DJ_TYPE_LABELS: Record<DjType, string> = {
  mixer: 'Mix (DJ mixpult)',
  player: 'Player',
  turntable: 'Gramofón',
  all_in_one: 'All-in-one konzola',
  pc_controller: 'Konzola na PC',
  other: 'Iné',
}

/** Čo je to za zvukovú techniku; podľa toho sa dá v zozname hľadať aj triediť. */
export const AUDIO_TYPES = ['line_array', 'speaker', 'monitor', 'subwoofer', 'mixer', 'amplifier', 'microphone', 'wireless', 'iem', 'di', 'stagebox', 'processor', 'speaker_stand', 'mic_stand', 'other'] as const
/** Stojany (na repráky a mikrofóny) – vlastná skupina vo výbere. */
export const STAND_TYPES = ['speaker_stand', 'mic_stand'] as const
/** Typy zvuku v skupine PA (ozvučenie); ostatné sú mikrofóny, stageboxy a pod. */
export const PA_TYPES = ['line_array', 'speaker', 'monitor', 'subwoofer', 'mixer', 'amplifier', 'processor', 'stagebox'] as const
export const MIC_STAND_SIZES = ['tall', 'short', 'clamp'] as const
export type MicStandSize = (typeof MIC_STAND_SIZES)[number]
export const MIC_STAND_SIZE_LABELS: Record<MicStandSize, string> = { tall: 'Vysoký', short: 'Nízky', clamp: 'Klipsa / objímka' }
/** DI box sa zadáva pri kábloch (Kábel → typ DI box); starší zvuk s typom DI ostáva platný. */
export const HIDDEN_AUDIO_TYPES = ['di'] as const
export type AudioType = (typeof AUDIO_TYPES)[number]

export const AUDIO_TYPE_LABELS: Record<AudioType, string> = {
  line_array: 'Line array (LA systém)',
  speaker_stand: 'Stojan na repráky',
  mic_stand: 'Stojan na mikrofón',
  mixer: 'Mixpult',
  microphone: 'Mikrofón',
  speaker: 'Live / portable PA (vrch)',
  subwoofer: 'Sub (basák)',
  monitor: 'Monitor',
  amplifier: 'Zosilňovač',
  processor: 'Procesor / DSP',
  di: 'DI box',
  stagebox: 'Stagebox',
  wireless: 'Bezdrôtový systém',
  iem: 'In-ear',
  other: 'Iné',
}

/** Bežné varianty kábla toho istého typu (napr. jack). */
export const CABLE_VARIANTS = ['Stereo', 'Silent', 'Mono', 'Insert', 'Y'] as const

export const COMMON_CONNECTORS = [
  'XLR',
  'DMX 3-pin',
  'DMX 5-pin',
  'powerCON napájací',
  'powerCON prepojovací',
  'powerCON TRUE1',
  'Schuko',
  'CEE 16A',
  'CEE 32A',
  'speakON',
  'Jack 6,3 mm',
  'RJ45 / etherCON',
  'SDI (BNC)',
  'HDMI',
]

/** Údaje špecifické pre druh techniky (stĺpec equipment.attributes). */
export type EquipmentAttributes = {
  connector?: string
  lengthM?: number
  /** Kábel: kto ho vyrobil a koľko kusov (z 10 XLR spravil 8 Jano a 2 Fero). */
  makers?: { name: string; count: number }[]
  /** Kábel kúpený hotový (nikto ho nevyrábal). */
  boughtReady?: boolean
  powerW?: number
  lightSource?: LightSource
  /** Typ hliníka (1–4-point, ground support, príslušenstvo, stojany / lifty). */
  trussType?: TrussType
  trussShape?: TrussShape
  /** Pódium: dosky (značka, veľkosť) alebo príslušenstvo. */
  stageType?: StageType
  stageBrand?: string
  stageSize?: string
  /** Technika, ktorá do case ani racku nepatrí (napr. stojany, kabeláž na cievke) – nehlási sa ako „mimo case“. */
  noCase?: boolean
  /** Na hárku s obsahom case ako príslušenstvo (samostatná časť pod obsahom; kábel nie je v tabuľke dĺžok). */
  sheetAccessory?: boolean
  /** Kábel: variant toho istého typu (napr. stereo, silent jack); prázdne = obyčajný. */
  cableVariant?: string
  /** Svetlo: adresa sa nastavuje DIP prepínačmi (inak displejom / menu) – počet prepínačov a poznámka. */
  dipSwitches?: number
  dipNote?: string
  /** Mixpult na svetlá, prevodník: na akej verzii softvéru / firmvéru funguje (napr. Titan v17). */
  softwareVersion?: string
  /** Art-Net / sACN node: aktuálne zapnuté protokoly a výstupy s universe. */
  nodeProtocols?: ('artnet' | 'sacn')[]
  nodePorts?: { port: number; artnet?: number | null; sacn?: number | null; universe?: number | null; protocol?: 'artnet' | 'sacn'; note?: string }[]
  /** Technika vo vlastnom obale (napr. reprobox v obale) – nie je v case, ale ani „mimo case“. */
  inCover?: boolean
  /** Aký obal (nepovinné), napr. „obal na top“. */
  coverNote?: string
  /** Svetlo bez DMX (napr. halogénový fresnel, blinder) – stmieva sa externým dimmerom, len 230 V. */
  externalDimmer?: boolean
  /** Sledovať prevádzkové hodiny (zosilňovače, svetlá) a s akou úrovňou kontroly odčítavať počítadlo. */
  trackHours?: boolean
  hoursPriority?: CheckLevel
  /** Názov hlavného počítadla (napr. Beh hlavy; prázdne = Prevádzkové hodiny) a ďalšie počítadlá (napr. Výbojka). */
  hoursLabel?: string
  hourCounters?: string[]
  /** Výbojka / halogén: kedy sa naposledy menila a stav počítadla pri výmene. */
  lampChangedOn?: string
  lampChangedHours?: number
  /** Typ svetla (pohyblivé, statické, efektové, divadelné, výrobníky, príslušenstvo). */
  lightType?: LightType
  /** Typ zvukovej techniky (mixpult, mikrofón…). */
  audioType?: AudioType
  /** Podtyp DJ techniky (mix, player, gramofón…). */
  djType?: DjType
  videoType?: VideoType
  cameraSensor?: CameraSensor
  /** Kamera má HDMI výstup (čistý obraz do prepínača / LED). */
  hdmiOut?: boolean
  itType?: ItType
  applianceType?: ApplianceType
  /** DJ technika: rok a krajina výroby, farba, stav. */
  madeYear?: number
  madeIn?: string
  /** Zosilňovač: výkon (W) pri 2 Ω na kanál, 4 Ω a 8 Ω na kanál a v bridge. */
  ampW2?: number
  ampW4?: number
  ampW8?: number
  ampBridge4?: number
  ampBridge8?: number
  /** Zosilňovač analógový alebo digitálny (DSP s presetmi). */
  ampKind?: 'analog' | 'digital'
  /** Digitálny zosilňovač: koľko presetov sa doň zmestí a ktoré sú zapísané (aj ku ktorému reproboxu). */
  ampPresetSlots?: number
  /** ID digitálneho zosilňovača v sieti (napr. HiQnet / Device ID); pri viacerých kusoch „#1: 101, #2: 102“. */
  ampDeviceId?: string
  ampPresets?: AmpPreset[]
  color?: string
  condition?: Condition
  /** Mixpult: analógový / digitálny, počet kanálov a pri digitálnom karta (Dante, MADI, USB…). */
  mixerKind?: 'analog' | 'digital'
  mixerChannels?: number
  mixerCard?: string
  /** Kábel alebo DI box (pri druhu Kábel). */
  cableType?: 'cable' | 'adapter' | 'di'
  /** Bezdrôtový systém / in-ear: frekvenčný rozsah (napr. G51 470–534 MHz). */
  rfRange?: string
  /** Mikrofón: káblový alebo bezdrôtový, dynamický alebo kondenzátorový (ten potrebuje phantom 48 V). */
  micKind?: 'wired' | 'wireless'
  micType?: 'dynamic' | 'condenser'
  /** Stojan na mikrofón: vysoký, nízky alebo klipsa – podľa toho ho input list ponúka. */
  standSize?: MicStandSize
  /** Bezdrôtový mikrofón: kapsule, ktoré k nemu pasujú (id zo zoznamu kapsúl). */
  capsuleIds?: string[]
  /** Bezdrôtový systém: model prijímača (napr. MRK960) a vysielače – ručné (handka) aj bodypacky, každý s modelom a počtom. */
  wirelessRx?: string
  wirelessTxs?: WirelessTransmitter[]
  /** Staré (6.10): jeden vysielač; číta sa ako prvý zo zoznamu. */
  wirelessTx?: WirelessTx
  wirelessTxModel?: string
  /** Reprobox / sub / odposluch: aktívny alebo pasívny, výkon RMS a peak, woofery, max SPL, konektory, hniezdo na stojan. */
  powered?: 'active' | 'passive'
  rmsW?: number
  peakW?: number
  woofer?: string
  maxSplDb?: number
  connectors?: string
  poleMount?: boolean
  /** Katalógové údaje PA (napr. z listu JBL): výkon program, SPL peak, citlivosť, impedancia, frekvencie, uhol, výhybka, bi-amp, HF driver. */
  programW?: number
  maxSplPeakDb?: number
  sensitivityDb?: number
  impedanceOhm?: number
  freqRange?: string
  freqResponse?: string
  coverage?: string
  crossover?: string
  biamp?: boolean
  hfDriver?: string
  /** Spoločná databáza techniky: číslo artiklu v Thomanne (len v katalógu, kvôli objednávaniu). */
  thomannCode?: string
  /** Sub: konštrukcia – priamy (bass reflex) alebo horna (slimák); „snail“ len v starých záznamoch. */
  subDesign?: 'direct' | 'horn' | 'snail'
  /** Váha jedného kusu (kg). */
  weightKg?: number
  /** 19" rack: výška v U, šírka (celá / 1/2 / 1/3 – napr. prijímače v rack kite), hĺbka v mm, zadné uchytenie. */
  rackU?: number
  rackWidth?: 'full' | 'half' | 'third'
  /** Kategória v knižnici racku (len z databázy techniky). */
  rackRole?: string
  depthMm?: number
  rearSupport?: boolean
  /** Nákupná cena jedného kusu (€) a za koľko rokov sa odpíše do nuly. */
  purchasePrice?: number
  depreciationYears?: number
  /** Predaná technika: kedy, komu a za koľko (€ za celú položku). */
  soldOn?: string
  soldTo?: string
  soldPrice?: number
  /** Prefix siete pri IP adrese, napr. 24 (= maska 255.255.255.0). */
  ipPrefix?: number
  /** IP prideľuje DHCP (nemá pevnú adresu). */
  ipDhcp?: boolean
  /** Vonkajšie rozmery boxu (reprobox, sub, odposluch) v cm – napr. pre delay kalkulačku subov. */
  boxWidthCm?: number
  boxDepthCm?: number
  boxHeightCm?: number
  /** Rozmery boxu sú zmerané vrátane rohov / kovania (true) alebo bez (false). */
  boxWithCorners?: boolean
  /** Kde má box kolieska. */
  boxWheels?: WheelPlace
  /** Výška spodku boxu nad zemou na kolieskach (cm). */
  boxFloorGapCm?: number
  /** Vlastné oneskorenie subu v ms (hornový sub / „slimák“ má zvuk dlhšiu cestu) – pre delay kalkulačku. */
  subDelayMs?: number
  /** DMX módy svetla: názov a počet kanálov, napr. Standard 16 ch. */
  dmxModes?: DmxMode[]
  /** Farby svetla: zložky miešania (R, G, B, W…) a farebné koliesko (počet farieb a ich názvy s farbou). */
  colorParts?: ColorPart[]
  colorWheel?: ColorWheel
  /** Gobá s DMX hodnotami a obrázkami. */
  gobos?: Gobo[]
  /** LED panel (pre LED kalkulačku): rozmer, pixely, váha a príkon jedného panela. */
  ledPanel?: LedPanelSpec
  /** LED procesor (napr. Novastar): výstupy, pixely na výstup, vstupy a ich rozlíšenie. */
  ledProcessor?: LedProcessorSpec
  /** Obrazovka: TV, monitor alebo projektor s rozlíšením a uhlopriečkou (palce) / svetelným výkonom. */
  display?: DisplaySpec
}

export const DISPLAY_TYPES = ['tv', 'monitor', 'projector'] as const
export type DisplayType = (typeof DISPLAY_TYPES)[number]
export const DISPLAY_TYPE_LABELS: Record<DisplayType, string> = { tv: 'TV', monitor: 'Monitor', projector: 'Projektor' }
export type DisplaySpec = { type: DisplayType; resW?: number; resH?: number; diagonalIn?: number; lumens?: number }

export const PROCESSOR_CONTROLS = ['usb_ethernet', 'usb', 'ethernet'] as const
export type ProcessorControl = (typeof PROCESSOR_CONTROLS)[number]
export const PROCESSOR_CONTROL_LABELS: Record<ProcessorControl, string> = { usb_ethernet: 'USB aj Ethernet', usb: 'len USB', ethernet: 'len Ethernet' }
/** Typy vstupov procesora; počet kusov každého. */
export const PROCESSOR_INPUTS = ['hdmi', 'dvi', 'sdi', 'dp', 'vga'] as const
export type ProcessorInput = (typeof PROCESSOR_INPUTS)[number]
export const PROCESSOR_INPUT_LABELS: Record<ProcessorInput, string> = { hdmi: 'HDMI', dvi: 'DVI', sdi: 'SDI', dp: 'DisplayPort', vga: 'VGA' }

export type LedProcessorSpec = {
  outputs: number
  pixelsPerOutput: number
  /** Vstupov spolu (súčet podľa typov). */
  inputs: number
  inputW: number
  inputH: number
  chip?: string
  control?: ProcessorControl
  inputTypes?: Partial<Record<ProcessorInput, number>>
}

export type LedPanelSpec = { widthMm: number; heightMm: number; pxW: number; pxH: number; weightKg: number; maxW: number; avgW: number; pitchMm?: number }

/** DMX mód: názov, počet kanálov a nepovinný rozpis – čo robí ktorý kanál (riadok = kanál, napr. „Pan“). */
export type DmxMode = { name: string; channels: number; map?: string }

/** Rozpis kanálov módu: [[1, 'Pan'], [2, 'Tilt']…]; prázdne riadky sa preskočia. */
export const channelMap = (mode: DmxMode) =>
  (mode.map ?? '')
    .split('\n')
    .map((text, index) => [index + 1, text.trim()] as const)
    .filter(([, text]) => text)

/** Odkaz pri technike: návod, fixtúra (GDTF / Capture), firmvér… */
export const LINK_TAGS = ['manual', 'fixture', 'firmware', 'datasheet', 'video', 'other'] as const
export type LinkTag = (typeof LINK_TAGS)[number]
export const LINK_TAG_LABELS: Record<LinkTag, string> = {
  manual: 'Návod',
  fixture: 'Fixtúra',
  firmware: 'Firmvér / softvér',
  datasheet: 'Datasheet',
  video: 'Video',
  other: 'Iné',
}
export type EquipmentLink = { title: string; url: string; tag: LinkTag }

/** Sedí svetlo s fixtúrou v Capture? */
export const CAPTURE_MATCHES = ['yes', 'partial', 'no'] as const
export type CaptureMatch = (typeof CAPTURE_MATCHES)[number]
export const CAPTURE_MATCH_LABELS: Record<CaptureMatch, string> = { yes: 'Áno', partial: 'Čiastočne', no: 'Nie' }

export type LabelRole = 'main' | 'secondary'

export type Lookup = { id: string; name: string; consumable?: boolean; color?: CategoryColor | null }

export type Equipment = {
  id: string
  name: string
  kind: EquipmentKind
  attributes: EquipmentAttributes
  categoryId: string | null
  locationId: string | null
  caseId: string | null
  /** Rola na flight case štítku: jeden hlavný prvok case (s fotkou) a vedľajšie prvky. */
  labelRole: LabelRole | null
  /** Pri tomto počte kusov (a menej) sa položka objaví v zozname „treba kúpiť“. */
  minQuantity: number | null
  quantity: number
  /** Každý kus má číslo (#1..počet) a vlastnú históriu; inak sa technika ráta len na počet. */
  trackUnits: boolean
  /** Vlastné čísla kusov (napr. 1, 4, 8); prázdne = kusy 1..počet. */
  unitIds: number[]
  /** Cena prenájmu za kus a deň; bez nej sa do kalkulácie výpožičky nepočíta. */
  rentalPrice: number | null
  manufacturer: string
  model: string
  serialNumber: string
  inventoryNumber: string
  macAddress: string
  ipAddress: string
  serviceIntervalMonths: number | null
  lastServiceOn: string | null
  /** Ako často treba odčítať počítadlo prevádzkových hodín zariadenia. */
  hoursIntervalMonths: number | null
  /** Posledný odčítaný stav počítadla a kedy sa odčítal. */
  operatingHours: number | null
  hoursReadOn: string | null
  /** Cesta fotky v Storage; prázdna = bez fotky. */
  photoPath: string
  status: EquipmentStatus
  note: string
  updatedAt: string
  /** Karta zamestnanca, ktorému technika patrí (jeho vlastná); prázdne = firma. */
  ownerStaffId?: string | null
  /** Dátum nákupu celej položky a po kusoch (číslo kusu → dátum); 0060. */
  purchasedOn?: string | null
  unitPurchases?: Record<string, string>
  /** Údaje po kusoch: číslo kusu → sériové a inventárne číslo (0078). */
  unitInfo?: Record<string, UnitInfo>
  links?: EquipmentLink[]
  /** Pri svetle: kópia čoho je (napr. Robe Spiider) a či sedí s fixtúrou v Capture. */
  cloneOf?: string
  captureMatch?: CaptureMatch | ''
  captureNote?: string
}

const text = (max: number) => z.string().trim().max(max, { error: () => tf('Najviac {0} znakov', max) })
const optionalNumber = (max: number) => z.number('Zadajte číslo').positive('Musí byť viac ako 0').max(max).optional()

/** Pre register(): prázdne pole = nevyplnené, inak číslo. */
export const asOptionalNumber = {
  setValueAs: (value: unknown) => (value === '' || value == null ? undefined : Number(value)),
}

const MAC = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/

/** „00-1a-2b-3c-4d-5e“ aj „001a2b3c4d5e“ → „00:1A:2B:3C:4D:5E“. Iný vstup vráti len orezaný a veľkými písmenami. */
export function normalizeMac(value: string) {
  const hex = value.trim().toUpperCase().replace(/[-:.\s]/g, '')
  if (!/^[0-9A-F]{12}$/.test(hex)) return value.trim().toUpperCase()
  return hex.match(/.{2}/g)!.join(':')
}

export function isValidIp(value: string) {
  const parts = value.split('.')
  return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
}

// Limity zodpovedajú check constraints v migráciách 0002 a 0007.
export const equipmentSchema = z.object({
  name: text(120).min(1, 'Zadajte názov'),
  kind: z.enum(EQUIPMENT_KINDS),
  category: text(80),
  location: text(80),
  caseId: z.string(),
  manufacturer: text(80),
  model: text(80),
  serialNumber: text(80),
  inventoryNumber: text(40),
  quantity: z.number('Zadajte počet kusov').int('Zadajte celé číslo').min(0, 'Počet nemôže byť záporný').max(100000),
  minQuantity: z.number('Zadajte číslo').int('Zadajte celé číslo').min(0, 'Nemôže byť záporné').max(100000).optional(),
  trackUnits: z.boolean(),
  /** Čísla kusov oddelené čiarkou alebo medzerou; prázdne = 1..počet. */
  unitIds: z
    .string()
    .trim()
    .max(2000, 'Príliš veľa čísel')
    .regex(/^[\d\s,;]*$/, 'Len čísla oddelené čiarkou')
    .refine((text) => parseUnitIds(text).every((id) => id >= 1 && id <= 100000), 'Čísla od 1 do 100000'),
  rentalPrice: z.number('Zadajte číslo').min(0, 'Nemôže byť záporné').max(1_000_000).optional(),
  status: z.enum(EQUIPMENT_STATUSES),
  connector: text(60),
  lengthM: optionalNumber(1000),
  powerW: optionalNumber(100000),
  lightSource: z.enum([...LIGHT_SOURCES, '']),
  lightType: z.enum([...(LIGHT_TYPES as LightType[]), '']).optional(),
  trackHours: z.boolean().optional(),
  externalDimmer: z.boolean().optional(),
  noCase: z.boolean().optional(),
  sheetAccessory: z.boolean().optional(),
  cableVariant: text(40).optional(),
  dipSwitches: z.number().int().min(4).max(16).optional(),
  dipNote: z.string().trim().max(80, 'Najviac 80 znakov').optional(),
  softwareVersion: z.string().trim().max(60, 'Najviac 60 znakov').optional(),
  nodeProtocols: z.array(z.enum(['artnet', 'sacn'])).optional(),
  nodePorts: z
    .array(
      z.object({
        port: z.number().int(),
        artnet: z.number().int().min(0).max(63999).nullable().optional(),
        sacn: z.number().int().min(0).max(63999).nullable().optional(),
        universe: z.number().int().min(0).max(63999).nullable().optional(),
        protocol: z.enum(['artnet', 'sacn']).optional(),
        note: z.string().optional(),
      }),
    )
    .max(64)
    .optional(),
  inCover: z.boolean().optional(),
  coverNote: z.string().trim().max(80, 'Najviac 80 znakov').optional(),
  hoursPriority: z.enum(['none', 'low', 'normal', 'high', '']).optional(),
  hoursLabel: z.string().trim().max(40, 'Najviac 40 znakov').optional(),
  hourCounters: z.array(z.string().trim().max(40, 'Najviac 40 znakov')).max(MAX_COUNTERS).optional(),
  lampChangedOn: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Zadajte dátum').optional(),
  lampChangedHours: z.number('Zadajte číslo').min(0).max(1_000_000).optional(),
  trussType: z.enum([...TRUSS_TYPES, '']).optional(),
  trussShape: z.enum([...TRUSS_SHAPES, '']).optional(),
  stageType: z.enum([...STAGE_TYPES, '']).optional(),
  stageBrand: text(60).optional(),
  stageSize: text(40).optional(),
  audioType: z.enum([...AUDIO_TYPES, '']),
  djType: z.enum([...DJ_TYPES, '']).optional(),
  videoType: z.enum([...VIDEO_TYPES, '']).optional(),
  cameraSensor: z.enum([...CAMERA_SENSORS, '']).optional(),
  hdmiOut: z.boolean().optional(),
  itType: z.enum([...IT_TYPES, '']).optional(),
  applianceType: z.enum([...APPLIANCE_TYPES, '']).optional(),
  madeYear: z.number('Zadajte rok').int('Celý rok').min(1950, 'Od 1950').max(2100).optional(),
  madeIn: text(60).optional(),
  ampW2: optionalNumber(100000),
  ampW4: optionalNumber(100000),
  ampW8: optionalNumber(100000),
  ampBridge4: optionalNumber(100000),
  ampBridge8: optionalNumber(100000),
  ampKind: z.enum(['analog', 'digital', '']).optional(),
  ampPresetSlots: z.number('Zadajte počet').int('Celé číslo').min(1).max(999).optional(),
  ampDeviceId: z.string().trim().max(200, 'Najviac 200 znakov').optional(),
  ampPresets: z
    .array(z.object({ slot: z.number().int().min(1).max(999).catch(1), name: z.string().trim().max(80).catch(''), speakerId: z.string().catch(''), note: z.string().trim().max(200).catch(''), locked: z.boolean().catch(false) }))
    .max(999)
    .optional(),
  unitInfo: z
    .array(
      z.object({
        unit: z.number(),
        serial: text(80),
        inv: text(40),
        from: text(120).optional(),
        dmxLine: text(20).optional(),
        dmxAddress: z.string().regex(/^(\d{1,3})?$/, 'Adresa 1–512').refine((value) => value === '' || (Number(value) >= 1 && Number(value) <= 512), 'Adresa 1–512').optional(),
        dmxMode: text(40).optional(),
      }),
    )
    .optional(),
  color: text(40).optional(),
  condition: z.enum(['new', 'excellent', 'good', 'worn', 'damaged', '']).optional(),
  mixerKind: z.enum(['analog', 'digital', '']).optional(),
  mixerChannels: optionalNumber(512),
  mixerCard: text(80).optional(),
  micKind: z.enum(['wired', 'wireless', '']).optional(),
  cableType: z.enum(['cable', 'adapter', 'di', '']).optional(),
  rfRange: text(60).optional(),
  micType: z.enum(['dynamic', 'condenser', '']).optional(),
  standSize: z.enum(['tall', 'short', 'clamp', '']).optional(),
  capsuleIds: z.array(z.string()).max(30).optional(),
  wirelessRx: text(60).optional(),
  wirelessTxs: z
    .array(z.object({ kind: z.enum(TRANSMITTER_KINDS), model: text(60), count: z.number('Zadajte počet').int().min(1, 'Aspoň 1').max(100) }))
    .max(20)
    .optional(),
  powered: z.enum(['active', 'passive', '']).optional(),
  rmsW: optionalNumber(100000),
  peakW: optionalNumber(200000),
  woofer: text(40).optional(),
  maxSplDb: optionalNumber(200),
  connectors: text(80).optional(),
  poleMount: z.boolean().optional(),
  subDesign: z.enum(['direct', 'horn', 'snail', '']).optional(),
  programW: optionalNumber(200000),
  maxSplPeakDb: optionalNumber(200),
  sensitivityDb: optionalNumber(200),
  impedanceOhm: optionalNumber(1000),
  freqRange: text(40).optional(),
  freqResponse: text(40).optional(),
  coverage: text(40).optional(),
  crossover: text(40).optional(),
  biamp: z.boolean().optional(),
  hfDriver: text(80).optional(),
  weightKg: optionalNumber(10000),
  rackU: z.number('Zadajte číslo').int('Celé číslo').min(1, 'Aspoň 1 U').max(48, 'Najviac 48 U').optional(),
  rackWidth: z.enum(['full', 'half', 'third', '']).optional(),
  depthMm: z.number('Zadajte číslo').int('Celé číslo').min(1).max(2000, 'Najviac 2000 mm').optional(),
  rearSupport: z.boolean().optional(),
  // Číslo artiklu v Thomanne (aj keď sa nekupovalo tam) – odkaz na produkt pri technike.
  thomannCode: text(40).optional(),
  purchasePrice: z.number('Zadajte číslo').min(0, 'Nemôže byť záporné').max(10_000_000).optional(),
  depreciationYears: z.number('Zadajte číslo').int('Celé číslo').min(1, 'Aspoň 1 rok').max(50, 'Najviac 50 rokov').optional(),
  soldOn: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Zadajte dátum').optional(),
  soldTo: text(160).optional(),
  soldPrice: z.number('Zadajte číslo').min(0, 'Nemôže byť záporné').max(10_000_000).optional(),
  ipPrefix: z.number('Zadajte číslo').int('Celé číslo').min(1, 'Od 1').max(32, 'Najviac 32').optional(),
  ipDhcp: z.boolean().optional(),
  boxWidthCm: optionalNumber(1000),
  boxDepthCm: optionalNumber(1000),
  boxHeightCm: optionalNumber(1000),
  boxWithCorners: z.enum(['yes', 'no', '']).optional(),
  boxWheels: z.enum(WHEEL_PLACES).optional(),
  boxFloorGapCm: optionalNumber(100),
  subDelayMs: z.number('Zadajte číslo').min(0, 'Nemôže byť záporné').max(200, 'Najviac 200 ms').optional(),
  makers: z.array(z.object({ name: z.string().trim().max(80).catch(''), count: z.number().int().min(0).max(100000).catch(0) })).max(10).optional(),
  boughtReady: z.boolean().optional(),
  dmxModes: z
    .array(
      z.object({
        name: text(40).min(1, 'Zadajte názov módu'),
        channels: z.number('Zadajte počet kanálov').int('Celé číslo').min(1, 'Aspoň 1 kanál').max(512, 'Najviac 512 kanálov'),
        map: z.string().max(6000, 'Rozpis je príliš dlhý').optional(),
      }),
    )
    .max(20, 'Najviac 20 módov'),
  colorParts: z.array(z.enum(COLOR_PARTS)).max(COLOR_PARTS.length).optional(),
  colorWheel: z.boolean().optional(),
  wheelSlots: z.number('Zadajte číslo').int('Celé číslo').min(1, 'Aspoň 1 farba').max(60, 'Najviac 60 farieb').optional(),
  wheelColors: z
    .array(
      z.object({
        name: text(40).min(1, 'Zadajte názov farby'),
        hex: z.string().regex(/^#[0-9a-f]{6}$/i, 'Farba má tvar #RRGGBB'),
        dmx: text(20).optional(),
        image: z.string().max(300).optional(),
      }),
    )
    .max(60, 'Najviac 60 farieb')
    .optional(),
  gobos: z
    .array(z.object({ name: text(40).min(1, 'Zadajte názov gobo'), dmx: text(20).optional(), image: z.string().max(300).optional(), wheel: text(60).optional() }))
    .max(60, 'Najviac 60 gobo')
    .optional(),
  macAddress: z
    .string()
    .trim()
    .refine((value) => value === '' || MAC.test(normalizeMac(value)), 'MAC adresa má tvar 00:1A:2B:3C:4D:5E'),
  ipAddress: z
    .string()
    .trim()
    .refine((value) => value === '' || isValidIp(value), 'IP adresa má tvar 192.168.1.10'),
  serviceIntervalMonths: z.number('Zadajte číslo').int('Celé mesiace').min(1, 'Aspoň 1 mesiac').max(120).optional(),
  lastServiceOn: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Zadajte dátum'),
  hoursIntervalMonths: z.number('Zadajte číslo').int('Celé mesiace').min(1, 'Aspoň 1 mesiac').max(120).optional(),
  note: text(2000),
  /** Vlastník: prázdne = firma, id karty zamestnanca, alebo „m-<id člena>“ pre člena bez karty. */
  owner: z.string().optional(),
  purchasedOn: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Zadajte dátum').optional(),
  /** Dátum nákupu po kusoch; prázdny dátum = ako celá položka. */
  unitPurchases: z.array(z.object({ unit: z.number(), date: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Zadajte dátum') })).optional(),
  links: z
    .array(
      z.object({
        title: text(120),
        url: z.string().trim().max(1000, 'Príliš dlhý odkaz').regex(/^https?:\/\/\S+$/i, 'Odkaz začína https://'),
        tag: z.enum(LINK_TAGS),
      }),
    )
    .max(30, 'Najviac 30 odkazov')
    .optional(),
  cloneOf: text(120).optional(),
  captureMatch: z.enum([...CAPTURE_MATCHES, '']).optional(),
  captureNote: text(500).optional(),
  isLedPanel: z.boolean().optional(),
  ledPitchMm: optionalNumber(100),
  ledWidthMm: optionalNumber(5000),
  ledHeightMm: optionalNumber(5000),
  ledPxW: optionalNumber(10000),
  ledPxH: optionalNumber(10000),
  ledWeightKg: optionalNumber(1000),
  ledMaxW: optionalNumber(10000),
  ledAvgW: optionalNumber(10000),
  isDisplay: z.boolean().optional(),
  displayType: z.enum(['tv', 'monitor', 'projector']).optional(),
  displayResW: optionalNumber(20000),
  displayResH: optionalNumber(20000),
  displayDiagonalIn: optionalNumber(1000),
  displayLumens: optionalNumber(100000),
  isLedProcessor: z.boolean().optional(),
  procOutputs: optionalNumber(64),
  procPixels: optionalNumber(10_000_000),
  procInputs: optionalNumber(32),
  procChip: text(60).optional(),
  procControl: z.enum(['usb_ethernet', 'usb', 'ethernet', '']).optional(),
  procHdmi: z.number().int().min(0).max(32).optional(),
  procDvi: z.number().int().min(0).max(32).optional(),
  procSdi: z.number().int().min(0).max(32).optional(),
  procDp: z.number().int().min(0).max(32).optional(),
  procVga: z.number().int().min(0).max(32).optional(),
  procInputW: optionalNumber(16000),
  procInputH: optionalNumber(16000),
})

export type EquipmentFormValues = z.infer<typeof equipmentSchema>

/** Káble a spotrebný materiál nemajú sériové číslo, sieť ani servis — formulár sa na to nepýta. */
export function isSimpleKind(kind: EquipmentKind, category = '') {
  if (kind === 'cable' || kind === 'consumable') return true
  // Pri „Ostatné“ rozhodne kategória (napr. „Káble“, „Spotrebný materiál“).
  return kind === 'general' && /k[aá]bel|k[aá]bl|cable|spotreb|consum/.test(plainText(category))
}

export const plainText = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Zásoba klesla na nastavenú hranicu: treba dokúpiť. */
export function needsRestock(item: Pick<Equipment, 'quantity' | 'minQuantity'>) {
  return item.minQuantity !== null && item.quantity <= item.minQuantity
}

/**
 * Je to svetlo? Podľa druhu, alebo podľa kategórie, ktorej názov hovorí o svetlách
 * („Svetlá“, „Svetlo – hlavy“, „Light“). Vtedy sa formulár pýta aj na zdroj a DMX módy.
 */
export function isLighting(kind: EquipmentKind, category: string) {
  // Druh rozhoduje vždy; kategória len pri „Ostatné“, aby sa napr. repro v kategórii „Svetlá a zvuk“ nepýtalo na DMX.
  return kind === 'light' || (kind === 'general' && /svetl|light/.test(plainText(category)))
}

/** Je to zvuk? Podľa druhu, alebo podľa kategórie („Zvuk“, „Audio“, „Sound“). */
export function isAudio(kind: EquipmentKind, category: string) {
  return kind === 'audio' || (kind === 'general' && /zvuk|audio|sound/.test(plainText(category)))
}

/** Reprobox, sub a odposluch majú rozmery boxu. */
export function hasBox(audioType: AudioType | '' | undefined) {
  return audioType === 'line_array' || audioType === 'speaker' || audioType === 'subwoofer' || audioType === 'monitor'
}

/** Z formulára vyberie iba údaje, ktoré k zvolenému druhu patria. */
export function attributesFor(
  values: Pick<EquipmentFormValues, 'kind' | 'connector' | 'lengthM' | 'powerW' | 'lightSource'> &
    Partial<
      Pick<
        EquipmentFormValues,
        | 'category'
        | 'lightType'
        | 'trackHours'
        | 'externalDimmer'
        | 'noCase'
        | 'sheetAccessory'
        | 'cableVariant'
        | 'dipSwitches'
        | 'dipNote'
        | 'softwareVersion'
        | 'nodeProtocols'
        | 'nodePorts'
        | 'inCover'
        | 'coverNote'
        | 'caseId'
        | 'hoursPriority'
        | 'hoursLabel'
        | 'hourCounters'
        | 'lampChangedOn'
        | 'lampChangedHours'
        | 'trussType'
        | 'trussShape'
        | 'stageType'
        | 'stageBrand'
        | 'stageSize'
        | 'dmxModes'
        | 'colorParts'
        | 'colorWheel'
        | 'wheelSlots'
        | 'wheelColors'
        | 'gobos'
        | 'makers'
        | 'boughtReady'
        | 'audioType'
        | 'djType'
        | 'videoType'
        | 'cameraSensor'
        | 'hdmiOut'
        | 'itType'
        | 'applianceType'
        | 'madeYear'
        | 'madeIn'
        | 'ampW2'
        | 'ampW4'
        | 'ampW8'
        | 'ampBridge4'
        | 'ampBridge8'
        | 'ampKind'
        | 'ampPresetSlots'
        | 'ampDeviceId'
        | 'ampPresets'
        | 'color'
        | 'condition'
        | 'mixerKind'
        | 'mixerChannels'
        | 'mixerCard'
        | 'micKind'
        | 'cableType'
        | 'rfRange'
        | 'micType'
        | 'standSize'
        | 'capsuleIds'
        | 'wirelessRx'
        | 'wirelessTxs'
        | 'powered'
        | 'rmsW'
        | 'peakW'
        | 'woofer'
        | 'maxSplDb'
        | 'connectors'
        | 'poleMount'
        | 'subDesign'
        | 'programW'
        | 'maxSplPeakDb'
        | 'sensitivityDb'
        | 'impedanceOhm'
        | 'freqRange'
        | 'freqResponse'
        | 'coverage'
        | 'crossover'
        | 'biamp'
        | 'hfDriver'
        | 'weightKg'
        | 'rackU'
        | 'rackWidth'
        | 'depthMm'
        | 'rearSupport'
        | 'thomannCode'
        | 'purchasePrice'
        | 'depreciationYears'
        | 'status'
        | 'soldOn'
        | 'soldTo'
        | 'soldPrice'
        | 'boxWidthCm'
        | 'boxDepthCm'
        | 'boxHeightCm'
        | 'boxWithCorners'
        | 'boxWheels'
        | 'boxFloorGapCm'
        | 'subDelayMs'
        | 'ipPrefix'
        | 'ipAddress'
        | 'ipDhcp'
        | 'isLedPanel'
        | 'ledPitchMm'
        | 'ledWidthMm'
        | 'ledHeightMm'
        | 'ledPxW'
        | 'ledPxH'
        | 'ledWeightKg'
        | 'ledMaxW'
        | 'ledAvgW'
        | 'isLedProcessor'
        | 'isDisplay'
        | 'displayType'
        | 'displayResW'
        | 'displayResH'
        | 'displayDiagonalIn'
        | 'displayLumens'
        | 'procOutputs'
        | 'procPixels'
        | 'procInputs'
        | 'procChip'
        | 'procControl'
        | 'procHdmi'
        | 'procDvi'
        | 'procSdi'
        | 'procDp'
        | 'procVga'
        | 'procInputW'
        | 'procInputH'
      >
    >,
) {
  const attributes: EquipmentAttributes = {}
  if (values.noCase && !values.caseId) attributes.noCase = true
  // Na hárku s obsahom case ako príslušenstvo (akákoľvek technika, aj kábel).
  if (values.sheetAccessory) attributes.sheetAccessory = true
  if (values.inCover && !values.caseId) {
    attributes.inCover = true
    if (values.coverNote?.trim()) attributes.coverNote = values.coverNote.trim()
  }
  const lighting = isLighting(values.kind, values.category ?? '')
  const audio = isAudio(values.kind, values.category ?? '')
  if (values.kind === 'cable') {
    if (values.cableType === 'di' || values.cableType === 'adapter') attributes.cableType = values.cableType
    if (values.cableType === 'di' && values.powered) attributes.powered = values.powered
    if (values.connector) attributes.connector = values.connector
    if (values.lengthM !== undefined) attributes.lengthM = values.lengthM
    if (values.cableVariant?.trim()) attributes.cableVariant = values.cableVariant.trim()
  }
  // Truss sa delí podľa dĺžky dielu (0,5 / 1 / 2 / 3 m).
  if (values.kind === 'truss' && values.trussType) attributes.trussType = values.trussType
  if (values.kind === 'truss' && values.trussType?.startsWith('point') && values.trussShape) attributes.trussShape = values.trussShape
  if (values.kind === 'stage' && values.stageType) attributes.stageType = values.stageType
  if (values.kind === 'stage' && values.stageType === 'deck') {
    if (values.stageBrand?.trim()) attributes.stageBrand = values.stageBrand.trim()
    if (values.stageSize?.trim()) attributes.stageSize = values.stageSize.trim()
  }
  if (values.kind === 'truss' && isTrussSection(values.trussType) && values.lengthM !== undefined) attributes.lengthM = values.lengthM
  if (lighting || audio) {
    if (values.powerW !== undefined) attributes.powerW = values.powerW
  }
  const accessory = Boolean(values.lightType?.startsWith('acc_'))
  if (lighting && values.lightType) attributes.lightType = values.lightType
  // Mixpult a prevodník: verzia softvéru / firmvéru.
  if (lighting && (values.lightType === 'acc_console' || values.lightType === 'acc_converter') && values.softwareVersion?.trim()) attributes.softwareVersion = values.softwareVersion.trim()
  if (lighting && values.lightSource && !accessory) attributes.lightSource = values.lightSource
  if (lighting && values.externalDimmer && !accessory) attributes.externalDimmer = true
  if (lighting && (values.lightSource === 'discharge' || values.lightSource === 'halogen') && !accessory) {
    if (values.lampChangedOn) attributes.lampChangedOn = values.lampChangedOn
    if (values.lampChangedHours !== undefined) attributes.lampChangedHours = values.lampChangedHours
  }
  if (values.trackHours && !isSimpleKind(values.kind, values.category ?? '')) {
    attributes.trackHours = true
    if (values.hoursPriority) attributes.hoursPriority = values.hoursPriority
    if (values.hoursLabel?.trim()) attributes.hoursLabel = values.hoursLabel.trim()
    const counters = cleanCounters(values.hourCounters ?? [], values.hoursLabel ?? '')
    if (counters.length > 0) attributes.hourCounters = counters
  }
  if (audio && values.audioType) attributes.audioType = values.audioType
  if (audio && (values.audioType === 'wireless' || values.audioType === 'iem') && values.rfRange?.trim()) attributes.rfRange = values.rfRange.trim()
  if (audio && values.audioType === 'stagebox' && values.mixerCard?.trim()) attributes.mixerCard = values.mixerCard.trim()
  if (audio && values.audioType === 'mixer') {
    if (values.mixerKind) attributes.mixerKind = values.mixerKind
    if (values.mixerChannels !== undefined) attributes.mixerChannels = values.mixerChannels
    if (values.mixerKind === 'digital' && values.mixerCard?.trim()) attributes.mixerCard = values.mixerCard.trim()
  }
  if (audio && values.audioType === 'microphone') {
    if (values.micKind) attributes.micKind = values.micKind
    if (values.micType) attributes.micType = values.micType
  }
  if (audio && values.audioType === 'mic_stand' && values.standSize) attributes.standSize = values.standSize
  const wireless = audio && (values.audioType === 'wireless' || (values.audioType === 'microphone' && values.micKind === 'wireless'))
  if (wireless && values.capsuleIds?.length) attributes.capsuleIds = values.capsuleIds
  if (audio && values.audioType === 'wireless') {
    if (values.wirelessRx?.trim()) attributes.wirelessRx = values.wirelessRx.trim()
    const transmitters = (values.wirelessTxs ?? []).map((item) => ({ kind: item.kind, model: item.model.trim(), count: item.count }))
    if (transmitters.length > 0) attributes.wirelessTxs = transmitters
  }
  if (values.kind === 'dj' && values.djType) attributes.djType = values.djType
  if (values.kind === 'video' && values.videoType && !values.isLedPanel && !values.isLedProcessor && !values.isDisplay) attributes.videoType = values.videoType
  if (attributes.videoType === 'camera') {
    if (values.cameraSensor) attributes.cameraSensor = values.cameraSensor
    if (values.hdmiOut) attributes.hdmiOut = true
  }
  if (values.kind === 'it' && values.itType) attributes.itType = values.itType
  if (values.kind === 'appliance' && values.applianceType) attributes.applianceType = values.applianceType
  if (values.kind === 'appliance' && values.powerW !== undefined) attributes.powerW = values.powerW
  if (values.kind === 'dj') {
    if (values.madeYear !== undefined) attributes.madeYear = values.madeYear
    if (values.madeIn?.trim()) attributes.madeIn = values.madeIn.trim()
    if (values.color?.trim()) attributes.color = values.color.trim()
    if (values.condition) attributes.condition = values.condition
  }
  if (values.kind === 'dj' && values.powerW !== undefined) attributes.powerW = values.powerW
  if (audio && values.audioType === 'amplifier') {
    for (const key of ['ampW2', 'ampW4', 'ampW8', 'ampBridge4', 'ampBridge8'] as const) if (values[key] !== undefined) attributes[key] = values[key]
    if (values.madeIn?.trim()) attributes.madeIn = values.madeIn.trim()
    if (values.ampKind) attributes.ampKind = values.ampKind
    if (values.ampKind === 'digital') {
      if (values.ampPresetSlots !== undefined) attributes.ampPresetSlots = values.ampPresetSlots
      if (values.ampDeviceId?.trim()) attributes.ampDeviceId = values.ampDeviceId.trim()
      const presets = (values.ampPresets ?? [])
        .filter((preset) => preset.name.trim() || preset.speakerId || preset.locked)
        .map((preset) => ({ slot: preset.slot, name: preset.name.trim(), ...(preset.speakerId && { speakerId: preset.speakerId }), ...(preset.note.trim() && { note: preset.note.trim() }), ...(preset.locked && { locked: true }) }))
        .sort((a, b) => a.slot - b.slot)
      if (presets.length > 0) attributes.ampPresets = presets
    }
  }
  if (!isSimpleKind(values.kind, values.category ?? '') && values.ipAddress && values.ipPrefix !== undefined) attributes.ipPrefix = values.ipPrefix
  if (!isSimpleKind(values.kind, values.category ?? '') && values.ipDhcp && !values.ipAddress) attributes.ipDhcp = true
  if (values.weightKg !== undefined) attributes.weightKg = values.weightKg
  if (values.rackU !== undefined) attributes.rackU = values.rackU
  if (values.rackU !== undefined && values.rackWidth && values.rackWidth !== 'full') attributes.rackWidth = values.rackWidth
  if (values.depthMm !== undefined) attributes.depthMm = values.depthMm
  if (values.rackU !== undefined && values.rearSupport) attributes.rearSupport = true
  if (values.thomannCode?.trim()) attributes.thomannCode = values.thomannCode.trim()
  if (values.purchasePrice !== undefined) attributes.purchasePrice = values.purchasePrice
  if (values.status === 'sold') {
    if (values.soldOn) attributes.soldOn = values.soldOn
    if (values.soldTo?.trim()) attributes.soldTo = values.soldTo.trim()
    if (values.soldPrice !== undefined) attributes.soldPrice = values.soldPrice
  }
  if (values.purchasePrice !== undefined && values.depreciationYears !== undefined) attributes.depreciationYears = values.depreciationYears
  if (audio && hasBox(values.audioType)) {
    if (values.powered) attributes.powered = values.powered
    if (values.rmsW !== undefined) attributes.rmsW = values.rmsW
    if (values.peakW !== undefined) attributes.peakW = values.peakW
    if (values.woofer?.trim()) attributes.woofer = values.woofer.trim()
    if (values.maxSplDb !== undefined) attributes.maxSplDb = values.maxSplDb
    if (values.connectors?.trim()) attributes.connectors = values.connectors.trim()
    if (values.poleMount) attributes.poleMount = true
    const numbers = ['programW', 'maxSplPeakDb', 'sensitivityDb', 'impedanceOhm'] as const
    for (const key of numbers) if (values[key] !== undefined) attributes[key] = values[key]
    const texts = ['freqRange', 'freqResponse', 'coverage', 'crossover', 'hfDriver'] as const
    for (const key of texts) if (values[key]?.trim()) attributes[key] = values[key]!.trim()
    if (values.biamp) attributes.biamp = true
    if (values.audioType === 'subwoofer' && values.subDesign) attributes.subDesign = values.subDesign === 'snail' ? 'horn' : values.subDesign
    if (values.boxWidthCm !== undefined) attributes.boxWidthCm = values.boxWidthCm
    if (values.boxDepthCm !== undefined) attributes.boxDepthCm = values.boxDepthCm
    if (values.boxHeightCm !== undefined) attributes.boxHeightCm = values.boxHeightCm
    if (values.boxWithCorners === 'yes' || values.boxWithCorners === 'no') attributes.boxWithCorners = values.boxWithCorners === 'yes'
    if (values.boxWheels && values.boxWheels !== 'none') attributes.boxWheels = values.boxWheels
    if (values.boxWheels && values.boxWheels !== 'none' && values.boxFloorGapCm !== undefined) attributes.boxFloorGapCm = values.boxFloorGapCm
    if (values.audioType === 'subwoofer' && values.subDelayMs !== undefined) attributes.subDelayMs = values.subDelayMs
  }
  // Prevodník (Art-Net / sACN node) – aj keď je to príslušenstvo.
  if (values.lightType === 'acc_converter') {
    if (values.nodeProtocols?.length) attributes.nodeProtocols = values.nodeProtocols
    if (values.nodePorts?.length) {
      attributes.nodePorts = values.nodePorts.map((item) => {
        const port = normalizePort(item)
        return { port: port.port, artnet: port.artnet ?? null, sacn: port.sacn ?? null }
      })
    }
  }
  if (lighting && values.dipSwitches) {
    attributes.dipSwitches = values.dipSwitches
    if (values.dipNote?.trim()) attributes.dipNote = values.dipNote.trim()
  }
  // Miešanie farieb sa berie z kanálov (Red, Green…), ak ho nikto nezadal; koliesko, keď má svetlo kanál Color Wheel alebo farby.
  const fromChannels = lighting ? colorsFromChannels(values.dmxModes ?? []) : { parts: [], wheel: false }
  const parts = values.colorParts?.length ? values.colorParts : fromChannels.parts
  if (lighting && parts.length) attributes.colorParts = COLOR_PARTS.filter((part) => parts.includes(part))
  const colors = (values.wheelColors ?? [])
    .filter((color) => color.name.trim())
    .map((color) => ({ name: color.name.trim(), hex: color.hex.toLowerCase(), ...(color.dmx?.trim() ? { dmx: color.dmx.trim() } : {}), ...(color.image ? { image: color.image } : {}) }))
  if (lighting && (values.colorWheel || fromChannels.wheel || colors.length > 0)) {
    attributes.colorWheel = { ...(values.wheelSlots ? { slots: values.wheelSlots } : {}), colors }
  }
  const gobos = (values.gobos ?? [])
    .filter((gobo) => gobo.name.trim())
    .map((gobo) => ({ name: gobo.name.trim(), ...(gobo.dmx?.trim() ? { dmx: gobo.dmx.trim() } : {}), ...(gobo.image ? { image: gobo.image } : {}), ...(gobo.wheel?.trim() ? { wheel: gobo.wheel.trim() } : {}) }))
  if (lighting && gobos.length > 0) attributes.gobos = gobos
  if (lighting && values.dmxModes?.length) attributes.dmxModes = values.dmxModes.map((mode) => ({ name: mode.name.trim(), channels: mode.channels, ...(mode.map?.trim() ? { map: mode.map.replace(/\s+$/, '') } : {}) }))
  if (values.kind === 'cable') {
    const makers = (values.makers ?? []).filter((maker) => maker.name.trim() && maker.count > 0).map((maker) => ({ name: maker.name.trim(), count: maker.count }))
    if (values.boughtReady) attributes.boughtReady = true
    else if (makers.length > 0) attributes.makers = makers
  }
  // Pixely sa dajú zadať priamo, alebo sa dopočítajú z rozmeru a pixel pitchu (500 mm / P3.9 = 128 px).
  const pitch = values.ledPitchMm
  const pxW = values.ledPxW ?? (pitch && values.ledWidthMm ? Math.round(values.ledWidthMm / pitch) : undefined)
  const pxH = values.ledPxH ?? (pitch && values.ledHeightMm ? Math.round(values.ledHeightMm / pitch) : undefined)
  if (values.isLedPanel && values.ledWidthMm && values.ledHeightMm && pxW && pxH) {
    attributes.ledPanel = {
      widthMm: values.ledWidthMm,
      heightMm: values.ledHeightMm,
      pxW,
      pxH,
      ...(pitch ? { pitchMm: pitch } : {}),
      weightKg: values.ledWeightKg ?? 0,
      maxW: values.ledMaxW ?? 0,
      avgW: values.ledAvgW ?? 0,
    }
  }
  if (values.isDisplay) {
    const type = values.displayType ?? 'tv'
    attributes.display = {
      type,
      ...(values.displayResW && values.displayResH ? { resW: values.displayResW, resH: values.displayResH } : {}),
      ...(values.displayDiagonalIn ? { diagonalIn: values.displayDiagonalIn } : {}),
      ...(type === 'projector' && values.displayLumens ? { lumens: values.displayLumens } : {}),
    }
  }
  if (values.isLedProcessor && values.procOutputs) {
    const counts: [ProcessorInput, number | undefined][] = [
      ['hdmi', values.procHdmi],
      ['dvi', values.procDvi],
      ['sdi', values.procSdi],
      ['dp', values.procDp],
      ['vga', values.procVga],
    ]
    const inputTypes = Object.fromEntries(counts.filter(([, count]) => count)) as Partial<Record<ProcessorInput, number>>
    const typed = Object.values(inputTypes).reduce((sum, count) => sum + (count ?? 0), 0)
    attributes.ledProcessor = {
      outputs: values.procOutputs,
      pixelsPerOutput: values.procPixels ?? 650_000,
      inputs: typed || (values.procInputs ?? 1),
      inputW: values.procInputW ?? 1920,
      inputH: values.procInputH ?? 1080,
      ...(values.procChip?.trim() ? { chip: values.procChip.trim() } : {}),
      ...(values.procControl ? { control: values.procControl } : {}),
      ...(typed ? { inputTypes } : {}),
    }
  }
  return attributes
}

/** 1.5 → „1,5“ */
export function formatNumber(value: number) {
  return String(value).replace('.', ',')
}

/** „LED procesor 4-CH · Novastar · 2× HDMI, 1× DVI · 1920×1080 · len USB“ */
export function describeProcessor(spec: LedProcessorSpec) {
  const inputs = spec.inputTypes
    ? (Object.entries(spec.inputTypes) as [ProcessorInput, number][]).map(([type, count]) => `${count}× ${tx(PROCESSOR_INPUT_LABELS[type])}`).join(', ')
    : tf('{0}× vstup', spec.inputs)
  return [tf('LED procesor {0}-CH', spec.outputs), spec.chip, inputs, `${spec.inputW}×${spec.inputH}`, spec.control && tx(PROCESSOR_CONTROL_LABELS[spec.control])].filter(Boolean).join(' · ')
}

/** Krátky popis údajov druhu do zoznamu a detailu, napr. „XLR · 5 m“ alebo „200 W · LED“. */
/** `makers: false` – bez „vyrobil …“ (napr. v zozname techniky; vidno to v detaile a pri dĺžkach kábla). */
export const makersText = (a: EquipmentAttributes) => (a.boughtReady ? tx('kúpené hotové') : a.makers?.length ? tf('vyrobil {0}', a.makers.map((maker) => `${maker.name} ${maker.count}×`).join(', ')) : '')

export function describeAttributes(item: Pick<Equipment, 'attributes'>, options: { makers?: boolean } = {}) {
  const a = item.attributes
  return [
    a.audioType && tx(AUDIO_TYPE_LABELS[a.audioType]),
    a.lightType && tx(LIGHT_TYPE_LABELS[a.lightType]),
    a.softwareVersion && tf('verzia {0}', a.softwareVersion),
    a.trussType && tx(TRUSS_TYPE_LABELS[a.trussType]),
    a.trussShape && tx(TRUSS_SHAPE_LABELS[a.trussShape]),
    a.stageType && tx(STAGE_TYPE_LABELS[a.stageType]),
    a.stageBrand,
    a.stageSize,
    a.djType && tx(DJ_TYPE_LABELS[a.djType]),
    a.videoType && tx(VIDEO_TYPE_LABELS[a.videoType]),
    a.cameraSensor && tx(CAMERA_SENSOR_LABELS[a.cameraSensor]),
    a.hdmiOut && 'HDMI out',
    a.itType && tx(IT_TYPE_LABELS[a.itType]),
    a.applianceType && tx(APPLIANCE_TYPE_LABELS[a.applianceType]),
    a.color,
    a.madeYear !== undefined && `${a.madeYear}${a.madeIn ? ` · ${a.madeIn}` : ''}`,
    a.madeYear === undefined && a.madeIn && tf('vyrobené: {0}', a.madeIn),
    ampPower(a),
    a.ampKind && (a.ampKind === 'digital' ? tf('digitálny{0}', a.ampPresetSlots ? tf(' · presety {0}/{1}', (a.ampPresets ?? []).length, a.ampPresetSlots) : '') : tx('analógový')),
    a.ampKind === 'digital' && a.ampDeviceId && `ID ${a.ampDeviceId}`,
    options.makers !== false && makersText(a),
    a.condition && tx(CONDITION_LABELS[a.condition]).toLowerCase(),
    a.cableType === 'di' && 'DI box',
    a.cableType === 'adapter' && tx('Redukcia'),
    a.rfRange,
    a.wirelessRx && tf('prijímač {0}', a.wirelessRx),
    wirelessTransmitters(a).length > 0 && tf('vysielače {0}', wirelessTransmitters(a).map(transmitterLabel).join(', ')),
    a.mixerKind && (a.mixerKind === 'digital' ? tx('digitálny') : tx('analógový')),
    a.mixerChannels !== undefined && `${a.mixerChannels} ch`,
    a.mixerCard && tf('karta {0}', a.mixerCard),
    a.micKind && (a.micKind === 'wireless' ? tx('bezdrôtový') : tx('káblový')),
    a.micType && (a.micType === 'condenser' ? tx('kondenzátorový') : tx('dynamický')),
    a.standSize && tx(MIC_STAND_SIZE_LABELS[a.standSize]).toLowerCase(),
    a.powered && (a.powered === 'active' ? tx('aktívny') : tx('pasívny')),
    a.subDesign && tx(SUB_DESIGN_LABELS[a.subDesign === 'snail' ? 'horn' : a.subDesign]).toLowerCase(),
    a.woofer,
    a.rmsW !== undefined && `${formatNumber(a.rmsW)} W RMS`,
    a.maxSplDb !== undefined && `${formatNumber(a.maxSplDb)} dB SPL`,
    a.biamp && 'bi-amp',
    a.impedanceOhm !== undefined && `${formatNumber(a.impedanceOhm)} Ω`,
    a.weightKg !== undefined && `${formatNumber(a.weightKg)} kg`,
    a.connector,
    a.cableVariant,
    a.lengthM !== undefined && `${formatNumber(a.lengthM)} m`,
    a.lightSource && tx(LIGHT_SOURCE_LABELS[a.lightSource]),
    a.boxWidthCm !== undefined && a.boxDepthCm !== undefined && `${formatNumber(a.boxWidthCm)}×${formatNumber(a.boxDepthCm)}${a.boxHeightCm !== undefined ? `×${formatNumber(a.boxHeightCm)}` : ''} cm`,
    a.dmxModes?.length && `DMX ${a.dmxModes.map((mode) => mode.channels).join('/')} ch`,
    a.colorParts?.length && colorMixName(a.colorParts),
    a.colorWheel && tf('farebné koliesko{0}', (a.colorWheel.slots ?? a.colorWheel.colors.length) ? tf(' {0} farieb', a.colorWheel.slots ?? a.colorWheel.colors.length) : ''),
    a.externalDimmer && tx('externý dimmer (230 V)'),
    a.dipSwitches && `DIP ${a.dipSwitches}`,
    a.nodeProtocols?.length && a.nodeProtocols.map((value) => (value === 'artnet' ? 'Art-Net' : 'sACN')).join(' + '),
    a.nodePorts?.length && `${a.nodePorts.length} ${a.nodePorts.length === 1 ? 'port' : a.nodePorts.length < 5 ? 'porty' : 'portov'}`,
    a.ledPanel && `LED${a.ledPanel.pitchMm ? ` P${formatNumber(a.ledPanel.pitchMm)}` : ''} ${a.ledPanel.widthMm}×${a.ledPanel.heightMm} mm, ${a.ledPanel.pxW}×${a.ledPanel.pxH} px`,
    a.display &&
      [tx(DISPLAY_TYPE_LABELS[a.display.type]), a.display.diagonalIn && `${formatNumber(a.display.diagonalIn)}″`, a.display.resW && `${a.display.resW}×${a.display.resH}`, a.display.lumens && `${a.display.lumens} lm`]
        .filter(Boolean)
        .join(' '),
    a.ledProcessor && describeProcessor(a.ledProcessor),
  ].filter(Boolean) as string[]
}

// ---------------------------------------------------------------------------
// Servis
// ---------------------------------------------------------------------------

function addMonths(isoDate: string, months: number) {
  const [year, month, day] = isoDate.split('-').map(Number)
  const target = new Date(Date.UTC(year, month - 1 + months, 1))
  // 31. 1. + 1 mesiac = posledný deň februára, nie začiatok marca.
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(day, lastDay))
  return target.toISOString().slice(0, 10)
}

export type ServiceState = { state: 'none' } | { state: 'unknown' } | { state: 'ok' | 'soon' | 'overdue'; dueOn: string }

const SOON_DAYS = 30

/** Stav servisu k dnešnému dňu: po termíne, do 30 dní, v poriadku, alebo interval bez zapísaného servisu. */
export function serviceState(item: Pick<Equipment, 'serviceIntervalMonths' | 'lastServiceOn'>, today: string): ServiceState {
  return intervalState(item.serviceIntervalMonths, item.lastServiceOn, today)
}

/**
 * Stav odčítania prevádzkových hodín. S úrovňou kontroly (Nastavenia → Úrovne kontroly) sa ráta v dňoch podľa nej,
 * inak podľa staršieho intervalu v mesiacoch.
 */
export function hoursState(item: Pick<Equipment, 'hoursIntervalMonths' | 'hoursReadOn'> & { attributes?: EquipmentAttributes }, today: string, days: CheckLevelDays = DEFAULT_CHECK_DAYS): ServiceState {
  const level = item.attributes?.hoursPriority
  if (item.attributes?.trackHours && level) {
    const limit = levelDays(level, days)
    if (limit === null) return { state: 'none' }
    if (!item.hoursReadOn) return { state: 'unknown' }
    const dueOn = new Date(Date.parse(item.hoursReadOn) + limit * 86_400_000).toISOString().slice(0, 10)
    if (dueOn < today) return { state: 'overdue', dueOn }
    const daysLeft = (Date.parse(dueOn) - Date.parse(today)) / 86_400_000
    return { state: daysLeft <= Math.min(SOON_DAYS, Math.ceil(limit / 3)) ? 'soon' : 'ok', dueOn }
  }
  return intervalState(item.hoursIntervalMonths, item.hoursReadOn, today)
}

/** Hodiny od poslednej výmeny výbojky / žiarovky (ak je zapísaný stav počítadla pri výmene). */
export function hoursSinceLamp(item: Pick<Equipment, 'operatingHours'> & { attributes: EquipmentAttributes }) {
  const at = item.attributes.lampChangedHours
  if (at === undefined || item.operatingHours === null) return null
  return Math.max(0, Math.round((item.operatingHours - at) * 10) / 10)
}

function intervalState(intervalMonths: number | null, lastOn: string | null, today: string): ServiceState {
  if (!intervalMonths) return { state: 'none' }
  if (!lastOn) return { state: 'unknown' }
  const dueOn = addMonths(lastOn, intervalMonths)
  if (dueOn < today) return { state: 'overdue', dueOn }
  const daysLeft = (Date.parse(dueOn) - Date.parse(today)) / 86_400_000
  return { state: daysLeft <= SOON_DAYS ? 'soon' : 'ok', dueOn }
}

// ---------------------------------------------------------------------------
// Filter zoznamu
// ---------------------------------------------------------------------------

export type EquipmentFilter = {
  search: string
  status: EquipmentStatus | ''
  categoryId: string
  locationId: string
  /** Prázdne = všetko, NO_CASE = technika mimo cases, inak id konkrétneho case. */
  caseId: string
  /** NO_CABLES = technika bez káblov a spotrebného materiálu. */
  kind?: EquipmentKind | typeof NO_CABLES | ''
  /** Len káble s týmto konektorom; NO_CONNECTOR = káble bez zapísaného konektora. */
  connector?: string
  audioType?: AudioType | ''
  /** IT: typ (mobil, notebook…) alebo „licenses“ = podkategória Programy a licencie. */
  itType?: ItType | typeof LICENSES | ''
  /** Prázdne = všetci, COMPANY_OWNER = firemná, inak id karty zamestnanca. */
  owner?: string
  manufacturer?: string
  /** Na čo upozorniť: servis po termíne / do 30 dní, dokúpiť, odčítať hodiny. */
  attention?: '' | 'service' | 'restock' | 'hours'
  /** Svetlá: sedí s Capture (yes/partial/no), alebo „unset“ = nevyplnené. */
  capture?: '' | CaptureMatch | 'unset'
  /** Rok nákupu (celá položka alebo niektorý kus). */
  purchasedYear?: string
  withNetwork?: boolean
  withLinks?: boolean
  sort?: EquipmentSort
  /** Prepojené firmy: prázdne = len naša technika, „all“ = aj všetkých prepojených, inak id firmy (len jej). */
  company?: string
}

export const COMPANY_OWNER = 'company'
/** Podkategória IT „Programy a licencie“ (vo filtri aj vo formulári techniky). */
export const LICENSES = 'licenses'
export const NO_CABLES = 'no_cables'
export const NO_CONNECTOR = 'Bez konektora'
export const connectorOf = (item: Pick<Equipment, 'attributes'>) => item.attributes.connector?.trim() || NO_CONNECTOR

/** Sedí druh techniky a konektor kábla s filtrom (aj pre techniku prepojených firiem). */
export function matchesKind(item: Pick<Equipment, 'kind' | 'attributes'>, filter: Pick<EquipmentFilter, 'kind' | 'connector'>) {
  if (filter.connector && (item.kind !== 'cable' || connectorOf(item) !== filter.connector)) return false
  if (!filter.kind) return true
  return filter.kind === NO_CABLES ? item.kind !== 'cable' && item.kind !== 'consumable' : item.kind === filter.kind
}

export const NO_EQUIPMENT_FILTER: EquipmentFilter = { search: '', status: '', categoryId: '', locationId: '', caseId: '' }

/** Parametre adresy, ktorými sa dá otvoriť zoznam techniky s nastaveným filtrom. */
export const EQUIPMENT_LINK_KEYS = ['all', 'it', 'case', 'q', 'kind', 'status', 'category', 'connector'] as const

/** Filter z odkazu (prehľad, štatistiky, cases…); null = odkaz bez filtra, platí zapamätaný. */
export function equipmentFilterFromLink(params: URLSearchParams): EquipmentFilter | null {
  if (!EQUIPMENT_LINK_KEYS.some((key) => params.has(key))) return null
  const filter: EquipmentFilter = { ...NO_EQUIPMENT_FILTER, search: params.get('q') ?? '', categoryId: params.get('category') ?? '', caseId: params.get('case') ?? '' }
  const kind = ([...EQUIPMENT_KINDS, NO_CABLES] as const).find((value) => value === params.get('kind'))
  const status = EQUIPMENT_STATUSES.find((value) => value === params.get('status'))
  if (kind) filter.kind = kind
  if (status) filter.status = status
  if (params.get('connector')) filter.connector = params.get('connector')!
  if (params.get('it') === LICENSES) Object.assign(filter, { kind: 'it', itType: LICENSES })
  return filter
}

export const EQUIPMENT_SORTS = ['name', 'category', 'newest', 'oldest', 'purchased', 'quantity'] as const
export type EquipmentSort = (typeof EQUIPMENT_SORTS)[number]
export const SORT_LABELS: Record<EquipmentSort, string> = {
  name: 'Podľa názvu',
  category: 'Podľa kategórie / druhu',
  newest: 'Naposledy upravené',
  oldest: 'Najdlhšie neupravené',
  purchased: 'Podľa dátumu nákupu',
  quantity: 'Najviac kusov',
}

/** Počet zapnutých rozšírených filtrov (na odznak pri tlačidle). */
export function advancedFilterCount(filter: EquipmentFilter) {
  return [filter.company, filter.status, filter.categoryId, filter.locationId, filter.caseId, filter.kind, filter.connector, filter.audioType, filter.itType, filter.owner, filter.manufacturer, filter.attention, filter.capture, filter.purchasedYear, filter.withNetwork, filter.withLinks].filter(Boolean).length
}

/** Všetky dátumy nákupu techniky (celá položka aj kusy). */
export type UnitInfo = {
  serial?: string
  inv?: string
  /** Odkiaľ je kus kúpený (obchod, od koho). */
  from?: string
  /** Svetlá: predvolená DMX linka (universe), adresa a mód kusu – nepovinné. */
  dmxLine?: string
  dmxAddress?: number
  dmxMode?: string
}

/** „L1 · adr. 001 · 16ch“ – predvolené DMX zapojenie kusu do jedného riadku. */
export function describeUnitDmx(info: UnitInfo | undefined) {
  if (!info) return ''
  return [info.dmxLine && tf('linka {0}', info.dmxLine), info.dmxAddress && `adr. ${String(info.dmxAddress).padStart(3, '0')}`, info.dmxMode && tf('mód {0}', info.dmxMode)].filter(Boolean).join(' · ')
}

/** Výkon zosilňovača do jedného riadku: „2 Ω 1 800 W · 4 Ω 2 000 W · 8 Ω 1 250 W · bridge 4 Ω 3 600 W“. */
/** Preset v digitálnom zosilňovači: číslo, názov, reprobox, pre ktorý je, a či je výrobný (nedá sa prepísať). */
export type AmpPreset = { slot: number; name: string; speakerId?: string; note?: string; locked?: boolean }

/**
 * Návrh počtu presetov podľa modelu (verejne známe údaje výrobcu): Crown I-Tech HD 50 (č. 1 výrobný),
 * Crown I-Tech 20. Neznámy model → null.
 */
export function suggestPresetSlots(manufacturer: string, model: string): { slots: number; factorySlot?: number } | null {
  const text = `${manufacturer} ${model}`.toLowerCase()
  if (!/crown/.test(text) && !/i-?tech/.test(text)) return null
  // „I-Tech HD 12000“ aj „I-Tech 4x3500HD“.
  if (/i-?tech/.test(text) && /hd/.test(text)) return { slots: 50, factorySlot: 1 }
  if (/i-?tech/.test(text)) return { slots: 20 }
  return null
}

/** Presety zosilňovačov, ktoré patria k reproboxu (na detail reproboxu). */
export function presetsForSpeaker(speakerId: string, amps: Pick<Equipment, 'id' | 'name' | 'attributes'>[]) {
  return amps.flatMap((amp) => (amp.attributes.ampPresets ?? []).filter((preset) => preset.speakerId === speakerId).map((preset) => ({ ampId: amp.id, ampName: amp.name, ...preset })))
}

export function ampPower(a: Pick<EquipmentAttributes, 'ampW2' | 'ampW4' | 'ampW8' | 'ampBridge4' | 'ampBridge8'>) {
  const parts = [
    a.ampW2 !== undefined && `2 Ω ${formatNumber(a.ampW2)} W`,
    a.ampW4 !== undefined && `4 Ω ${formatNumber(a.ampW4)} W`,
    a.ampW8 !== undefined && `8 Ω ${formatNumber(a.ampW8)} W`,
    a.ampBridge4 !== undefined && `bridge 4 Ω ${formatNumber(a.ampBridge4)} W`,
    a.ampBridge8 !== undefined && `bridge 8 Ω ${formatNumber(a.ampBridge8)} W`,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : false
}

/** Údaje kusov z formulára do databázy: len kusy, ktoré existujú, a len vyplnené údaje. */
type UnitInfoRow = { unit: number; serial: string; inv: string; from?: string; dmxLine?: string; dmxAddress?: string; dmxMode?: string }

export function unitInfoFromForm(rows: UnitInfoRow[], units: Set<number>): Record<string, UnitInfo> {
  const info: Record<string, UnitInfo> = {}
  for (const row of rows) {
    if (!units.has(row.unit)) continue
    const serial = row.serial.trim()
    const inv = row.inv.trim()
    const from = (row.from ?? '').trim()
    const dmxLine = (row.dmxLine ?? '').trim()
    const dmxAddress = Number(row.dmxAddress) || 0
    const dmxMode = (row.dmxMode ?? '').trim()
    if (!serial && !inv && !from && !dmxLine && !dmxAddress && !dmxMode) continue
    info[String(row.unit)] = {
      ...(serial && { serial }),
      ...(inv && { inv }),
      ...(from && { from }),
      ...(dmxLine && { dmxLine }),
      ...(dmxAddress > 0 && { dmxAddress }),
      ...(dmxMode && { dmxMode }),
    }
  }
  return info
}

/** Údaje kusov z uloženej techniky do formulára. */
export function unitInfoToForm(unitInfo: Record<string, UnitInfo> | undefined): UnitInfoRow[] {
  return Object.entries(unitInfo ?? {}).map(([unit, info]) => ({
    unit: Number(unit),
    serial: info.serial ?? '',
    inv: info.inv ?? '',
    from: info.from ?? '',
    dmxLine: info.dmxLine ?? '',
    dmxAddress: info.dmxAddress ? String(info.dmxAddress) : '',
    dmxMode: info.dmxMode ?? '',
  }))
}

export function purchaseDates(item: Pick<Equipment, 'purchasedOn' | 'unitPurchases'>) {
  return [item.purchasedOn, ...Object.values(item.unitPurchases ?? {})].filter((date): date is string => Boolean(date))
}

export const NO_CASE = 'none'

/** Bez diakritiky a veľkosti písmen, aby „mikrofon“ našlo „Mikrofón“. */
function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/** Pre triedenie podľa kategórie / druhu: poradie druhov (moje zameranie hore) a názvy kategórií. */
export type SortContext = { kindOrder?: string[]; categoryName?: (categoryId: string | null) => string }

/** Skupina techniky pri triedení podľa kategórie: názov kategórie, inak druh (Svetlo, Zvuk…). */
export const equipmentGroupLabel = (item: Pick<Equipment, 'kind' | 'categoryId'>, context: SortContext = {}) => context.categoryName?.(item.categoryId) || KIND_LABELS[item.kind]

export function filterEquipment(items: Equipment[], filter: EquipmentFilter, today = new Date().toISOString().slice(0, 10), context: SortContext = {}) {
  const words = normalize(filter.search).split(/\s+/).filter(Boolean)
  // Časť kusov v case a zvyšok mimo: zvyšok sa pri „Mimo cases“ ukáže, aj keď zdedil „Nepatrí do case“.
  const partlyPacked = filter.caseId === NO_CASE ? new Set(items.filter((item) => item.caseId !== null).map(splitGroupKey)) : new Set<string>()
  const found = items.filter((item) => {
    if (filter.status && item.status !== filter.status) return false
    // Predaná technika sa ukáže len pri filtri „Predaná“.
    if (!filter.status && item.status === 'sold') return false
    if (!matchesKind(item, filter)) return false
    if (filter.audioType && item.attributes.audioType !== filter.audioType) return false
    // Podkategória Programy a licencie nie je technika (zobrazí sa zoznam licencií).
    if (filter.itType === LICENSES) return false
    if (filter.itType && item.attributes.itType !== filter.itType) return false
    if (filter.owner === COMPANY_OWNER ? item.ownerStaffId : filter.owner && item.ownerStaffId !== filter.owner) return false
    if (filter.manufacturer && normalize(item.manufacturer.trim()) !== normalize(filter.manufacturer.trim())) return false
    if (filter.attention === 'service' && !['overdue', 'soon'].includes(serviceState(item, today).state)) return false
    if (filter.attention === 'restock' && !needsRestock(item)) return false
    if (filter.attention === 'hours' && !['overdue', 'unknown'].includes(hoursState(item, today).state)) return false
    if (filter.capture === 'unset' ? item.kind !== 'light' || Boolean(item.attributes.lightType?.startsWith('acc_')) || Boolean(item.captureMatch) : filter.capture && item.captureMatch !== filter.capture) return false
    if (filter.purchasedYear && !purchaseDates(item).some((date) => date.startsWith(filter.purchasedYear!))) return false
    if (filter.withNetwork && !item.ipAddress && !item.macAddress && !item.attributes.ipDhcp) return false
    if (filter.withLinks && !item.links?.length) return false
    if (filter.categoryId && item.categoryId !== filter.categoryId) return false
    if (filter.locationId && item.locationId !== filter.locationId) return false
    // „Mimo cases“ = čo by v case byť malo (technika s „Nepatrí do case“ sa neukáže).
    if (filter.caseId === NO_CASE ? item.caseId !== null || (!partlyPacked.has(splitGroupKey(item)) && (Boolean(item.attributes.noCase) || Boolean(item.attributes.inCover))) : filter.caseId && item.caseId !== filter.caseId) return false
    if (words.length === 0) return true
    const haystack = normalize(
      [
        item.name,
        item.manufacturer,
        item.model,
        item.serialNumber,
        item.inventoryNumber,
        ...Object.values(item.unitInfo ?? {}).flatMap((info) => [info.serial ?? '', info.inv ?? '']),
        item.macAddress,
        item.ipAddress,
        item.attributes.connector,
        item.attributes.audioType && tx(AUDIO_TYPE_LABELS[item.attributes.audioType]),
        item.cloneOf,
      ].join(' '),
    )
    return words.every((word) => haystack.includes(word))
  })
  return sortEquipment(found, filter.sort ?? 'name', context)
}

export function sortEquipment(items: Equipment[], sort: EquipmentSort, context: SortContext = {}) {
  if (sort === 'name') return items
  const sorted = [...items]
  if (sort === 'category') {
    // Najprv druhy v mojom poradí (napr. svetlá hore), potom kategória / druh podľa abecedy, v nej názov.
    const order = context.kindOrder ?? []
    const rank = (item: Equipment) => {
      const index = order.indexOf(item.kind)
      return index === -1 ? order.length + EQUIPMENT_KINDS.indexOf(item.kind) : index
    }
    sorted.sort(
      (a, b) =>
        rank(a) - rank(b) ||
        equipmentGroupLabel(a, context).localeCompare(equipmentGroupLabel(b, context), 'sk') ||
        a.name.localeCompare(b.name, 'sk', { numeric: true }),
    )
  }
  const firstPurchase = (item: Equipment) => purchaseDates(item).sort()[0] ?? '9999'
  if (sort === 'newest') sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  if (sort === 'oldest') sorted.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
  if (sort === 'purchased') sorted.sort((a, b) => firstPurchase(a).localeCompare(firstPurchase(b)))
  if (sort === 'quantity') sorted.sort((a, b) => b.quantity - a.quantity)
  return sorted
}

/** Technika, ktorá by mala byť v nejakom case, ale nie je. Vyradená a spotrebný materiál sa nerátajú. */
export function unpackedEquipment(items: Equipment[]) {
  return items.filter((item) => item.caseId === null && !isGone(item.status) && item.kind !== 'consumable' && !item.attributes.noCase && !item.attributes.inCover)
}

// ---------------------------------------------------------------------------
// Sada káblov: jeden typ vo viacerých dĺžkach naraz
// ---------------------------------------------------------------------------

export const cableSetSchema = z.object({
  namePrefix: text(100).min(1, 'Zadajte názov, napr. XLR kábel'),
  connector: text(60),
  category: text(80),
  location: text(80),
  rows: z
    .array(
      z.object({
        lengthM: z.number('Zadajte dĺžku').positive('Musí byť viac ako 0').max(1000),
        quantity: z.number('Zadajte počet').int('Celé číslo').min(1, 'Aspoň 1').max(100000),
      }),
    )
    .min(1, 'Pridajte aspoň jednu dĺžku')
    .superRefine((rows, ctx) => {
      rows.forEach((row, index) => {
        if (rows.findIndex((other) => other.lengthM === row.lengthM) !== index) {
          ctx.addIssue({ code: 'custom', path: [index, 'lengthM'], message: 'Táto dĺžka je tu dvakrát' })
        }
      })
    }),
})

export type CableSetValues = z.infer<typeof cableSetSchema>

export function cableName(namePrefix: string, lengthM: number) {
  return `${namePrefix} ${formatNumber(lengthM)} m`
}

/** „XLR kábel 5 m“ → „XLR kábel“ (dĺžka na konci názvu sa odstráni). */
export function cableBaseName(name: string) {
  return name.replace(/\s*\d+(?:[.,]\d+)?\s*m\s*$/i, '').trim() || name.trim()
}

/** Stav DJ techniky. */
export const CONDITIONS = ['new', 'excellent', 'good', 'worn', 'damaged'] as const
export type Condition = (typeof CONDITIONS)[number]
export const CONDITION_LABELS: Record<Condition, string> = { new: 'Nový', excellent: 'Výborný', good: 'Dobrý', worn: 'Opotrebovaný', damaged: 'Poškodený' }

/** Čísla kusov 1..count. */
export const unitRange = (count: number) => Array.from({ length: Math.max(count, 0) }, (_, index) => index + 1)

/** Platné čísla kusov techniky: vlastný zoznam, alebo 1..počet, ak ho nemá. */
export function unitIdsOf(item: Pick<Equipment, 'quantity' | 'unitIds'>) {
  return item.unitIds.length > 0 ? item.unitIds : unitRange(item.quantity)
}

/** „1, 4 8;4“ → [1, 4, 8]: bez duplicít, vzostupne. */
export function parseUnitIds(text: string) {
  const ids = text.split(/[\s,;]+/).filter(Boolean).map(Number).filter(Number.isInteger)
  return [...new Set(ids)].sort((a, b) => a - b)
}

/** „1-4, 7“ → [1, 2, 3, 4, 7] – čísla kusov aj s rozsahmi (najviac 500 kusov). */
export function parseUnitRanges(text: string) {
  const ids = new Set<number>()
  for (const part of text.split(/[\s,;]+/).filter(Boolean)) {
    const range = /^(\d+)\s*[-–]\s*(\d+)$/.exec(part)
    if (range) {
      const [from, to] = [Number(range[1]), Number(range[2])].sort((a, b) => a - b)
      for (let id = from; id <= to && ids.size < 500; id++) if (id > 0) ids.add(id)
    } else if (/^\d+$/.test(part) && Number(part) > 0) {
      ids.add(Number(part))
    }
  }
  return [...ids].sort((a, b) => a - b)
}

/** [1, 4, 8] → „#1, #4, #8“; súvislý rad skráti na „#1 – #16“. */
export function describeUnitIds(ids: number[]) {
  if (ids.length === 0) return ''
  const consecutive = ids.length > 2 && ids.every((id, index) => index === 0 || id === ids[index - 1] + 1)
  return consecutive ? `#${ids[0]} – #${ids[ids.length - 1]}` : ids.map((id) => `#${id}`).join(', ')
}

/** Metre káblov podľa konektora (kábel × dĺžka × kusy), od najviac; vyradené sa nerátajú. */
export function cableMeters(items: Pick<Equipment, 'kind' | 'attributes' | 'quantity' | 'status'>[]) {
  const totals = new Map<string, number>()
  for (const item of items) {
    if (item.kind !== 'cable' || isGone(item.status) || item.attributes.cableType === 'adapter' || item.attributes.cableType === 'di') continue
    const length = item.attributes.lengthM ?? 0
    if (length <= 0) continue
    const key = connectorOf(item)
    totals.set(key, (totals.get(key) ?? 0) + length * item.quantity)
  }
  return [...totals].map(([label, meters]) => ({ id: label, label, value: Math.round(meters * 10) / 10 })).sort((a, b) => b.value - a.value)
}

/** Kto spravil najviac káblov (súčet kusov podľa mena, bez ohľadu na veľké písmená). */
export function cableMakers(items: Pick<Equipment, 'kind' | 'attributes'>[], limit = 10) {
  const totals = new Map<string, { label: string; count: number }>()
  for (const item of items) {
    if (item.kind !== 'cable') continue
    for (const maker of item.attributes.makers ?? []) {
      const key = maker.name.trim().toLowerCase()
      if (!key) continue
      const current = totals.get(key) ?? { label: maker.name.trim(), count: 0 }
      current.count += maker.count
      totals.set(key, current)
    }
  }
  return [...totals]
    .map(([id, value]) => ({ id, label: value.label, value: value.count }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit)
}

/** Kľúč rovnakej techniky rozdelenej do cases; káble: jeden typ (napr. XLR) vo všetkých dĺžkach spolu. */
export function splitGroupKey(item: Pick<Equipment, 'name' | 'manufacturer' | 'model' | 'kind' | 'categoryId' | 'ownerStaffId'>) {
  const name = item.kind === 'cable' ? `cable:${cableBaseName(item.name)}` : item.name
  return [name.trim().toLowerCase(), item.manufacturer, item.model, item.kind, item.categoryId, item.ownerStaffId ?? ''].join('|')
}

/**
 * Rovnaká technika rozdelená do cases (napr. Beam 7R: 14 ks v sklade a 2 ks v case) pod jedným riadkom.
 * Rovnaké = názov, výrobca, model, druh, kategória a vlastník. Poradie podľa prvého výskytu; hlavná položka
 * (bez case, inak s najviac kusmi) je prvá.
 */
export function groupSplitEquipment<T extends Pick<Equipment, 'name' | 'manufacturer' | 'model' | 'kind' | 'categoryId' | 'ownerStaffId' | 'caseId' | 'quantity'> & { unitIds?: number[]; attributes?: EquipmentAttributes }>(
  items: T[],
  caseOrder: (caseId: string) => string = () => '',
) {
  const firstUnit = (item: T) => (item.unitIds && item.unitIds.length > 0 ? Math.min(...item.unitIds) : Infinity)
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = splitGroupKey(item)
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return [...groups.entries()].map(([key, members]) => ({
    key,
    // Mimo case prvé, potom podľa čísel kusov (#1, #3…), inak podľa názvu case s číslom (prirodzene: #2 pred #10).
    items: [...members].sort(
      (a, b) =>
        (a.kind === 'cable' ? (a.attributes?.lengthM ?? 0) - (b.attributes?.lengthM ?? 0) : 0) ||
        Number(a.caseId !== null) - Number(b.caseId !== null) ||
        firstUnit(a) - firstUnit(b) ||
        (a.caseId && b.caseId ? caseOrder(a.caseId).localeCompare(caseOrder(b.caseId), 'sk', { numeric: true }) : 0) ||
        b.quantity - a.quantity,
    ),
  }))
}
