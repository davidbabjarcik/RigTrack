// Stĺpce tabuľky pre input list, výstupy a DMX patch: ako sa bunka zobrazí a čo z napísaného textu vznikne.
import { isGone, type Equipment } from '@/features/equipment/model'
import { tx } from '@/lib/i18n'
import type { DmxFields } from './dmx'
import { colorFrom, looksCondenser, matchEquipment, standFrom } from './ioTools'
import { CHANNEL_COLOR_LABELS, CHANNEL_COLORS, EMPTY_LINE, STAND_LABELS, STANDS, type PatchFields } from './model'
import { OUTPUT_KIND_LABELS, OUTPUT_KINDS, type OutputFields, type OutputKind } from './outputs'
import { checkFrom, intFrom, plain, type SheetColumn } from './sheet'
import { standFree, stockOf, type Stock } from './stock'

const names = (items: Equipment[]) => [...new Set(items.map((item) => item.name))].sort((a, b) => a.localeCompare(b, 'sk'))
const nameOf = (items: Equipment[], id: string | null) => (id ? (items.find((item) => item.id === id)?.name ?? '') : '')
/** Poznámka doplnená o text, ktorý sa nedal inam zapísať. */
const addNote = (note: string, extra: string) => (note.includes(extra) ? note : [extra, note].filter(Boolean).join(' · ').slice(0, 200))

// ------------------------------------------------------------------------- input list

/** Zvuková technika, ktorá môže stáť pri kanáli: mikrofóny, bezdrôtové systémy, DI boxy. */
export const micCandidates = (equipment: Equipment[]) =>
  equipment.filter((item) => !isGone(item.status) && (item.kind === 'audio' || item.attributes.cableType === 'di'))

/** Text bunky „Mikrofón / DI“: technika z firmy, inak napísaný text, inak druh zdroja. */
export function micValue(line: PatchFields, equipment: Equipment[]) {
  const own = nameOf(equipment, line.equipmentId) || line.micText
  if (own) return own
  if (line.source === 'di') return 'DI'
  if (line.source === 'port') return line.connector === 'xlr' ? 'XLR' : line.connector === 'jack' ? 'Jack' : 'Port'
  return line.source === 'wireless' ? tx('Bezdrôtový') : ''
}

export function setMic(line: PatchFields, text: string, equipment: Equipment[]): PatchFields {
  const value = text.trim()
  if (value === micValue(line, equipment)) return line
  const empty: PatchFields = { ...line, source: 'mic', equipmentId: null, capsuleId: null, connector: '', micText: '' }
  if (!value) return empty
  const item = matchEquipment(value, micCandidates(equipment))
  if (item) {
    const { audioType, cableType, micKind, micType } = item.attributes
    const source = cableType === 'di' || audioType === 'di' ? 'di' : audioType === 'wireless' || audioType === 'iem' || micKind === 'wireless' ? 'wireless' : 'mic'
    return { ...empty, source, equipmentId: item.id, phantom: line.phantom || micType === 'condenser' }
  }
  if (/^di( ?box)?$/i.test(value)) return { ...empty, source: 'di' }
  const connector = /^xlr\b/i.test(value) ? 'xlr' : /^jack\b/i.test(value) ? 'jack' : ''
  if (connector) return { ...empty, source: 'port', connector }
  return { ...empty, source: /\bdi\b/i.test(value) ? 'di' : 'mic', micText: value.slice(0, 80), phantom: line.phantom || looksCondenser(value) }
}

