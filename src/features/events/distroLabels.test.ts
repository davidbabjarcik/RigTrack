import { describe, expect, it } from 'vitest'
import { distroLabels } from './distroLabels'

const load = (name: string, watts: number, dimmed = false) => ({ name, watts, dimmed })
const times = (count: number, item: ReturnType<typeof load>) => Array.from({ length: count }, () => item)

describe('rozpisky rozvodu', () => {
  it('Socapex: 5 svetiel po 2 kW – po jednom na okruh, fázy L1 L2 L3 L1 L2 L3, posledný okruh voľný', () => {
    const { labels, tooBig } = distroLabels(times(5, load('Ukážkový spot 2 kW', 2000)), 'socapex', 'Rozvádzač D')
    expect(tooBig).toEqual([])
    expect(labels).toHaveLength(1)
    const [label] = labels
    expect(label.title).toBe('Rozvádzač D · SOX 1')
    expect(label.circuits.map((circuit) => [circuit.n, circuit.phase, circuit.loadA, circuit.percent, circuit.items.length])).toEqual([
      [1, 1, 8.7, 54, 1],
      [2, 2, 8.7, 54, 1],
      [3, 3, 8.7, 54, 1],
      [4, 1, 8.7, 54, 1],
      [5, 2, 8.7, 54, 1],
      [6, 3, 0, 0, 0],
    ])
    expect(label.phases.map((phase) => [phase.phase, phase.capacityA, phase.percent])).toEqual([
      [1, 32, 54],
      [2, 32, 54],
      [3, 32, 27],
    ])
  })

  it('okruh sa plní najviac do 80 %, potom ďalší Socapex; rovnaké kusy sa v okruhu zlúčia', () => {
    const { labels } = distroLabels(times(20, load('Ukážkový wash', 700)), 'socapex', '')
    // 16 A × 80 % = 12,8 A ≈ 2944 W → 4 kusy po 700 W na okruh, 20 kusov = 5 okruhov… rozložených na fázy.
    const used = labels.flatMap((label) => label.circuits).filter((circuit) => circuit.items.length > 0)
    expect(used.every((circuit) => circuit.loadA <= 12.8)).toBe(true)
    expect(used.reduce((sum, circuit) => sum + circuit.items[0].count, 0)).toBe(20)
    expect(labels[0].title).toBe('SOX 1')
  })

  it('400 V CEE: tri fázy ako tri stĺpce, veľké svetlo mimo, dimmer mimo', () => {
    const { labels, tooBig, dimmed } = distroLabels([load('Ukážkový blinder', 2600), load('Ukážkový blinder', 2600), load('Ukážkový fresnel', 1000, true), load('Ukážkový sledovák', 12000)], 'cee32', 'Strecha')
    expect(tooBig).toEqual(['Ukážkový sledovák'])
    expect(dimmed).toEqual(['Ukážkový fresnel'])
    expect(labels).toHaveLength(1)
    expect(labels[0].title).toBe('Strecha · CEE 32 A – 1')
    expect(labels[0].circuits.map((circuit) => [circuit.phase, circuit.items.length])).toEqual([[1, 1], [2, 1], [3, 0]])
    expect(labels[0].phases[0]).toMatchObject({ capacityA: 32, loadA: 11.3, percent: 35 })
  })

  it('Harting 16-pin: 6 okruhov ako Socapex, štítky „Harting 1, 2…“', () => {
    const { labels } = distroLabels(Array.from({ length: 7 }, () => load('Ukážkový spot 2,6 kW', 2600)), 'harting', '')
    // 2600 W = 11,3 A – do okruhu (max 12,8 A) sa zmestí len jeden, siedmy ide na druhý Harting.
    expect(labels.map((label) => label.title)).toEqual(['Harting 1', 'Harting 2'])
    expect(labels[0].circuits.every((circuit) => circuit.items.length === 1)).toBe(true)
    expect(labels[1].circuits.filter((circuit) => circuit.items.length > 0)).toHaveLength(1)
  })

  it('antoník: fáza obmedzená prívodom CEE 16 A, potom ďalší antoník; počet zásuviek podľa voľby', () => {
    // 6 × 2 kW: na fáze CEE 16 A (max 12,8 A) sa zmestí len jedno svetlo (8,7 A), takže 3 na antoník.
    const { labels } = distroLabels(Array.from({ length: 6 }, () => load('Ukážkový spot 2 kW', 2000)), 'antonik', 'Pódium', { feedAmps: 16, outlets: 6 })
    expect(labels.map((label) => label.title)).toEqual(['Pódium · Antoník 1', 'Pódium · Antoník 2'])
    expect(labels[0].circuits).toHaveLength(6)
    expect(labels[0].phases.map((phase) => [phase.capacityA, phase.percent])).toEqual([[16, 54], [16, 54], [16, 54]])
    expect(labels[0]).toMatchObject({ totalW: 6000, maxPhase: { phase: 1, loadA: 8.7, percent: 54 } })
    // Prívod 32 A: všetkých 6 svetiel na jeden antoník.
    const big = distroLabels(Array.from({ length: 6 }, () => load('Ukážkový spot 2 kW', 2000)), 'antonik', '', { feedAmps: 32, outlets: 9 })
    expect(big.labels).toHaveLength(1)
    expect(big.labels[0].circuits).toHaveLength(9)
    expect(big.labels[0].phases.map((phase) => phase.capacityA)).toEqual([32, 32, 32])
  })

  it('230 V zásuvky: rozbočky po 6, nič na rozvod = žiadny štítok', () => {
    expect(distroLabels([], 'outlets', '').labels).toEqual([])
    expect(distroLabels([load('Ukážkový pult', 300)], 'outlets', '').labels[0].title).toBe('Rozbočka 1')
  })
})
