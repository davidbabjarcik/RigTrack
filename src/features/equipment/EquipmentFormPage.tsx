import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, LinkButton } from '@/components/ui/button'
import { Field, SelectField, TextareaField } from '@/components/ui/field'
import { caseTitle, type Case } from '@/features/cases/model'
import { useCases } from '@/features/cases/useCases'
import { useCompany } from '@/features/companies/company-context'
import { OwnerSelect } from '@/features/staff/OwnerSelect'
import { can } from '@/lib/permissions'
import { errorDetail } from '@/lib/supabase/errors'
import { copyEquipmentPhoto, equipmentKeys, fetchEquipment, fetchEquipmentList, saveEquipment, syncEquipmentGroup } from './api'
import { cableColorKeys, fetchCableColors, resolveCableType, saveCableColor, type CableColor } from './cableColors'
import { LengthColorField, type ColorEdit } from './LengthColorField'
import {
  asOptionalNumber,
  attributesFor,
  CABLE_VARIANTS,
  COMMON_CONNECTORS,
  DJ_TYPE_LABELS,
  DJ_TYPES,
  IT_TYPE_LABELS,
  IT_TYPES,
  LICENSES,
  APPLIANCE_TYPE_LABELS,
  APPLIANCE_TYPES,
  cableBaseName,
  cableName,
  CONDITION_LABELS,
  CONDITIONS,
  EQUIPMENT_KINDS,
  EQUIPMENT_STATUSES,
  equipmentSchema,
  isAudio,
  isLighting,
  unitInfoToForm,
  isSimpleKind,
  KIND_LABELS,
  isTrussSection,
  TRUSS_TYPE_LABELS,
  TRUSS_TYPES,
  TRUSS_SHAPE_LABELS,
  TRUSS_SHAPES,
  STAGE_TYPE_LABELS,
  STAGE_TYPES,
  STATUS_LABELS,
  type Equipment,
  type EquipmentFormValues,
  type Lookup,
  wirelessTransmitters,
} from './model'
import { PurchaseLinksFields } from './PurchaseLinksFields'
import { CATALOG_FORM_KEYS, CATALOG_KINDS, catalogChanges, findCatalogEntry, submitCatalogEntry, submitCatalogFeedback, useCatalog, type CatalogEntry } from './catalog'
import { CatalogPicker } from './CatalogPicker'
import { HourCountersFields } from './HourCountersFields'
import { GdtfImport } from './GdtfImport'
import type { GdtfFixture } from './gdtf'
import { UnitDetailsFields } from './UnitDetailsFields'
import { CableMakersField } from './CableMakersField'
import { makerModeOf, makersOver, makersToSave, type Maker, type MakerMode } from './makers'
import { CHECK_LEVEL_LABELS, CHECK_LEVELS, levelDays, useCheckLevels } from '@/features/checks/levels'
import { useEquipmentLookups } from './useEquipmentLookups'
import { Group } from './FormGroup'
import { AudioFields } from './AudioFields'
import { LightingFields } from './LightingFields'
import { VideoFields } from './VideoFields'
import { MacLabelButton } from '@/features/devices/MacLabelButton'
import { SerialLabelButton } from './SerialLabelButton'
import { tx, tf } from '@/lib/i18n'

/** Prázdna technika na prevod údajov z katalógu do formulára (toFormValues). */
const CATALOG_BASE = {
  id: '',
  name: '',
  categoryId: null,
  locationId: null,
  caseId: null,
  labelRole: null,
  minQuantity: null,
  quantity: 1,
  trackUnits: false,
  unitIds: [],
  rentalPrice: null,
  serialNumber: '',
  inventoryNumber: '',
  macAddress: '',
  ipAddress: '',
  serviceIntervalMonths: null,
  lastServiceOn: null,
  hoursIntervalMonths: null,
  operatingHours: null,
  hoursReadOn: null,
  photoPath: '',
  status: 'available',
  note: '',
  updatedAt: '',
}

const EMPTY: EquipmentFormValues = {
  name: '',
  kind: 'general',
  category: '',
  location: '',
  caseId: '',
  manufacturer: '',
  model: '',
  serialNumber: '',
  inventoryNumber: '',
  quantity: 1,
  minQuantity: undefined,
  trackUnits: false,
  unitIds: '',
  rentalPrice: undefined,
  status: 'available',
  connector: '',
  lengthM: undefined,
  powerW: undefined,
  lightSource: '',
  lightType: '',
  trackHours: false,
  externalDimmer: false,
  noCase: false,
  sheetAccessory: false,
  cableVariant: '',
  inCover: false,
  coverNote: '',
  hoursPriority: 'normal',
  hoursLabel: '',
  hourCounters: [],
  lampChangedOn: '',
  trussType: '',
  trussShape: '',
  stageType: '',
  stageBrand: '',
  stageSize: '',
  audioType: '',
  djType: '',
  videoType: '',
  cameraSensor: '',
  hdmiOut: false,
  itType: '',
  applianceType: '',
  madeIn: '',
  color: '',
  condition: '',
  mixerKind: '',
  mixerCard: '',
  micKind: '',
  cableType: 'cable',
  rfRange: '',
  micType: '',
  standSize: '',
  capsuleIds: [],
  wirelessRx: '',
  wirelessTxs: [],
  powered: '',
  woofer: '',
  connectors: '',
  poleMount: false,
  subDesign: '',
  freqRange: '',
  freqResponse: '',
  coverage: '',
  crossover: '',
  biamp: false,
  hfDriver: '',
  ipPrefix: undefined,
  ipDhcp: false,
  boxWidthCm: undefined,
  boxDepthCm: undefined,
  boxHeightCm: undefined,
  boxWithCorners: '',
  boxWheels: 'none',
  boxFloorGapCm: undefined,
  subDelayMs: undefined,
  dmxModes: [],
  colorParts: [],
  colorWheel: false,
  wheelSlots: undefined,
  wheelColors: [],
  gobos: [],
  macAddress: '',
  ipAddress: '',
  serviceIntervalMonths: undefined,
  lastServiceOn: '',
  hoursIntervalMonths: undefined,
  note: '',
  owner: '',
  purchasedOn: '',
  unitPurchases: [],
  unitInfo: [],
  makers: [],
  links: [],
  cloneOf: '',
  captureMatch: '',
  captureNote: '',
  isLedPanel: false,
  isLedProcessor: false,
  isDisplay: false,
  displayType: 'tv',
}

/** Duplikát: rovnaké údaje ako vzor, bez toho, čo patrí len jednému kusu (sériové a inventárne číslo, MAC, IP, case, čísla kusov). */
function copyFormValues(source: Equipment, categories: Lookup[], locations: Lookup[]): EquipmentFormValues {
  return {
    ...toFormValues(source, categories, locations),
    serialNumber: '',
    inventoryNumber: '',
    macAddress: '',
    ipAddress: '',
    caseId: '',
    unitIds: '',
    unitInfo: [],
    lastServiceOn: '',
    status: 'available',
  }
}

/** „#1–#16“ alebo „#1–#4, #9“: súvislé čísla kusov ako rozsah. */
function formatUnitList(units: number[]) {
  const parts: string[] = []
  for (let index = 0; index < units.length; index++) {
    let end = index
    while (end + 1 < units.length && units[end + 1] === units[end] + 1) end++
    parts.push(end > index ? `#${units[index]}–#${units[end]}` : `#${units[index]}`)
    index = end
  }
  return parts.join(', ')
}