export function patchColumns(equipment: Equipment[], stock: Stock = stockOf(equipment)): SheetColumn<PatchFields>[] {
  return [
    {
      key: 'channel',
      label: tx('Kanál'),
      kind: 'text',
      numeric: true,
      className: 'min-w-12',
      aliases: ['kanal', 'ch', 'ch.', 'channel', 'kan', 'cislo', 'c.', '#', 'no', 'no.', 'input'],
      value: (row) => (row.channel ? String(row.channel) : ''),
      update: (row, text) => ({ ...row, channel: intFrom(text, 1, 512) ?? 0 }),
    },
    {
      key: 'name',
      label: tx('Čo ide na kanál'),
      kind: 'text',
      maxLength: 80,
      className: 'min-w-32',
      aliases: ['co ide na kanal', 'nazov', 'name', 'nastroj', 'instrument', 'source', 'co', 'zdroj nastroj', 'instrument / source'],
      value: (row) => row.name,
      update: (row, text) => ({ ...row, name: text.slice(0, 80) }),
    },
    {
      key: 'mic',
      label: tx('Mikrofón / DI'),
      kind: 'text',
      maxLength: 80,
      className: 'min-w-36',
      suggestions: names(micCandidates(equipment)),
      aliases: ['mikrofon / di', 'mikrofon/di', 'mikrofon', 'mic', 'mic/di', 'mic / di', 'mic/line', 'mic / line', 'di', 'microphone'],
      value: (row) => micValue(row, equipment),
      update: (row, text) => setMic(row, text, equipment),
    },
    {
      key: 'stand',
      label: tx('Stojan'),
      kind: 'select',
      className: 'min-w-36',
      aliases: ['stojan', 'stand'],
      options: [{ value: '', label: '—' }, ...STANDS.map((stand) => ({ value: stand, label: tx(STAND_LABELS[stand]) }))],
      blocked: { suffix: tx('žiadny voľný'), test: (value, others) => !standFree(value, others, stock) },
      value: (row) => row.stand,
      update: (row, text) => ({ ...row, stand: standFrom(text) }),
    },
    {
      key: 'phantom',
      label: '48 V',
      kind: 'check',
      className: 'min-w-10',
      aliases: ['48v', '48 v', '+48', '+48v', 'phantom', 'phantom 48 v'],
      value: (row) => (row.phantom ? '1' : ''),
      update: (row, text) => ({ ...row, phantom: checkFrom(text) }),
    },
    {
      key: 'stagebox',
      label: tx('Stagebox'),
      kind: 'text',
      maxLength: 40,
      className: 'min-w-16',
      aliases: ['stagebox', 'stage box', 'sb', 'box'],
      value: (row) => row.stagebox,
      update: (row, text) => ({ ...row, stagebox: text.slice(0, 40) }),
    },
    {
      key: 'stageboxInput',
      label: tx('Vstup'),
      kind: 'text',
      numeric: true,
      className: 'min-w-12',
      aliases: ['vstup', 'sb input', 'stagebox input', 'in', 'patch', 'sb ch'],
      value: (row) => (row.stageboxInput === null ? '' : String(row.stageboxInput)),
      update: (row, text) => ({ ...row, stageboxInput: intFrom(text, 1, 512) }),
    },
    {
      key: 'insert',
      label: tx('Insert'),
      kind: 'text',
      maxLength: 60,
      className: 'min-w-16',
      aliases: ['insert', 'inserts', 'ins'],
      value: (row) => row.insertNote,
      update: (row, text) => ({ ...row, insertNote: text.slice(0, 60) }),
    },
    {
      key: 'color',
      label: tx('Farba'),
      kind: 'select',
      className: 'min-w-28',
      aliases: ['farba', 'color', 'colour', 'farba na pulte'],
      options: [{ value: '', label: '—' }, ...CHANNEL_COLORS.map((color) => ({ value: color, label: tx(CHANNEL_COLOR_LABELS[color]) }))],
      value: (row) => row.color,
      update: (row, text) => ({ ...row, color: colorFrom(text) }),
    },
    {
      key: 'note',
      label: tx('Poznámka'),
      kind: 'text',
      maxLength: 200,
      className: 'min-w-28',
      aliases: ['poznamka', 'pozn', 'pozn.', 'note', 'notes', 'comment', 'comments'],
      value: (row) => row.note,
      update: (row, text) => ({ ...row, note: text.slice(0, 200) }),
    },
  ]
}

