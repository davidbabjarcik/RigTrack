import { describe, expect, it } from 'vitest'
import type { Equipment } from '@/features/equipment/model'
import { applyPaste, checkFrom, fillTo, headerColumns, parseTsv, sheetChanges, type SheetRow } from './sheet'
import { dmxColumns, emptyDmxRow, emptyPatchRow, nextDmxRow, nextOutputRow, nextPatchRow, outputColumns, pastedDmxRow, pastedPatchRow, patchColumns, setAddress } from './sheetColumns'
import { EMPTY_LINE, type PatchFields } from './model'
import type { DmxFields } from './dmx'
import type { OutputFields } from './outputs'

const item = (id: string, name: string, attributes: Equipment['attributes'] = {}, kind: Equipment['kind'] = 'audio') =>
  ({ id, name, manufacturer: '', model: '', kind, status: 'ok', quantity: 4, trackUnits: false, unitIds: [], attributes }) as unknown as Equipment

const gear = [
  item('sm58', 'Shure SM58', { audioType: 'microphone' }),
  item('sm58b', 'Shure SM58 Beta switch', { audioType: 'microphone' }),
  item('km184', 'Neumann KM184', { audioType: 'microphone', micType: 'condenser' }),
  item('di', 'Radial J48', { audioType: 'di' }),
  item('iem', 'Sennheiser EW IEM', { audioType: 'iem' }),
]

let key = 0
const newKey = () => `n${++key}`
const rows = (...lines: Partial<PatchFields>[]): SheetRow<PatchFields>[] => lines.map((line, index) => ({ key: `r${index}`, id: `r${index}`, data: { ...EMPTY_LINE, channel: index + 1, ...line } }))