function toFormValues(equipment: Equipment, categories: Lookup[], locations: Lookup[]): EquipmentFormValues {
  return {
    name: equipment.name,
    kind: equipment.kind,
    category: categories.find((c) => c.id === equipment.categoryId)?.name ?? '',
    location: locations.find((l) => l.id === equipment.locationId)?.name ?? '',
    caseId: equipment.caseId ?? '',
    // Staršie pódiá mali značku zvlášť; teraz je vo Výrobcovi.
    manufacturer: equipment.manufacturer || (equipment.kind === 'stage' ? (equipment.attributes.stageBrand ?? '') : ''),
    model: equipment.model,
    serialNumber: equipment.serialNumber,
    inventoryNumber: equipment.inventoryNumber,
    quantity: equipment.quantity,
    minQuantity: equipment.minQuantity ?? undefined,
    trackUnits: equipment.trackUnits,
    unitIds: equipment.unitIds.join(', '),
    rentalPrice: equipment.rentalPrice ?? undefined,
    status: equipment.status,
    connector: equipment.attributes.connector ?? '',
    lengthM: equipment.attributes.lengthM,
    powerW: equipment.attributes.powerW,
    lightSource: equipment.attributes.lightSource ?? '',
    lightType: equipment.attributes.lightType ?? '',
    // Staršia technika s intervalom v mesiacoch prejde na sledovanie so strednou úrovňou.
    noCase: equipment.attributes.noCase ?? false,
    sheetAccessory: equipment.attributes.sheetAccessory ?? false,
    cableVariant: equipment.attributes.cableVariant ?? '',
    dipSwitches: equipment.attributes.dipSwitches,
    nodeProtocols: equipment.attributes.nodeProtocols ?? [],
    nodePorts: equipment.attributes.nodePorts ?? [],
    dipNote: equipment.attributes.dipNote ?? '',
    softwareVersion: equipment.attributes.softwareVersion ?? '',
    inCover: equipment.attributes.inCover ?? false,
    coverNote: equipment.attributes.coverNote ?? '',
    externalDimmer: equipment.attributes.externalDimmer ?? false,
    trackHours: equipment.attributes.trackHours ?? (equipment.hoursIntervalMonths !== null || equipment.operatingHours !== null),
    hoursPriority: equipment.attributes.hoursPriority ?? 'normal',
    hoursLabel: equipment.attributes.hoursLabel ?? '',
    hourCounters: equipment.attributes.hourCounters ?? [],
    lampChangedOn: equipment.attributes.lampChangedOn ?? '',
    lampChangedHours: equipment.attributes.lampChangedHours,
    trussType: equipment.attributes.trussType ?? '',
    trussShape: equipment.attributes.trussShape ?? '',
    stageType: equipment.attributes.stageType ?? '',
    stageBrand: '',
    stageSize: equipment.attributes.stageSize ?? '',
    audioType: equipment.attributes.audioType ?? '',
    djType: equipment.attributes.djType ?? '',
    videoType: equipment.attributes.videoType ?? '',
    cameraSensor: equipment.attributes.cameraSensor ?? '',
    hdmiOut: equipment.attributes.hdmiOut ?? false,
    itType: equipment.attributes.itType ?? '',
    applianceType: equipment.attributes.applianceType ?? '',
    madeYear: equipment.attributes.madeYear,
    madeIn: equipment.attributes.madeIn ?? '',
    ampW2: equipment.attributes.ampW2,
    ampW4: equipment.attributes.ampW4,
    ampW8: equipment.attributes.ampW8,
    ampBridge4: equipment.attributes.ampBridge4,
    ampBridge8: equipment.attributes.ampBridge8,
    ampKind: equipment.attributes.ampKind ?? '',
    ampPresetSlots: equipment.attributes.ampPresetSlots,
    ampDeviceId: equipment.attributes.ampDeviceId ?? '',
    ampPresets: (equipment.attributes.ampPresets ?? []).map((preset) => ({ slot: preset.slot, name: preset.name, speakerId: preset.speakerId ?? '', note: preset.note ?? '', locked: Boolean(preset.locked) })),
    color: equipment.attributes.color ?? '',
    condition: equipment.attributes.condition ?? '',
    mixerKind: equipment.attributes.mixerKind ?? '',
    mixerChannels: equipment.attributes.mixerChannels,
    mixerCard: equipment.attributes.mixerCard ?? '',
    micKind: equipment.attributes.micKind ?? '',
    cableType: equipment.attributes.cableType ?? 'cable',
    rfRange: equipment.attributes.rfRange ?? '',
    micType: equipment.attributes.micType ?? '',
    standSize: equipment.attributes.standSize ?? '',
    capsuleIds: equipment.attributes.capsuleIds ?? [],
    wirelessRx: equipment.attributes.wirelessRx ?? '',
    wirelessTxs: wirelessTransmitters(equipment.attributes),
    powered: equipment.attributes.powered ?? '',
    rmsW: equipment.attributes.rmsW,
    peakW: equipment.attributes.peakW,
    woofer: equipment.attributes.woofer ?? '',
    maxSplDb: equipment.attributes.maxSplDb,
    connectors: equipment.attributes.connectors ?? '',
    poleMount: equipment.attributes.poleMount ?? false,
    subDesign: equipment.attributes.subDesign === 'snail' ? 'horn' : (equipment.attributes.subDesign ?? ''),
    programW: equipment.attributes.programW,
    maxSplPeakDb: equipment.attributes.maxSplPeakDb,
    sensitivityDb: equipment.attributes.sensitivityDb,
    impedanceOhm: equipment.attributes.impedanceOhm,
    freqRange: equipment.attributes.freqRange ?? '',
    freqResponse: equipment.attributes.freqResponse ?? '',
    coverage: equipment.attributes.coverage ?? '',
    crossover: equipment.attributes.crossover ?? '',
    biamp: equipment.attributes.biamp ?? false,
    hfDriver: equipment.attributes.hfDriver ?? '',
    weightKg: equipment.attributes.weightKg,
    thomannCode: equipment.attributes.thomannCode ?? '',
    rackU: equipment.attributes.rackU,
    rackWidth: equipment.attributes.rackWidth ?? '',
    depthMm: equipment.attributes.depthMm,
    rearSupport: equipment.attributes.rearSupport ?? false,
    purchasePrice: equipment.attributes.purchasePrice,
    soldOn: equipment.attributes.soldOn ?? '',
    soldTo: equipment.attributes.soldTo ?? '',
    soldPrice: equipment.attributes.soldPrice,
    depreciationYears: equipment.attributes.depreciationYears,
    ipPrefix: equipment.attributes.ipPrefix,
    ipDhcp: equipment.attributes.ipDhcp ?? false,
    boxWidthCm: equipment.attributes.boxWidthCm,
    boxDepthCm: equipment.attributes.boxDepthCm,
    boxHeightCm: equipment.attributes.boxHeightCm,
    boxWithCorners: equipment.attributes.boxWithCorners === true ? 'yes' : equipment.attributes.boxWithCorners === false ? 'no' : '',
    boxWheels: equipment.attributes.boxWheels ?? 'none',
    boxFloorGapCm: equipment.attributes.boxFloorGapCm,
    subDelayMs: equipment.attributes.subDelayMs,
    dmxModes: equipment.attributes.dmxModes ?? [],
    colorParts: equipment.attributes.colorParts ?? [],
    colorWheel: Boolean(equipment.attributes.colorWheel),
    wheelSlots: equipment.attributes.colorWheel?.slots,
    wheelColors: equipment.attributes.colorWheel?.colors ?? [],
    gobos: equipment.attributes.gobos ?? [],
    macAddress: equipment.macAddress,
    ipAddress: equipment.ipAddress,
    serviceIntervalMonths: equipment.serviceIntervalMonths ?? undefined,
    lastServiceOn: equipment.lastServiceOn ?? '',
    hoursIntervalMonths: equipment.hoursIntervalMonths ?? undefined,
    note: equipment.note,
    owner: equipment.ownerStaffId ?? '',
    purchasedOn: equipment.purchasedOn ?? '',
    unitPurchases: Object.entries(equipment.unitPurchases ?? {}).map(([unit, date]) => ({ unit: Number(unit), date })),
    makers: equipment.attributes.makers ?? [],
    unitInfo: unitInfoToForm(equipment.unitInfo),
    links: equipment.links ?? [],
    cloneOf: equipment.cloneOf ?? '',
    captureMatch: equipment.captureMatch ?? '',
    captureNote: equipment.captureNote ?? '',
    isLedPanel: Boolean(equipment.attributes.ledPanel),
    ledPitchMm: equipment.attributes.ledPanel?.pitchMm,
    ledWidthMm: equipment.attributes.ledPanel?.widthMm,
    ledHeightMm: equipment.attributes.ledPanel?.heightMm,
    ledPxW: equipment.attributes.ledPanel?.pxW,
    ledPxH: equipment.attributes.ledPanel?.pxH,
    ledWeightKg: equipment.attributes.ledPanel?.weightKg || undefined,
    ledMaxW: equipment.attributes.ledPanel?.maxW || undefined,
    ledAvgW: equipment.attributes.ledPanel?.avgW || undefined,
    isLedProcessor: Boolean(equipment.attributes.ledProcessor),
    isDisplay: Boolean(equipment.attributes.display),
    displayType: equipment.attributes.display?.type ?? 'tv',
    displayResW: equipment.attributes.display?.resW,
    displayResH: equipment.attributes.display?.resH,
    displayDiagonalIn: equipment.attributes.display?.diagonalIn,
    displayLumens: equipment.attributes.display?.lumens,
    procOutputs: equipment.attributes.ledProcessor?.outputs,
    procPixels: equipment.attributes.ledProcessor?.pixelsPerOutput,
    procInputs: equipment.attributes.ledProcessor?.inputs,
    procChip: equipment.attributes.ledProcessor?.chip ?? '',
    procControl: equipment.attributes.ledProcessor?.control ?? '',
    procHdmi: equipment.attributes.ledProcessor?.inputTypes?.hdmi,
    procDvi: equipment.attributes.ledProcessor?.inputTypes?.dvi,
    procSdi: equipment.attributes.ledProcessor?.inputTypes?.sdi,
    procDp: equipment.attributes.ledProcessor?.inputTypes?.dp,
    procVga: equipment.attributes.ledProcessor?.inputTypes?.vga,
    procInputW: equipment.attributes.ledProcessor?.inputW,
    procInputH: equipment.attributes.ledProcessor?.inputH,
  }
}

