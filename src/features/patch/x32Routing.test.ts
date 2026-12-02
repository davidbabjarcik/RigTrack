import { describe, expect, it } from 'vitest'
import { applyToScene } from './x32Scene'
import { DEFAULT_SETUP, inputRouting, mixSource, outputRouting, parseOut, readSetup, type ConsoleSetup } from './x32Routing'

const setup = (patch: Partial<ConsoleSetup> = {}): ConsoleSetup => ({
  ...DEFAULT_SETUP,
  model: 'x32compact',
  aes50a: { type: 's32', name: 'Stagebox pódium' },
  aes50b: { type: 's16', name: 'Stagebox bicie' },
  ...patch,
})
const line = (channel: number, stagebox: string, stageboxInput: number | null) => ({ channel, stagebox, stageboxInput })

describe('zostava X32 / M32', () => {
  it('zo zlých dát spraví predvolenú zostavu', () => {
    expect(readSetup(null)).toEqual(DEFAULT_SETUP)
    expect(readSetup({ model: 'x99', aes50a: { type: 'xx', name: 5 }, ultranet: 'ano', outs: { a: 'A:5', b: 'C:1', c: 'A:99', d: 3 } })).toEqual({
      ...DEFAULT_SETUP,
      outs: { a: 'A:5' },
    })
    expect(parseOut('L:16')).toEqual({ port: 'L', n: 16 })
    expect(parseOut('L:0')).toBeNull()
  })

  it('routing vstupov: bloky stageboxov podľa mena, zdroj kanála', () => {
    const routed = inputRouting(
      [
        line(1, 'stagebox bicie', 1), // B1-8 → blok 1 (prirodzený)
        line(2, 'Stagebox bicie', 2),
        line(9, 'Stagebox pódium', 9), // A9-16 → blok 2
        line(10, 'Stagebox pódium', 25), // A25-32 → blok 2 obsadený, po ostatných prvý voľný (4)
        line(17, 'Pult', 3), // AN1-8 → blok 3 (prirodzený)
        line(20, '', null), // bez vstupu – nemení sa
      ],
      setup(),
    )
    expect(routed.blocks).toEqual(['B1-8', 'A9-16', 'AN1-8', 'A25-32'])
    expect(Object.fromEntries(routed.sources)).toEqual({ 1: 1, 2: 2, 9: 9, 10: 25, 17: 19 })
    expect(routed.warnings).toEqual([])
  })

  it('upozorní na vstup mimo rozsahu a na viac ako 4 bloky', () => {
    const routed = inputRouting([line(1, 'Pult', 17), line(2, 'Stagebox bicie', 17)], setup())
    expect(routed.warnings[0]).toContain('kanály 1, 2')
    const many = inputRouting([1, 9, 17, 25, 33].map((n, index) => line(index + 1, 'Stagebox pódium', n > 32 ? 1 : n)).concat([line(6, 'Stagebox bicie', 9)]), setup())
    expect(many.warnings).toContain('Vstupy sa nezmestia do 4 blokov po 8 – skúste stagebox vstupy zoskupiť')
  })

  it('zdroj výstupu z mixu', () => {
    expect(mixSource('Mix 3')).toBe(6)
    expect(mixSource('Bus 03', true)).toBe(7)
    expect(mixSource('Matrix 2')).toBe(21)
    expect(mixSource('Main')).toBe(1)
    expect(mixSource('Main', true)).toBe(2)
    expect(mixSource('PA R')).toBe(2)
    expect(mixSource('Mix 16', true)).toBeNull()
    expect(mixSource('niečo')).toBeNull()
  })

  it('routing výstupov: pult, stageboxy cez voľné bloky, stereo na dve zásuvky', () => {
    const outputs = [
      { id: 'pa', name: 'PA', mix: 'Main', stereo: true },
      { id: 'w1', name: 'Wedge 1', mix: 'Mix 1', stereo: false },
      { id: 'w2', name: 'Wedge 2', mix: 'Mix 2', stereo: false },
      { id: 'iem', name: 'IEM spev', mix: 'Mix 5', stereo: true },
      { id: 'x', name: 'Bez zásuvky', mix: 'Mix 9', stereo: false },
    ]
    const routed = outputRouting(outputs, setup({ outs: { pa: 'L:1', w1: 'A:1', w2: 'A:10', iem: 'B:7' } }))
    // Pult 1–2 (blok 1–4), stagebox A blok 1 → OUT9-16 (OUT1-8 má pult), A blok 2 → P161-8, B → P169-16.
    expect(Object.fromEntries(routed.local)).toEqual({ 0: 'OUT1-4' })
    expect(Object.fromEntries(routed.aes50a)).toEqual({ 0: 'OUT9-16', 1: 'P161-8' })
    expect(Object.fromEntries(routed.aes50b)).toEqual({ 0: 'P169-16' })
    expect(Object.fromEntries(routed.main)).toEqual({ 1: 1, 2: 2, 9: 4 })
    expect(Object.fromEntries(routed.p16)).toEqual({ 2: 5, 15: 8, 16: 9 })
    expect(routed.warnings).toEqual([])
  })

  it('s osobnými mixmi P16 sa sloty P16 nepoužijú', () => {
    const outputs = [1, 2, 3].map((n) => ({ id: `w${n}`, name: `Wedge ${n}`, mix: `Mix ${n}`, stereo: false }))
    const routed = outputRouting(outputs, setup({ model: 'x32', ultranet: true, outs: { w1: 'L:1', w2: 'L:9', w3: 'A:1' } }))
    expect(routed.warnings).toContain('Na výstupy stageboxu A už nie je voľný blok výstupov pultu')
    expect(routed.p16.size).toBe(0)
  })

  it('upozorní na obsadenú zásuvku, neznámy mix a zásuvku mimo rozsahu', () => {
    const outputs = [
      { id: 'a', name: 'A', mix: 'Mix 1', stereo: false },
      { id: 'b', name: 'B', mix: 'Mix 2', stereo: false },
      { id: 'c', name: 'C', mix: '???', stereo: false },
      { id: 'd', name: 'D', mix: 'Mix 4', stereo: false },
    ]
    const routed = outputRouting(outputs, setup({ outs: { a: 'L:1', b: 'L:1', c: 'L:2', d: 'B:9' } }))
    expect(routed.warnings.join(' | ')).toMatch(/L:1.*B\)/)
    expect(routed.warnings.join(' | ')).toContain('C')
    expect(routed.warnings.join(' | ')).toContain('mimo rozsahu pultu alebo stageboxu: D')
  })

  it('zapíše routing do scény a phantom ide na predzosilňovač podľa nového routingu', () => {
    const scene = [
      '#4.0# "Ukazka" "" %000000000 1',
      '/config/routing/IN AN1-8 AN9-16 AN17-24 AN25-32 AUX1-4',
      '/config/routing/AES50A OUT1-8 OUT9-16 OUT1-8 OUT9-16 P161-8 P169-16',
      '/config/routing/AES50B OUT1-8 OUT9-16 OUT1-8 OUT9-16 P161-8 P169-16',
      '/config/routing/OUT OUT1-4 OUT5-8 OUT9-12 OUT13-16',
      '/ch/01/config "" 1 OFF 1',
      '/ch/02/config "" 1 OFF 2',
      '/headamp/000 +0.0 OFF',
      '/headamp/032 +0.0 OFF',
      '/headamp/033 +0.0 OFF',
      '/outputs/main/01 4 POST OFF',
      '/outputs/main/09 12 POST OFF',
      '/outputs/p16/01 26 <-EQ OFF',
      '',
    ].join('\n')
    const lines = [
      { channel: 1, name: 'Kick', color: 'red' as const, phantom: false, stagebox: 'Stagebox pódium', stageboxInput: 1 },
      { channel: 2, name: 'Snare', color: 'red' as const, phantom: true, stagebox: 'Stagebox pódium', stageboxInput: 2 },
    ]
    const outputs = [{ id: 'w1', name: 'Wedge 1', mix: 'Mix 3', stereo: false }]
    const result = applyToScene(scene, lines, outputs, setup({ model: 'x32', outs: { w1: 'A:1' } }))
    const text = result.text.split('\n')
    expect(text).toContain('/config/routing/IN A1-8 AN9-16 AN17-24 AN25-32 AUX1-4')
    expect(text).toContain('/ch/02/config "Snare" 1 RD 2')
    expect(text).toContain('/headamp/033 +0.0 ON')
    expect(text).toContain('/headamp/000 +0.0 OFF')
    // Pult nemá lokálne výstupy v pláne → stagebox A dostane OUT1-8 a výstup 1 = Mix 3.
    expect(text).toContain('/config/routing/AES50A OUT1-8 OUT9-16 OUT1-8 OUT9-16 P161-8 P169-16')
    expect(text).toContain('/outputs/main/01 6 POST OFF')
    expect(result.warnings).toEqual([])
  })
})