export const emptyPatchRow = (row: PatchFields) =>
  !row.name && !row.micText && !row.equipmentId && !row.note && !row.insertNote && !row.stand && !row.color && !row.phantom && row.source === 'mic'

/** Ďalší riadok pod daným: o kanál a vstup vyššie na tom istom stageboxe. */
export const nextPatchRow = (previous: PatchFields | undefined): PatchFields =>
  previous
    ? { ...EMPTY_LINE, channel: Math.min(512, (previous.channel || 0) + 1), stagebox: previous.stagebox, stageboxInput: previous.stageboxInput ? Math.min(512, previous.stageboxInput + 1) : null }
    : { ...EMPTY_LINE, stagebox: 'SB1', stageboxInput: 1 }

/** Riadok vytvorený vkladaním – stagebox a vstup sa nevymýšľajú. */
export const pastedPatchRow = (previous: PatchFields | undefined): PatchFields => ({ ...EMPTY_LINE, channel: previous ? Math.min(512, (previous.channel || 0) + 1) : 1 })

// ------------------------------------------------------------------------- výstupy

const EMPTY_OUTPUT: OutputFields = { number: 1, name: '', kind: 'wedge', mix: '', destination: '', equipmentId: null, stereo: false, note: '' }

const KIND_ALIASES: Record<string, OutputKind> = {
  wedge: 'wedge', monitor: 'wedge', mon: 'wedge', iem: 'iem', 'in ear': 'iem', 'in-ear': 'iem', sidefill: 'sidefill', 'side fill': 'sidefill',
  pa: 'pa', main: 'pa', 'l/r': 'pa', sub: 'sub', subs: 'sub', delay: 'delay', fill: 'fill', frontfill: 'fill', 'front fill': 'fill',
  rec: 'rec', record: 'rec', nahravanie: 'rec', fx: 'fx', efekt: 'fx', ine: 'other', other: 'other',
}

export function kindFrom(text: string, current: OutputKind): OutputKind {
  const value = plain(text)
  if (!value) return current
  return OUTPUT_KINDS.find((kind) => kind === value || plain(OUTPUT_KIND_LABELS[kind]) === value) ?? KIND_ALIASES[value] ?? 'other'
}