type FormProps = {
  companyId: string
  equipment: Equipment | null
  /** Vzor pri duplikovaní: nová technika s jeho údajmi. */
  copyFrom?: Equipment | null
  categories: Lookup[]
  locations: Lookup[]
  cases: Pick<Case, 'id' | 'name' | 'labelNumber'>[]
  colors: CableColor[]
  canEditColors: boolean
}

function EquipmentForm({ companyId, equipment, copyFrom, categories, locations, cases, colors, canEditColors }: FormProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const categoryListId = useId()
  const locationListId = useId()
  const connectorListId = useId()
  const [searchParams] = useSearchParams()
  // ?group=id1,id2 – úprava všetkých častí rozdelenej techniky naraz (zo zoznamu techniky).
  const groupIds = (searchParams.get('group') ?? '').split(',').filter(Boolean)
  const canAddresses = can(useCompany().active!, 'networks.addresses')
  // Hromadná úprava sa vracia na prehľad skupiny, nie na jednu časť.
  const cancelTo = equipment ? (groupIds.length > 1 ? `/equipment/group?ids=${groupIds.join(',')}` : `/equipment/${equipment.id}`) : '/equipment'
  const groupMode = Boolean(equipment) && groupIds.length > 1
  const groupList = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId), enabled: groupMode })
  const groupParts = (groupList.data ?? []).filter((item) => groupIds.includes(item.id))
  const groupPieces = groupParts.reduce((sum, item) => sum + item.quantity, 0)
  const groupUnits = groupParts.flatMap((item) => (item.trackUnits ? item.unitIds : [])).sort((a, b) => a - b)
  const ownerPreset = searchParams.get('owner') ?? ''

  const methods = useForm<EquipmentFormValues>({
    resolver: zodResolver(equipmentSchema),
    // Z karty zamestnanca sa dá pridať jeho vlastná technika (?owner=…).
    defaultValues: equipment
      ? toFormValues(equipment, categories, locations)
      : copyFrom
        ? copyFormValues(copyFrom, categories, locations)
        : { ...EMPTY, owner: ownerPreset },
  })
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    setError,
    formState: { errors },
  } = methods
  const kind = useWatch({ control, name: 'kind' })
  const status = useWatch({ control, name: 'status' })
  const rackU = useWatch({ control, name: 'rackU' })
  const rackable = !['truss', 'stage', 'cable', 'consumable'].includes(kind)
  const minQuantity = useWatch({ control, name: 'minQuantity' })
  const nameValue = useWatch({ control, name: 'name' })
  // Spoločný katalóg techniky: značka → model; model z katalógu doplní technické údaje.
  const catalog = useCatalog().data ?? []
  const manufacturerValue = useWatch({ control, name: 'manufacturer' }) ?? ''
  const modelValue = useWatch({ control, name: 'model' }) ?? ''
  const useCatalogPicker = CATALOG_KINDS.includes(kind) && catalog.some((entry) => entry.kind === kind)
  // Model z databázy: firma môže potvrdiť, že údaje sedia; zmenené údaje sa pošlú vývojárovi na kontrolu.
  const catalogEntry = CATALOG_KINDS.includes(kind) && manufacturerValue.trim() ? findCatalogEntry(catalog, kind, manufacturerValue, modelValue) : undefined
  const [confirmCatalog, setConfirmCatalog] = useState(false)
  const applyCatalog = (entry: CatalogEntry) => {
    const fake = { ...CATALOG_BASE, kind: entry.kind, manufacturer: entry.manufacturer, model: entry.model, attributes: entry.attributes } as Equipment
    const patch = toFormValues(fake, [], []) as unknown as Record<string, unknown>
    const has = entry.attributes as Record<string, unknown>
    // Pole sa vyplní, len keď ho katalóg naozaj má (LED panel, procesor a displej podľa ich skupiny údajov).
    const source = (key: string) => (key.startsWith('led') || key === 'isLedPanel' ? 'ledPanel' : key.startsWith('proc') || key === 'isLedProcessor' ? 'ledProcessor' : key.startsWith('display') || key === 'isDisplay' ? 'display' : key)
    for (const key of CATALOG_FORM_KEYS) {
      const value = patch[key]
      if (has[source(key)] === undefined || value === undefined || value === null || value === '') continue
      setValue(key as keyof EquipmentFormValues, value as never, { shouldDirty: true })
    }
    if (!getValues('name').trim()) setValue('name', entry.model, { shouldDirty: true })
  }
  // GDTF súbor svetla: výrobca, model, DMX módy, príkon, váha a zdroj svetla (výber značky sa prekreslí).
  const [pickerKey, setPickerKey] = useState(0)
  const applyGdtf = (fixture: GdtfFixture) => {
    const dirty = { shouldDirty: true }
    if (fixture.manufacturer) setValue('manufacturer', fixture.manufacturer, dirty)
    if (fixture.model) setValue('model', fixture.model, dirty)
    if (!getValues('name').trim() && fixture.model) setValue('name', fixture.model, dirty)
    if (fixture.modes.length > 0) setValue('dmxModes', fixture.modes, dirty)
    if (fixture.colorParts?.length) setValue('colorParts', fixture.colorParts, dirty)
    if (fixture.wheel) {
      setValue('colorWheel', true, dirty)
      setValue('wheelSlots', fixture.wheel.slots, dirty)
      setValue('wheelColors', fixture.wheel.colors, dirty)
    }
    if (fixture.gobos?.length) setValue('gobos', fixture.gobos, dirty)
    if (fixture.powerW) setValue('powerW', fixture.powerW, dirty)
    if (fixture.weightKg) setValue('weightKg', fixture.weightKg, dirty)
    if (fixture.lightSource) setValue('lightSource', fixture.lightSource, dirty)
    setPickerKey((value) => value + 1)
  }
  const categoryText = useWatch({ control, name: 'category' })
  // Časť Svetlo sa ukáže pri druhu Svetlo aj pri kategórii, ktorá je o svetlách.
  const lighting = isLighting(kind, categoryText ?? '')
  const audio = isAudio(kind, categoryText ?? '')
  const trackUnits = useWatch({ control, name: 'trackUnits' })
  const unitIdsText = useWatch({ control, name: 'unitIds' })
  const lengthM = useWatch({ control, name: 'lengthM' })
  const quantity = useWatch({ control, name: 'quantity' })
  const isLedPanel = useWatch({ control, name: 'isLedPanel' })
  const isLedProcessor = useWatch({ control, name: 'isLedProcessor' })
  const isDisplay = useWatch({ control, name: 'isDisplay' })
  const cableType = useWatch({ control, name: 'cableType' })
  const trackHours = useWatch({ control, name: 'trackHours' })
  const caseValue = useWatch({ control, name: 'caseId' })
  const inCover = useWatch({ control, name: 'inCover' })
  const checkDays = useCheckLevels(companyId).days
  const trussType = useWatch({ control, name: 'trussType' })
  const stageType = useWatch({ control, name: 'stageType' })
  const stageBrandList = useId()
  const simple = isSimpleKind(kind, categoryText ?? '')
  const consumable = kind === 'consumable' || categories.some((category) => category.consumable && category.name.trim().toLowerCase() === (categoryText ?? '').trim().toLowerCase())
  // Neuložené farby dĺžok podľa dĺžky; uložia sa spolu s káblom.
  const [colorEdits, setColorEdits] = useState<Record<number, ColorEdit>>({})
  const connectorValue = useWatch({ control, name: 'connector' })
  // Ďalšie dĺžky nového kábla (namiesto samostatnej „Sady káblov“).
  const [extraLengths, setExtraLengths] = useState<{ lengthM: number; quantity: number; makers?: Maker[] }[]>([])
  // Kto káble vyrobil: nič, jeden človek na všetky kusy, alebo pri každej dĺžke kto koľko.
  const savedMakers = equipment?.attributes.makers ?? []
  const savedBought = Boolean(equipment?.attributes.boughtReady)
  const [makerMode, setMakerMode] = useState<MakerMode>(() => makerModeOf(savedMakers, equipment?.quantity ?? 0, savedBought))
  const [oneMaker, setOneMaker] = useState(() => (makerModeOf(savedMakers, equipment?.quantity ?? 0) === 'one' ? savedMakers[0].name : ''))
  const mainMakers = useWatch({ control, name: 'makers' }) ?? []
  // Nový bežný kábel: dĺžky a počty v jednom zozname (počet kusov dole sa vtedy neukazuje).
  const multiLength = !equipment && kind === 'cable' && (cableType ?? 'cable') === 'cable'
  // Sieť a servis sa ukážu len pri technike, ktorá ich má (alebo keď ich zaškrtnete).
  const [showNetwork, setShowNetwork] = useState(() => Boolean(equipment?.macAddress || equipment?.ipAddress || equipment?.attributes.ipDhcp))
  const [showService, setShowService] = useState(() => Boolean(equipment?.serviceIntervalMonths || equipment?.lastServiceOn))

  const lengthTitle = (value: number | undefined) => (value !== undefined && Number.isFinite(value) && value > 0 ? `${String(value).replace('.', ',')} m` : tx('Dĺžka bez zadania'))
  const makerRows = [
    { key: 'main', title: multiLength || lengthM ? lengthTitle(lengthM) : tx('Táto položka'), quantity: Number.isFinite(quantity) ? quantity : 0, makers: mainMakers },
    ...(multiLength ? extraLengths.map((row, i) => ({ key: `x${i}`, title: lengthTitle(row.lengthM), quantity: Number.isFinite(row.quantity) ? row.quantity : 0, makers: row.makers ?? [] })) : []),
  ]
  const makersInvalid = kind === 'cable' && makerMode === 'split' && makerRows.some(makersOver)

  const save = useMutation({
    mutationFn: async (values: EquipmentFormValues) => {
      const colorEdit = values.kind === 'cable' && values.lengthM !== undefined ? colorEdits[values.lengthM] : undefined
      if (colorEdit) await saveCableColor(companyId, { lengthM: values.lengthM!, cableType: resolveCableType(colors, values.connector), ...colorEdit })
      const isCable = values.kind === 'cable'
      const id = await saveEquipment({
        companyId,
        id: equipment?.id ?? null,
        values: isCable
          ? {
              ...values,
              // Nový kábel s dĺžkou: aj prvá dĺžka má dĺžku v názve („XLR 5 m“), rovnako ako ďalšie dĺžky.
              name: multiLength && values.lengthM ? cableName(cableBaseName(values.name), values.lengthM) : values.name,
              makers: makersToSave(makerMode, oneMaker, values.quantity, values.makers ?? []),
              boughtReady: makerMode === 'bought',
            }
          : values,
        categories,
        locations,
        addresses: canAddresses,
      })
      // Model mimo spoločného katalógu ide ako návrh na overenie (chyba návrhu uloženie techniky nezastaví).
      if (CATALOG_KINDS.includes(values.kind) && values.manufacturer.trim() && !findCatalogEntry(catalog, values.kind, values.manufacturer, values.model)) {
        await submitCatalogEntry(companyId, { kind: values.kind, manufacturer: values.manufacturer, model: values.model, name: values.name, attributes: attributesFor(values) }).catch(() => {})
      }
      const known = CATALOG_KINDS.includes(values.kind) && values.manufacturer.trim() ? findCatalogEntry(catalog, values.kind, values.manufacturer, values.model) : undefined
      if (known) {
        const changes = catalogChanges(known, attributesFor(values))
        if (Object.keys(changes).length > 0) await submitCatalogFeedback(companyId, known.id, 'correction', changes).catch(() => {})
        else if (confirmCatalog && !known.verified) await submitCatalogFeedback(companyId, known.id, 'confirm').catch(() => {})
      }
      // Duplikát dostane vlastnú kópiu fotky vzoru.
      if (!equipment && copyFrom?.photoPath) await copyEquipmentPhoto(companyId, id, copyFrom.photoPath).catch(() => {})
      // „Upraviť všetky naraz“: spoločné údaje aj do ostatných častí rozdelenej techniky.
      if (equipment && groupIds.length > 1) await syncEquipmentGroup(companyId, id, groupIds)
      // Nový kábel: každá ďalšia dĺžka je samostatná položka s rovnakým konektorom a kategóriou (a svojimi výrobcami).
      if (!equipment && values.kind === 'cable' && (values.cableType ?? 'cable') === 'cable') {
        const base = cableBaseName(values.name)
        const known = [...categories]
        for (const extra of extraLengths.filter((row) => row.lengthM > 0 && row.quantity > 0)) {
          const makers = makersToSave(makerMode, oneMaker, extra.quantity, extra.makers ?? [])
          await saveEquipment({ companyId, id: null, values: { ...values, name: cableName(base, extra.lengthM), lengthM: extra.lengthM, quantity: extra.quantity, makers, boughtReady: makerMode === 'bought' }, categories: known, locations, addresses: canAddresses })
        }
      }
      return id
    },
    onSuccess: async (id) => {
      // Uloženie mohlo založiť novú kategóriu či umiestnenie, preto celý strom firmy.
      await queryClient.invalidateQueries({ queryKey: ['company', companyId] })
      navigate(equipment && groupIds.length > 1 ? `/equipment/group?ids=${groupIds.join(',')}` : `/equipment/${id}`, { replace: true })
    },
    onError: (error: { code?: string; message?: string }) => {
      if (error.code === '23505' && error.message?.includes('inventory_number')) {
        setError('inventoryNumber', { message: tx('Toto inventárne číslo už má iná technika') }, { shouldFocus: true })
      }
    },
  })

  return (
    <FormProvider {...methods}>
    <form onSubmit={handleSubmit((values) => save.mutate(values))} noValidate className="flex flex-col gap-4">
      {!equipment && copyFrom && (
        <p role="status" className="rounded-xl border border-accent/40 bg-accent/10 p-4 text-sm">
          <strong>{tx('Kópia „')}{copyFrom.name}“.</strong>{' '}{tx('Upravte, čo treba, a uložte – vznikne nová technika (aj s fotkou). Sériové a inventárne číslo, MAC, IP, case a čísla kusov sa nekopírujú.')}</p>
      )}
      {equipment && groupIds.length > 1 && equipment.kind === 'cable' && (
        <p role="status" className="rounded-xl border border-accent/40 bg-accent/10 p-4 text-sm">
          <strong>{tx('Úprava všetkých')}{' '}{groupIds.length}{' '}{tx('dĺžok naraz.')}</strong>{' '}{tx('Fotka, výrobca, konektor, kategória, poznámka a ďalšie spoločné údaje sa po uložení prenesú do všetkých dĺžok. Názov s dĺžkou, dĺžka, kto kábel vyrobil, cena, počet kusov, case a stav ostanú pri každej dĺžke vlastné. Ak tu zmeníte názov, ostatné dĺžky dostanú nový názov so svojou dĺžkou.')}</p>
      )}
      {equipment && groupIds.length > 1 && equipment.kind !== 'cable' && (
        <p role="status" className="rounded-xl border border-accent/40 bg-accent/10 p-4 text-sm">
          <strong>{tx('Úprava všetkých')}{' '}{groupIds.length}{' '}{tx('častí naraz.')}</strong>{' '}{tx('Názov, výrobca, model, kategória, parametre, poznámka, fotka a ďalšie spoločné údaje sa po uložení prenesú do všetkých. Počet kusov, čísla kusov, case, sériové a inventárne čísla a stav ostanú pri každej časti vlastné.')}</p>
      )}
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <SelectField
          label={tx('Druh')}
          error={errors.kind?.message}
          {...register('kind', {
            // Sada káblov a kapsule majú vlastné formuláre.
            onChange: (event: { target: { value: string } }) => {
              if (event.target.value === 'capsule') navigate('/equipment/capsules?new=1')
            },
          })}
        >
          {EQUIPMENT_KINDS.map((value) => (
            <option key={value} value={value}>
              {tx(KIND_LABELS[value])}
            </option>
          ))}
          {!equipment && (
            <optgroup label={tx('Iný formulár')}>
              <option value="capsule">{tx('Kapsula k mikrofónu')}</option>
            </optgroup>
          )}
        </SelectField>
        <Field label={tx('Názov *')} autoFocus={!equipment} error={errors.name?.message} {...register('name')} />
      </div>

      {/* Výrobca a model hneď pod druhom: model zo spoločnej databázy doplní údaje nižšie. */}
      <div className="grid gap-4 sm:grid-cols-2">
        {lighting && <GdtfImport onFixture={applyGdtf} />}
        {useCatalogPicker ? (
          <CatalogPicker
            key={`${kind}-${pickerKey}`}
            kind={kind}
            catalog={catalog}
            manufacturer={manufacturerValue}
            model={modelValue}
            manufacturerError={errors.manufacturer?.message}
            modelError={errors.model?.message}
            onManufacturer={(value) => setValue('manufacturer', value, { shouldDirty: true })}
            onModel={(value) => setValue('model', value, { shouldDirty: true })}
            onPick={applyCatalog}
            name={nameValue ?? ''}
          />
        ) : (
        <Field
          label={kind === 'stage' ? tx('Výrobca / značka') : tx('Výrobca')}
          list={kind === 'stage' ? stageBrandList : undefined}
          placeholder={kind === 'stage' ? tx('napr. Nivtec originál') : undefined}
          error={errors.manufacturer?.message}
          {...register('manufacturer')}
        />
        )}
        {!useCatalogPicker && <Field label={tx('Model')} error={errors.model?.message} {...register('model')} />}
        {catalogEntry && (
          <div className="flex flex-col gap-1 rounded-lg border bg-muted/40 p-2 text-sm sm:col-span-2">
            {!catalogEntry.verified && (
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-0.5 size-4" checked={confirmCatalog} onChange={(event) => setConfirmCatalog(event.target.checked)} />
                <span>{tx('Údaje z databázy techniky sú podľa mňa správne')}<span className="block text-xs text-muted-foreground">{tx('Pošle sa vývojárovi, ktorý ich overí pre všetkých.')}</span></span>
              </label>
            )}
            <p className="text-xs text-muted-foreground">{tx('Ak údaje z databázy zmeníte alebo doplníte, zmena sa po uložení pošle vývojárovi na kontrolu.')}</p>
          </div>
        )}
        {kind === 'stage' && (
          <datalist id={stageBrandList}>
            <option value="Nivtec originál" />
            <option value="Nivtec kompatibilné" />
            <option value="Bütec" />
            <option value="Litec" />
          </datalist>
        )}
      </div>

      {kind === 'cable' && (
        <Group title={tx('Kábel')}>
          <SelectField label={tx('Typ')} {...register('cableType')}>
            <option value="cable">{tx('Kábel')}</option>
            <option value="adapter">{tx('Redukcia')}</option>
            <option value="di">{tx('DI box')}</option>
          </SelectField>
          {cableType === 'di' && (
            <SelectField label={tx('DI box')} {...register('powered')}>
              <option value="">—</option>
              <option value="active">{tx('Aktívny')}</option>
              <option value="passive">{tx('Pasívny')}</option>
            </SelectField>
          )}
          <Field
            label={tx('Konektor / typ')}
            list={connectorListId}
            placeholder={tx('napr. XLR alebo powerCON napájací')}
            autoComplete="off"
            error={errors.connector?.message}
            {...register('connector')}
          />
          <datalist id={connectorListId}>
            {COMMON_CONNECTORS.map((connector) => (
              <option key={connector} value={connector} />
            ))}
          </datalist>
          {/* Variant toho istého typu (stereo, silent jack…): na hárku ostane v stĺpci typu, ale označený. */}
          <Field
            label={tx('Variant (nepovinné)')}
            list={`${connectorListId}-variant`}
            placeholder={tx('napr. stereo, silent – prázdne = obyčajný')}
            autoComplete="off"
            maxLength={40}
            error={errors.cableVariant?.message}
            {...register('cableVariant')}
          />
          <datalist id={`${connectorListId}-variant`}>
            {CABLE_VARIANTS.map((variant) => (
              <option key={variant} value={variant} />
            ))}
          </datalist>
          {multiLength ? (
            // Nový kábel: jeden zoznam dĺžok – prvý riadok je táto položka, každý ďalší samostatná položka.
            <div className="sm:col-span-2">
              <div className="mb-1 grid grid-cols-[1fr_6rem_2.5rem] gap-2 text-sm font-medium">
                <span>{tx('Dĺžka (m)')}</span>
                <span>{tx('Kusov')}</span>
                <span />
              </div>
              <ul className="flex flex-col gap-2">
                <li className="grid grid-cols-[1fr_6rem_2.5rem] items-start gap-2">
                  <Field label={tx('Dĺžka (m)')} hideLabel type="number" inputMode="decimal" min={0} step="0.1" placeholder={tx('napr. 5')} error={errors.lengthM?.message} {...register('lengthM', asOptionalNumber)} />
                  <Field label={tx('Kusov')} hideLabel type="number" inputMode="numeric" min={0} step={1} error={errors.quantity?.message} {...register('quantity', { valueAsNumber: true })} />
                  <span />
                </li>
                {extraLengths.map((row, index) => (
                  <li key={index} className="grid grid-cols-[1fr_6rem_2.5rem] items-start gap-2">
                    <Field
                      label={tf('Dĺžka (m) – riadok {0}', index + 2)}
                      hideLabel
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.1"
                      placeholder={tx('napr. 10')}
                      value={Number.isNaN(row.lengthM) ? '' : row.lengthM}
                      onChange={(e) => setExtraLengths(extraLengths.map((item, i) => (i === index ? { ...item, lengthM: e.target.valueAsNumber } : item)))}
                    />
                    <Field
                      label={tf('Kusov – riadok {0}', index + 2)}
                      hideLabel
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={Number.isNaN(row.quantity) ? '' : row.quantity}
                      onChange={(e) => setExtraLengths(extraLengths.map((item, i) => (i === index ? { ...item, quantity: e.target.valueAsNumber } : item)))}
                    />
                    <Button variant="ghost" className="h-11 px-0" aria-label={tf('Odobrať dĺžku {0}', index + 2)} onClick={() => setExtraLengths(extraLengths.filter((_, i) => i !== index))}>
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </li>
                ))}
              </ul>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => setExtraLengths([...extraLengths, { lengthM: Number.NaN, quantity: 1 }])}>
                <Plus className="size-4" aria-hidden />{tx('Pridať dĺžku')}</Button>
              {extraLengths.length > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">{tx('Každá dĺžka sa uloží ako samostatná položka, napr. „XLR kábel 5 m“, „XLR kábel 10 m“.')}</p>
              )}
            </div>
          ) : (
            <Field
              label={tx('Dĺžka (m)')}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.1"
              error={errors.lengthM?.message}
              {...register('lengthM', asOptionalNumber)}
            />
          )}
          <div className="sm:col-span-2">
            <LengthColorField
              lengthM={lengthM}
              connector={connectorValue}
              existing={colors}
              edit={lengthM === undefined ? undefined : colorEdits[lengthM]}
              onEdit={(edit) => lengthM !== undefined && setColorEdits((current) => ({ ...current, [lengthM]: edit }))}
              canEdit={canEditColors}
            />
          </div>
          <CableMakersField
            companyId={companyId}
            mode={makerMode}
            onMode={setMakerMode}
            oneName={oneMaker}
            onOneName={setOneMaker}
            rows={makerRows}
            onRow={(key, makers) =>
              key === 'main'
                ? setValue('makers', makers, { shouldDirty: true })
                : setExtraLengths(extraLengths.map((item, i) => (`x${i}` === key ? { ...item, makers } : item)))
            }
          />
        </Group>
      )}

      {kind === 'truss' && (
        <Group title={tx('Hliník / truss')}>
          <SelectField label={tx('Typ')} error={errors.trussType?.message} {...register('trussType')}>
            <option value="">{tx('— nezadané —')}</option>
            {TRUSS_TYPES.map((type) => (
              <option key={type} value={type}>
                {tx(TRUSS_TYPE_LABELS[type])}
              </option>
            ))}
          </SelectField>
          {trussType?.startsWith('point') && (
            <SelectField label={tx('Tvar')} {...register('trussShape')}>
              <option value="">{tx('— nezadané —')}</option>
              {TRUSS_SHAPES.map((shape) => (
                <option key={shape} value={shape}>
                  {tx(TRUSS_SHAPE_LABELS[shape])}
                </option>
              ))}
            </SelectField>
          )}
          {isTrussSection(trussType) && (
            <Field
              label={tx('Dĺžka dielu (m)')}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.5"
              error={errors.lengthM?.message}
              {...register('lengthM', asOptionalNumber)}
            />
          )}
        </Group>
      )}

      {kind === 'it' && (
        <Group title={tx('IT')}>
          <SelectField
            label={tx('Typ')}
            {...register('itType', {
              // Program / licencia je podkategória IT s vlastným formulárom (počet inštalácií, kľúč, platnosť).
              onChange: (event) => {
                if (event.target.value === LICENSES) navigate(`/equipment?it=${LICENSES}&add=license`)
              },
            })}
          >
            <option value="">{tx('— nezadané —')}</option>
            {IT_TYPES.map((type) => (
              <option key={type} value={type}>
                {tx(IT_TYPE_LABELS[type])}
              </option>
            ))}
            {!equipment && <option value={LICENSES}>{tx('Program / licencia')}</option>}
          </SelectField>
        </Group>
      )}

      {kind === 'appliance' && (
        <Group title={tx('Spotrebič')}>
          <SelectField label={tx('Typ')} {...register('applianceType')}>
            <option value="">{tx('— nezadané —')}</option>
            {APPLIANCE_TYPES.map((type) => (
              <option key={type} value={type}>
                {tx(APPLIANCE_TYPE_LABELS[type])}
              </option>
            ))}
          </SelectField>
          <Field label={tx('Príkon (W)')} type="number" inputMode="decimal" min={0} error={errors.powerW?.message} {...register('powerW', asOptionalNumber)} />
        </Group>
      )}

      {kind === 'stage' && (
        <Group title={tx('Pódium')}>
          <SelectField label={tx('Typ')} {...register('stageType')}>
            <option value="">{tx('— nezadané —')}</option>
            {STAGE_TYPES.map((type) => (
              <option key={type} value={type}>
                {tx(STAGE_TYPE_LABELS[type])}
              </option>
            ))}
          </SelectField>
          {stageType === 'deck' && (
            <>
              <Field label={tx('Veľkosť')} placeholder={tx('napr. 2 × 1 m')} maxLength={40} {...register('stageSize')} />
            </>
          )}
        </Group>
      )}

      {lighting && <LightingFields />}

      {kind === 'dj' && (
        <Group title={tx('DJ technika')}>
          <SelectField label={tx('Typ')} error={errors.djType?.message} {...register('djType')}>
            <option value="">{tx('— nezadané —')}</option>
            {DJ_TYPES.map((type) => (
              <option key={type} value={type}>
                {tx(DJ_TYPE_LABELS[type])}
              </option>
            ))}
          </SelectField>
          <SelectField label={tx('Stav')} {...register('condition')}>
            <option value="">{tx('— nezadané —')}</option>
            {CONDITIONS.map((condition) => (
              <option key={condition} value={condition}>
                {tx(CONDITION_LABELS[condition])}
              </option>
            ))}
          </SelectField>
          <Field label={tx('Rok výroby')} type="number" inputMode="numeric" min={1950} max={2100} placeholder={tx('napr. 2021')} error={errors.madeYear?.message} {...register('madeYear', asOptionalNumber)} />
          <Field label={tx('Krajina výroby')} placeholder={tx('napr. Japonsko, Čína')} maxLength={60} {...register('madeIn')} />
          <Field label={tx('Farba')} placeholder={tx('napr. čierna, biela (limitovaná)')} maxLength={40} {...register('color')} />
        </Group>
      )}

      {audio && <AudioFields companyId={companyId} />}

      {/* Video: LED panely a procesory pre LED kalkulačku (staršie položky iného druhu si údaje nechajú). */}
      {(kind === 'video' || isLedPanel || isLedProcessor || isDisplay) && <VideoFields />}

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Pódium má vlastný typ (dosky, nohy…), všeobecná kategória by ho len zdvojovala. */}
        {/* Kategória len keď ju firma používa (alebo ju technika už má); nové sa zakladajú v Nastaveniach → Zoznamy. */}
        {kind !== 'stage' && (categories.length > 0 || Boolean(categoryText)) && (
          <Field
            label={tx('Kategória')}
            list={categoryListId}
            placeholder={tx('Vyberte alebo napíšte novú')}
            autoComplete="off"
            error={errors.category?.message}
            {...register('category')}
          />
        )}
        <datalist id={categoryListId}>
          {categories.map((category) => (
            <option key={category.id} value={category.name} />
          ))}
        </datalist>

        <Field
          label={tx('Umiestnenie')}
          list={locationListId}
          placeholder={tx('Vyberte alebo napíšte nové')}
          autoComplete="off"
          error={errors.location?.message}
          {...register('location')}
        />
        <datalist id={locationListId}>
          {locations.map((location) => (
            <option key={location.id} value={location.name} />
          ))}
        </datalist>

        <Field label={tx('Váha kusu (kg)')} type="number" inputMode="decimal" min={0} step="0.1" error={errors.weightKg?.message} {...register('weightKg', asOptionalNumber)} />
        {/* 19" rack (pre osadenie racku): výška v U, šírka, hĺbka a či potrebuje zadné uchytenie. Hliník, pódium,
            káble a spotrebný materiál do racku nepatria – ak už U majú vyplnené, polia ostanú, aby sa údaj nestratil. */}
        {(rackable || (rackU !== undefined && Number.isFinite(rackU))) && (
          <>
          <Field label={tx('Do racku – výška (U)')} type="number" inputMode="numeric" min={1} max={48} placeholder={tx('nie je do racku')} error={errors.rackU?.message} {...register('rackU', asOptionalNumber)} />
          {rackU !== undefined && Number.isFinite(rackU) && (
            <>
              <SelectField label={tx('Šírka v racku')} {...register('rackWidth')}>
                <option value="full">{tx('Celá šírka (19")')}</option>
                <option value="half">{tx('1/2 šírky')}</option>
                <option value="third">{tx('1/3 šírky')}</option>
              </SelectField>
              <label className="flex items-center gap-2 self-end pb-3 text-sm">
                <input type="checkbox" className="size-4" {...register('rearSupport')} />
                {tx('Potrebuje zadné uchytenie (ťažké, hlboké)')}
              </label>
            </>
          )}
          <Field label={tx('Hĺbka (mm)')} type="number" inputMode="numeric" min={1} max={2000} error={errors.depthMm?.message} {...register('depthMm', asOptionalNumber)} />
          </>
        )}
        {/* Aj keď sa nekupovalo v Thomanne – pri technike bude odkaz na produkt. */}
        <Field label={tx('Thomann – číslo artiklu')} autoComplete="off" placeholder={tx('napr. 123456')} error={errors.thomannCode?.message} {...register('thomannCode')} />
        {/* Pri evidencii po kusoch má každý kus svoje sériové a inventárne číslo (nižšie, Údaje po kusoch). */}
        {!simple && !trackUnits && !groupMode && (
          <div className="flex flex-col gap-1">
            <Field label={tx('Sériové číslo')} autoComplete="off" error={errors.serialNumber?.message} {...register('serialNumber')} />
            <SerialLabelButton onPick={(serial) => setValue('serialNumber', serial, { shouldDirty: true, shouldValidate: true })} />
          </div>
        )}
        {!groupMode && (
          <Field
            label={trackUnits ? tx('Inventárne číslo položky (spoločné, nepovinné)') : tx('Inventárne číslo')}
            autoComplete="off"
            error={errors.inventoryNumber?.message}
            {...register('inventoryNumber')}
          />
        )}
        {groupMode && (
          <div className="rounded-lg border bg-muted/40 p-3 text-sm sm:col-span-2">
            <p className="font-medium">{tx('Spolu')}{' '}{groupPieces}{' '}{tx('ks v')}{' '}{groupIds.length}{' '}{tx('častiach')}{groupUnits.length > 0 && ` (${formatUnitList(groupUnits)})`}
            </p>
            <p className="text-muted-foreground">{tx('Počet kusov, čísla kusov, sériové a inventárne čísla, stav a case sa menia pri každej časti zvlášť.')}</p>
          </div>
        )}
        {!multiLength && !groupMode && (
          <Field
            label={tx('Počet kusov')}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            error={errors.quantity?.message}
            {...register('quantity', { valueAsNumber: true })}
          />
        )}
        {/* Hranica „treba dokúpiť“ len pri spotrebnom materiáli (druh alebo kategória); vyplnená ostane viditeľná. */}
        {(consumable || (minQuantity !== undefined && Number.isFinite(minQuantity))) && (
          <Field
            label={tx('Upozorniť, keď ostane (ks)')}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            placeholder={tx('nevyplnené = nesledovať')}
            error={errors.minQuantity?.message}
            {...register('minQuantity', asOptionalNumber)}
          />
        )}
        <Field
          label={tx('Cena prenájmu za kus a deň (€)')}
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          placeholder={tx('nevyplnené = bez ceny')}
          error={errors.rentalPrice?.message}
          {...register('rentalPrice', asOptionalNumber)}
        />
        <label className={groupMode ? 'hidden' : 'flex cursor-pointer items-start gap-3 sm:col-span-2'}>
          <input type="checkbox" className="mt-0.5 size-5 shrink-0" {...register('trackUnits')} />
          <span>{tx('Evidovať každý kus zvlášť')}<span className="block text-sm text-muted-foreground">{tx('Kusy dostanú čísla #1, #2… a každý má vlastnú históriu servisu a výpožičiek (svetlá, repráky). Pri hákoch či gurtniach, kábloch či viazačoch nechajte vypnuté, tie sa rátajú len na počet.')}</span>
          </span>
        </label>
        {trackUnits && !groupMode && (
          <UnitDetailsFields
            control={control}
            register={register}
            errors={errors}
            unitIdsText={unitIdsText ?? ''}
            quantity={quantity}
            // DMX adresy kusov sa vo formulári nezadávajú – sú v detaile techniky („DMX adresy“ / „DMX všetkým“).
            dmxModes={null}
          />
        )}
        <SelectField label={tx('Stav')} className={groupMode ? 'hidden' : undefined} error={errors.status?.message} {...register('status')}>
          {EQUIPMENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {tx(STATUS_LABELS[status])}
            </option>
          ))}
        </SelectField>
      </div>
      {status === 'sold' && !groupMode && (
        <div className="grid gap-3 rounded-xl border bg-muted/30 p-3 sm:grid-cols-3">
          <p className="text-sm text-muted-foreground sm:col-span-3">{tx('Predaná technika ostane v Technike pod filtrom „Predaná“, ale nikde sa už neponúka.')}</p>
          <Field label={tx('Predané dňa')} type="date" error={errors.soldOn?.message} {...register('soldOn')} />
          <Field label={tx('Komu')} maxLength={160} placeholder={tx('meno alebo firma')} error={errors.soldTo?.message} {...register('soldTo')} />
          <Field label={tx('Za koľko (€)')} type="number" inputMode="decimal" min={0} step="0.01" error={errors.soldPrice?.message} {...register('soldPrice', asOptionalNumber)} />
        </div>
      )}
      {status === 'archived' && !groupMode && (
        <p className="rounded-xl border bg-violet-500/10 p-3 text-sm">{tx('Archívnu techniku vidno v Technike, ale na event alebo výpožičku ju môže pridať len CEO firmy.')}</p>
      )}
      <p className="-mt-2 text-sm text-muted-foreground">{tx('Pri evidencii po kusoch zadajte počet kusov a údaje každého kusu vyplníte priamo pod tým. Pri spotrebnom materiáli (kvapalina do hazera) nastavte, pri koľkých kusoch sa má objaviť v zozname „treba kúpiť“.')}</p>

      <OwnerSelect companyId={companyId} error={errors.owner?.message} {...register('owner')} />

      <SelectField label={tx('Case')} className={groupMode ? 'hidden' : undefined} error={errors.caseId?.message} {...register('caseId')}>
        <option value="">{tx('— nie je v žiadnom case —')}</option>
        {[...cases]
          .sort((a, b) => caseTitle(a).localeCompare(caseTitle(b), 'sk', { numeric: true }))
          .map((item) => (
            <option key={item.id} value={item.id}>
              {caseTitle(item)}
            </option>
          ))}
      </SelectField>
      {!caseValue && !groupMode && (
        <div className="-mt-2 flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4" {...register('inCover')} />{tx('Má vlastný obal (nie case) – napr. reprobox v obale')}</label>
          {inCover && <Field label={tx('Aký obal (nepovinné)')} placeholder={tx('napr. obal na top, poťah na sub')} maxLength={80} error={errors.coverNote?.message} {...register('coverNote')} />}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4" {...register('noCase')} />{tx('Nepatrí do case ani racku (nehlásiť ako „mimo case“)')}</label>
        </div>
      )}

      {/* IP a MAC len s oprávnením „Vidieť IP a MAC adresy“ (inak ich databáza ani nevráti). */}
      {!simple && canAddresses && (
        <>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="size-5" checked={showNetwork}
              onChange={(event) => {
                setShowNetwork(event.target.checked)
                if (!event.target.checked) {
                  setValue('macAddress', '')
                  setValue('ipAddress', '')
                  setValue('ipPrefix', undefined)
                  setValue('ipDhcp', false)
                }
              }} />{tx('Zariadenie je v sieti (má IP alebo MAC adresu)')}</label>
          {showNetwork && (
          <Group title={tx('Sieť')}>
            <div className="flex flex-col gap-1">
              <Field
                label={tx('MAC adresa')}
                placeholder="00:1A:2B:3C:4D:5E"
                autoComplete="off"
                autoCapitalize="characters"
                error={errors.macAddress?.message}
                {...register('macAddress')}
              />
              <MacLabelButton onPick={(mac) => setValue('macAddress', mac, { shouldDirty: true, shouldValidate: true })} />
            </div>
            <Field
              label={tx('IP adresa')}
              placeholder="192.168.1.10"
              inputMode="decimal"
              autoComplete="off"
              error={errors.ipAddress?.message}
              {...register('ipAddress')}
            />
            <Field
              label={tx('Prefix / maska')}
              placeholder="24 (= 255.255.255.0)"
              type="number"
              inputMode="numeric"
              min={1}
              max={32}
              error={errors.ipPrefix?.message}
              {...register('ipPrefix', asOptionalNumber)}
            />
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" className="size-4" {...register('ipDhcp')} />{tx('IP prideľuje DHCP (bez pevnej adresy – pole IP nechajte prázdne)')}</label>
          </Group>
          )}

          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="size-5" checked={showService}
              onChange={(event) => {
                setShowService(event.target.checked)
                if (!event.target.checked) {
                  setValue('serviceIntervalMonths', undefined)
                  setValue('lastServiceOn', '')
                }
              }} />{tx('Pravidelný servis')}</label>
          {showService && (
          <Group title={tx('Servis')}>
            <Field
              label={tx('Interval (mesiace)')}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              placeholder={tx('napr. 12')}
              error={errors.serviceIntervalMonths?.message}
              {...register('serviceIntervalMonths', asOptionalNumber)}
            />
            <Field label={tx('Posledný servis')} type="date" error={errors.lastServiceOn?.message} {...register('lastServiceOn')} />
          </Group>
          )}

          <Group title={tx('Prevádzkové hodiny (nepovinné)')}>
            <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
              <input type="checkbox" className="size-4" {...register('trackHours')} />{tx('Sledovať prevádzkové hodiny (zosilňovače, svetlá s počítadlom)')}</label>
            {trackHours && (
              <SelectField label={tx('Úroveň kontroly – ako často odčítať')} {...register('hoursPriority')}>
                {CHECK_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {tx(CHECK_LEVEL_LABELS[level])}
                    {levelDays(level, checkDays) !== null ? tf(' – každých {0} dní', levelDays(level, checkDays)) : tx(' – len zapisovať, nepripomínať')}
                  </option>
                ))}
              </SelectField>
            )}
            {trackHours && <HourCountersFields />}
            <p className="self-end text-sm text-muted-foreground">{tx('Stav počítadla zapíšete v detaile techniky, tam je aj graf. Dni pri úrovniach nastaví admin v Nastaveniach → Pripomienky.')}</p>
          </Group>
        </>
      )}

      <PurchaseLinksFields control={control} register={register} errors={errors} perUnit={Boolean(trackUnits)} />

      <TextareaField label={tx('Poznámka')} error={errors.note?.message} {...register('note')} />

      {save.isError && !errors.inventoryNumber && (
        <p role="alert" className="text-sm text-destructive">{tx('Uloženie zlyhalo.')}{' '}{errorDetail(save.error) || tx('Skontrolujte pripojenie a skúste to znova.')}
        </p>
      )}

      {makersInvalid && <p className="text-sm text-destructive">{tx('Pri niektorej dĺžke je výrobcov viac kusov, ako má kábel – opravte „Kto káble vyrobil“.')}</p>}
      <div className="flex gap-3">
        <Button type="submit" disabled={save.isPending || makersInvalid}>
          {save.isPending ? tx('Ukladám…') : tx('Uložiť')}
        </Button>
        <LinkButton to={cancelTo} variant="outline">{tx('Zrušiť')}</LinkButton>
      </div>
    </form>
    </FormProvider>
  )
}

