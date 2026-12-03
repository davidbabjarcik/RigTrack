import { describe, expect, it } from 'vitest'
import { patchSheet } from './x32PatchSheet'
import { DEFAULT_SETUP } from './x32Routing'

const line = (channel: number, name: string, stagebox: string, stageboxInput: number | null) => ({ channel, name, stagebox, stageboxInput, phantom: false })

describe('patch sheet zostavy pultu', () => {
  it('rozdelí vstupy a výstupy na pult a stageboxy podľa zostavy', () => {
    const setup = { ...DEFAULT_SETUP, model: 'x32compact' as const, aes50a: { type: 'sd16' as const, name: 'Stage' }, outs: { o1: 'A:2', o2: 'L:7', o3: 'L:8' } }
    const sheets = patchSheet(
      [line(1, 'Kick', 'stage', 1), line(2, 'Snare', 'Stage', 2), line(3, 'DI', '', 4), line(4, 'Bez vstupu', 'Stage', null), line(5, 'Mimo', '', 17)],
      [
        { id: 'o1', name: 'Wedge', mix: 'Mix 1', stereo: false },
        { id: 'o2', name: 'PA', mix: 'Main', stereo: true },
        { id: 'o3', name: 'Navyše', mix: 'Mix 2', stereo: true },
        { id: 'o4', name: 'Bez zásuvky', mix: 'Mix 3', stereo: false },
      ],
      setup,
    )
    expect(sheets.map((sheet) => [sheet.port, sheet.title, sheet.inputCount, sheet.outputCount])).toEqual([
      ['L', 'Behringer X32 Compact', 16, 8],
      ['A', 'AES50 A – Stage', 16, 8],
    ])
    expect(sheets[0].inputs.map((input) => input.name)).toEqual(['DI'])
    // Stereo PA zaberie 7 a 8; pravá strana „Navyše“ by bola 9 – mimo pultu.
    expect(sheets[0].outputs).toEqual([
      { n: 7, name: 'PA L', mix: 'Main' },
      { n: 8, name: 'PA R', mix: 'Main' },
      { n: 8, name: 'Navyše L', mix: 'Mix 2' },
    ])
    expect(sheets[1].inputs.map((input) => [input.n, input.channel])).toEqual([[1, 1], [2, 2]])
    expect(sheets[1].outputs).toEqual([{ n: 2, name: 'Wedge', mix: 'Mix 1' }])
  })

  it('stagebox bez mena má v nadpise model', () => {
    const sheets = patchSheet([], [], { ...DEFAULT_SETUP, aes50b: { type: 'dl32', name: ' ' } })
    expect(sheets.map((sheet) => sheet.title)).toEqual(['Behringer X32', 'AES50 B – Midas DL32'])
  })
})