export function outputColumns(equipment: Equipment[]): SheetColumn<OutputFields>[] {
  const audio = equipment.filter((item) => item.kind === 'audio' && !isGone(item.status))
  return [
    {
      key: 'number',
      label: tx('Výstup'),
      kind: 'text',
      numeric: true,
      className: 'min-w-14',
      aliases: ['vystup', 'output', 'out', '#', 'no', 'cislo'],
      value: (row) => (row.number ? String(row.number) : ''),
      update: (row, text) => ({ ...row, number: intFrom(text, 1, 128) ?? 0 }),
    },
    {
      key: 'name',
      label: tx('Názov'),
      kind: 'text',
      maxLength: 80,
      className: 'min-w-36',
      aliases: ['nazov', 'name', 'co', 'description'],
      value: (row) => row.name,
      update: (row, text) => ({ ...row, name: text.slice(0, 80) }),
    },
    {
      key: 'kind',
      label: tx('Druh'),
      kind: 'select',
      className: 'min-w-40',
      aliases: ['druh', 'typ', 'type', 'kind'],
      options: OUTPUT_KINDS.map((kind) => ({ value: kind, label: tx(OUTPUT_KIND_LABELS[kind]) })),
      value: (row) => row.kind,
      update: (row, text) => ({ ...row, kind: kindFrom(text, row.kind) }),
    },
    {
      key: 'mix',
      label: tx('Mix / bus'),
      kind: 'text',
      maxLength: 40,
      className: 'min-w-24',
      aliases: ['mix', 'bus', 'mix / bus', 'mix/bus', 'aux'],
      value: (row) => row.mix,
      update: (row, text) => ({ ...row, mix: text.slice(0, 40) }),
    },
    {
      key: 'destination',
      label: tx('Cieľ'),
      kind: 'text',
      maxLength: 60,
      className: 'min-w-28',
      aliases: ['ciel', 'destination', 'dest', 'patch', 'vystup stageboxu'],
      value: (row) => row.destination,
      update: (row, text) => ({ ...row, destination: text.slice(0, 60) }),
    },
    {
      key: 'equipment',
      label: tx('Technika'),
      kind: 'text',
      className: 'min-w-36',
      late: true,
      suggestions: names(audio),
      aliases: ['technika', 'equipment', 'repro', 'speaker', 'device'],
      value: (row) => nameOf(equipment, row.equipmentId),
      update: (row, text) => {
        const value = text.trim()
        if (value === nameOf(equipment, row.equipmentId)) return row
        const item = value ? matchEquipment(value, audio) : undefined
        return { ...row, equipmentId: item?.id ?? null, note: value && !item ? addNote(row.note, value) : row.note }
      },
    },
    {
      key: 'stereo',
      label: tx('Stereo'),
      kind: 'check',
      className: 'min-w-10',
      aliases: ['stereo'],
      value: (row) => (row.stereo ? '1' : ''),
      update: (row, text) => ({ ...row, stereo: checkFrom(text) }),
    },
    {
      key: 'note',
      label: tx('Poznámka'),
      kind: 'text',
      maxLength: 200,
      className: 'min-w-32',
      aliases: ['poznamka', 'pozn', 'note', 'notes', 'comment'],
      value: (row) => row.note,
      update: (row, text) => ({ ...row, note: text.slice(0, 200) }),
    },
  ]
}

export const emptyOutputRow = (row: OutputFields) => !row.name && !row.mix && !row.destination && !row.equipmentId && !row.note && !row.stereo

export const nextOutputRow = (previous: OutputFields | undefined): OutputFields =>
  previous ? { ...EMPTY_OUTPUT, number: Math.min(128, (previous.number || 0) + 1), kind: previous.kind } : { ...EMPTY_OUTPUT }

// ------------------------------------------------------------------------- DMX patch

const EMPTY_DMX_ROW: DmxFields = { universe: '1', address: null, channels: 1, name: '', equipmentId: null, unit: null, mode: '', note: '' }

/** Adresa „17“ alebo aj s linkou „1.017“ / „2/17“ (tak ju vypisujú pulty). */
export function setAddress(row: DmxFields, text: string): DmxFields {
  const combined = /^\s*([^\s./]+)\s*[./]\s*(\d{1,3})\s*$/.exec(text)
  if (combined) return { ...row, universe: combined[1].slice(0, 20), address: intFrom(combined[2], 1, 512) }
  return { ...row, address: intFrom(text, 1, 512) }
}

const modeName = (mode: { name?: string; channels: number }) => mode.name || `${mode.channels} ch`