export function EquipmentFormPage() {
  const { id } = useParams()
  const company = useCompany().active!
  const lookups = useEquipmentLookups(company.companyId)
  const cases = useCases(company.companyId)
  const colors = useQuery({ queryKey: cableColorKeys.list(company.companyId), queryFn: () => fetchCableColors(company.companyId) })
  const item = useQuery({
    queryKey: equipmentKeys.detail(company.companyId, id ?? ''),
    queryFn: () => fetchEquipment(company.companyId, id!),
    enabled: Boolean(id),
  })
  // /equipment/new?copy=<id> – duplikovanie: formulár novej techniky s údajmi vzoru.
  const search = useLocation().search
  const copyId = id ? null : new URLSearchParams(search).get('copy')
  const copy = useQuery({
    queryKey: equipmentKeys.detail(company.companyId, copyId ?? ''),
    queryFn: () => fetchEquipment(company.companyId, copyId!),
    enabled: Boolean(copyId),
  })

  const title = id ? tx('Úprava techniky') : copyId ? tx('Duplikovať techniku') : tx('Nová technika')
  let body
  if (!can(company, 'equipment.edit')) {
    body = <ErrorBlock message={tx('Na úpravu techniky nemáte oprávnenie.')} />
  } else if (lookups.isPending || cases.isPending || (id && item.isPending) || (copyId && copy.isPending)) {
    body = <LoadingBlock />
  } else if (lookups.isError || cases.isError || item.isError) {
    const failed = item.error ?? cases.error ?? lookups.error
    body = (
      <ErrorBlock
        message={tf('Údaje sa nepodarilo načítať{0}. {1}', item.isError ? ' (technika)' : cases.isError ? ' (cases)' : tx(' (kategórie / umiestnenia)'), errorDetail(failed))}
        onRetry={() => void Promise.all([item.refetch(), cases.refetch(), lookups.refetch()])}
      />
    )
  } else if (id && !item.data) {
    body = <ErrorBlock message={tx('Táto technika neexistuje alebo k nej nemáte prístup.')} />
  } else {
    body = (
      <EquipmentForm
        key={id ?? `new-${copyId ?? ''}`}
        companyId={company.companyId}
        equipment={item.data ?? null}
        copyFrom={copy.data ?? null}
        categories={lookups.categories}
        locations={lookups.locations}
        cases={cases.data}
        colors={colors.data ?? []}
        canEditColors={can(company, 'lookups.manage')}
      />
    )
  }

  return (
    <>
      <PageHeader title={title} />
      {body}
    </>
  )
}