describe('tabuľka input listu', () => {
  it('rozbor buniek z Excelu vrátane úvodzoviek okolo viacriadkovej bunky', () => {
    expect(parseTsv('1\tKick\r\n2\tSnare\r\n')).toEqual([['1', 'Kick'], ['2', 'Snare']])
    expect(parseTsv('"Spev\nhlavný"\tSM58\n\tx')).toEqual([['Spev hlavný', 'SM58'], ['', 'x']])
    expect(parseTsv('"Lead" vocal\t12" box')).toEqual([['"Lead" vocal', '12" box']])
    expect(parseTsv('')).toEqual([])
  })

  it('nadpisy z cudzej tabuľky sa rozpoznajú bez diakritiky; jediný náhodný názov nestačí', () => {
    const columns = patchColumns(gear)
    expect(headerColumns(['CH', 'Instrument', 'Mic/DI', 'Stand', '48V', 'Farba', 'Niečo'], columns)?.map((index) => (index === null ? null : columns[index].key))).toEqual(['channel', 'name', 'mic', 'stand', 'phantom', 'color', null])
    expect(headerColumns(['1', 'Kick', 'Insert'], columns)).toBeNull()
    expect(headerColumns(['Instrument'], columns)).toEqual([1])
  })

  it('vloženie s nadpismi: mikrofón z techniky, mimo techniky textom, DI, port a phantom', () => {
    const matrix = parseTsv('Ch\tInstrument\tMic\tStand\tPhantom\tColor\n1\tKick\tBeta 91A\tshort\t\tred\n2\tSnare\tsm58\tboom\t\t\n3\tOH\tKM184\ttall\t48V\t\n4\tBass\tDI\t\t\t\n5\tKeys\tJack\t\t\t\n6\tAcoustic\tradial\t\t\t')
    const result = applyPaste(rows({ name: 'staré' }), patchColumns(gear), { row: 0, col: 0 }, matrix, pastedPatchRow, newKey)
    expect(result.map(({ data }) => [data.channel, data.name, data.source, data.equipmentId, data.micText, data.stand, data.phantom, data.color, data.connector])).toEqual([
      [1, 'Kick', 'mic', null, 'Beta 91A', 'short', false, 'red', ''],
      [2, 'Snare', 'mic', 'sm58', '', 'tall', false, '', ''],
      [3, 'OH', 'mic', 'km184', '', 'tall', true, '', ''],
      [4, 'Bass', 'di', null, '', '', false, '', ''],
      [5, 'Keys', 'port', null, '', '', false, '', 'jack'],
      [6, 'Acoustic', 'di', 'di', '', '', false, '', ''],
    ])
    // Prvý riadok bol v databáze, ostatné sú nové.
    expect(result.map((row) => row.id)).toEqual(['r0', null, null, null, null, null])
  })

  it('vloženie bez nadpisov ide od kliknutého políčka a čísluje ďalšie kanály; stagebox nevymýšľa', () => {
    const result = applyPaste(rows({ name: 'A', stagebox: 'SB1', stageboxInput: 1 }), patchColumns(gear), { row: 0, col: 1 }, parseTsv('Kick\tsm58\nSnare\tKM184'), pastedPatchRow, newKey)
    expect(result.map(({ data }) => [data.channel, data.name, data.equipmentId, data.stagebox, data.stageboxInput, data.phantom])).toEqual([
      [1, 'Kick', 'sm58', 'SB1', 1, false],
      [2, 'Snare', 'km184', '', null, true],
    ])
  })

  it('mikrofón: nezmenený text nechá kapsulu aj zdroj, vymazaný všetko vyčistí', () => {
    const mic = patchColumns(gear)[2]
    const wireless = { ...EMPTY_LINE, source: 'wireless' as const, equipmentId: 'iem', capsuleId: 'kapsula' }
    expect(mic.update(wireless, mic.value(wireless))).toBe(wireless)
    expect(mic.update(wireless, '')).toMatchObject({ source: 'mic', equipmentId: null, capsuleId: null, micText: '' })
    expect(mic.update(EMPTY_LINE, 'ew iem')).toMatchObject({ source: 'wireless', equipmentId: 'iem' })
    // Pri viacerých zhodách vyhrá kratší názov.
    expect(mic.update(EMPTY_LINE, 'sm58')).toMatchObject({ equipmentId: 'sm58' })
  })

  it('čo uložiť: nové neprázdne, zmenené a zmazané riadky', () => {
    const before = rows({ name: 'Kick' }, { name: 'Snare' }, { name: 'Hat' })
    const after: SheetRow<PatchFields>[] = [
      before[0],
      { ...before[1], data: { ...before[1].data, name: 'Snare top' } },
      { key: 'x', id: null, data: { ...EMPTY_LINE, channel: 9 } },
      { key: 'y', id: null, data: { ...EMPTY_LINE, channel: 10, name: 'Tom' } },
      { key: 'z', id: null, auto: true, data: nextPatchRow(before[2].data) },
    ]
    const changes = sheetChanges(before, after, emptyPatchRow)
    expect(changes.insert.map((line) => line.name)).toEqual(['Tom'])
    expect(changes.update.map((line) => [line.id, line.data.name])).toEqual([['r1', 'Snare top']])
    expect(changes.remove).toEqual(['r2'])
  })

  it('tabuľka veľká ako pult: prázdne riadky sa doplnia, neuložia a pri zmene veľkosti odídu', () => {
    const before = rows({ name: 'Kick' }, { channel: 5, name: 'Spev' })
    const create = (channel: number) => ({ ...EMPTY_LINE, channel })
    const filled = fillTo(before, 8, (row) => row.channel, create, newKey)
    expect(filled.map((row) => row.data.channel)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(sheetChanges(before, filled, emptyPatchRow)).toEqual({ insert: [], update: [], remove: [] })
    expect(fillTo(filled, 2, (row) => row.channel, create, newKey).map((row) => row.data.channel)).toEqual([1, 2, 5])
  })

  it('zaškrtnutie a ďalší riadok', () => {
    expect(['x', 'ÁNO', '48V', '1'].map(checkFrom)).toEqual([true, true, true, true])
    expect(['', 'nie', '0', '-'].map(checkFrom)).toEqual([false, false, false, false])
    expect(nextPatchRow(undefined)).toMatchObject({ channel: 1, stagebox: 'SB1', stageboxInput: 1 })
    expect(nextPatchRow({ ...EMPTY_LINE, channel: 4, stagebox: 'SB2', stageboxInput: 3 })).toMatchObject({ channel: 5, stagebox: 'SB2', stageboxInput: 4 })
  })
})

describe('tabuľka výstupov a DMX', () => {
  it('druh výstupu z textu a neznáma technika ide do poznámky', () => {
    const output: OutputFields = { number: 1, name: '', kind: 'wedge', mix: '', destination: '', equipmentId: null, stereo: false, note: '' }
    const result = applyPaste([{ key: 'a', id: null, data: output }], outputColumns(gear), { row: 0, col: 0 }, parseTsv('Output\tName\tType\tSpeaker\tStereo\n3\tDrums\tIEM\tPSM1000\tx\n4\tSide\tSide fill\t\t'), nextOutputRow, newKey)
    expect(result.map(({ data }) => [data.number, data.name, data.kind, data.note, data.stereo])).toEqual([
      [3, 'Drums', 'iem', 'PSM1000', true],
      [4, 'Side', 'sidefill', '', false],
    ])
  })

  it('DMX: adresa s linkou, svetlo doplní mód a kanály, ďalšie svetlo pokračuje číslom aj adresou', () => {
    const beam = item('beam', 'Beam 230', { dmxModes: [{ name: 'Basic', channels: 16 }] }, 'light' as Equipment['kind'])
    const empty = pastedDmxRow(undefined)
    expect(setAddress(empty, '2.017')).toMatchObject({ universe: '2', address: 17 })
    expect(setAddress(empty, '600')).toMatchObject({ universe: '1', address: 512 })
    const result = applyPaste<DmxFields>([{ key: 'a', id: null, data: empty }], dmxColumns([beam]), { row: 0, col: 0 }, parseTsv('Fixture type\tName\tDMX\tNote\nBeam 230\tBeam 1\t1/033\tvľavo\nSparx\t\t49\t'), pastedDmxRow, newKey)
    expect(result.map(({ data }) => [data.name, data.universe, data.address, data.mode, data.channels, data.equipmentId, data.note])).toEqual([
      ['Beam 1', '1', 33, 'Basic', 16, 'beam', 'vľavo'],
      ['', '1', 49, '', 1, null, 'Sparx'],
    ])
    expect(nextDmxRow(result[0].data)).toMatchObject({ name: 'Beam 2', address: 49, channels: 16, equipmentId: 'beam', note: '' })
    expect(emptyDmxRow(nextDmxRow(undefined))).toBe(true)
  })
})