export function dmxColumns(lights: Equipment[]): SheetColumn<DmxFields>[] {
  const modesOf = (id: string | null) => lights.find((light) => light.id === id)?.attributes.dmxModes ?? []
  return [
    {
      key: 'universe',
      label: tx('Linka'),
      kind: 'text',
      maxLength: 20,
      className: 'min-w-14',
      aliases: ['linka', 'universe', 'univ', 'univ.', 'u', 'dmx universe', 'line'],
      value: (row) => row.universe,
      update: (row, text) => ({ ...row, universe: text.slice(0, 20) }),
    },
    {
      key: 'address',
      label: tx('Adresa'),
      kind: 'text',
      numeric: true,
      className: 'min-w-16',
      aliases: ['adresa', 'address', 'addr', 'addr.', 'dmx', 'dmx adresa', 'dmx address', 'start address'],
      value: (row) => (row.address === null ? '' : String(row.address)),
      update: setAddress,
    },
    {
      key: 'name',
      label: tx('Názov'),
      kind: 'text',
      maxLength: 80,
      className: 'min-w-32',
      aliases: ['nazov', 'name', 'fixture name', 'label'],
      value: (row) => row.name,
      update: (row, text) => ({ ...row, name: text.slice(0, 80) }),
    },
    {
      key: 'light',
      label: tx('Svetlo'),
      kind: 'text',
      className: 'min-w-40',
      late: true,
      suggestions: names(lights),
      aliases: ['svetlo', 'fixture', 'fixture type', 'type', 'typ', 'model', 'profile'],
      value: (row) => nameOf(lights, row.equipmentId),
      update: (row, text) => {
        const value = text.trim()
        if (value === nameOf(lights, row.equipmentId)) return row
        if (!value) return { ...row, equipmentId: null }
        const light = matchEquipment(value, lights)
        if (!light) return { ...row, equipmentId: null, note: addNote(row.note, value) }
        const modes = light.attributes.dmxModes ?? []
        const mode = !row.mode && modes.length === 1 ? modes[0] : undefined
        return { ...row, equipmentId: light.id, name: row.name || light.name, ...(mode ? { mode: modeName(mode), channels: mode.channels } : {}) }
      },
    },
    {
      key: 'mode',
      label: tx('Mód'),
      kind: 'text',
      maxLength: 40,
      className: 'min-w-28',
      aliases: ['mod', 'mode', 'dmx mode'],
      value: (row) => row.mode,
      update: (row, text) => {
        const mode = modesOf(row.equipmentId).find((item) => plain(modeName(item)) === plain(text))
        return mode ? { ...row, mode: modeName(mode), channels: mode.channels } : { ...row, mode: text.slice(0, 40) }
      },
    },
    {
      key: 'channels',
      label: tx('Kanálov'),
      kind: 'text',
      numeric: true,
      className: 'min-w-16',
      aliases: ['kanalov', 'pocet kanalov', 'channels', 'ch', 'ch count', 'channel count', 'footprint'],
      value: (row) => (row.channels ? String(row.channels) : ''),
      update: (row, text) => ({ ...row, channels: intFrom(text, 1, 512) ?? 1 }),
    },
    {
      key: 'unit',
      label: tx('Kus (#)'),
      kind: 'text',
      numeric: true,
      className: 'min-w-14',
      aliases: ['kus', 'kus (#)', 'unit', 'unit number'],
      value: (row) => (row.unit === null ? '' : String(row.unit)),
      update: (row, text) => ({ ...row, unit: intFrom(text, 1, 100000) }),
    },
    {
      key: 'note',
      label: tx('Poznámka'),
      kind: 'text',
      maxLength: 200,
      className: 'min-w-32',
      aliases: ['poznamka', 'pozn', 'note', 'notes', 'comment'],
      value: (row) => row.note,
      update: (row, text) => ({ ...row, note: text.slice(0, 200) }),
    },
  ]
}

export const emptyDmxRow = (row: DmxFields) => !row.name && !row.equipmentId && !row.note && !row.mode && row.address === null && row.unit === null

/** Ďalšie svetlo za posledným: tá istá linka, svetlo a mód, číslo v názve o jedno vyššie, adresa hneď za predošlým. */
export const nextDmxRow = (previous: DmxFields | undefined): DmxFields => {
  if (!previous) return { ...EMPTY_DMX_ROW }
  const address = previous.address === null ? null : previous.address + previous.channels
  const numbered = /^(.*?)(\d+)$/.exec(previous.name)
  return {
    ...previous,
    name: numbered ? `${numbered[1]}${Number(numbered[2]) + 1}` : '',
    address: address !== null && address <= 512 ? address : null,
    unit: previous.unit === null ? null : previous.unit + 1,
    note: '',
  }
}

export const pastedDmxRow = (previous: DmxFields | undefined): DmxFields => ({ ...EMPTY_DMX_ROW, universe: previous?.universe ?? '1' })
