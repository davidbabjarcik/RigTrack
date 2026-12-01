import { describe, expect, it } from 'vitest'
import type { HourReading } from './api'
import { canAddCounter, cleanCounters, invalidHours, latestReading, mainCounterLabel, mergeCounters, parseHours } from './hours'
import { attributesFor } from './model'

describe('počítadlá hodín', () => {
  it('hlavné počítadlo má vlastný alebo predvolený názov', () => {
    expect(mainCounterLabel({ hoursLabel: 'Beh hlavy' })).toBe('Beh hlavy')
    expect(mainCounterLabel({}, () => 'Operating hours')).toBe('Operating hours')
  })

  it('kolónka sa nesmie opakovať ani volať ako hlavné počítadlo', () => {
    expect(canAddCounter('Výbojka', [], 'Beh hlavy')).toBe(true)
    expect(canAddCounter(' výbojka ', ['Výbojka'], 'Beh hlavy')).toBe(false)
    expect(canAddCounter('beh hlavy', [], 'Beh hlavy')).toBe(false)
    expect(canAddCounter('Prevádzkové hodiny', [], 'Beh hlavy')).toBe(false)
    expect(canAddCounter('  ', [], '')).toBe(false)
    expect(cleanCounters(['', ' Výbojka ', 'výbojka', 'Beh hlavy', 'Laser'], 'Beh hlavy')).toEqual(['Výbojka', 'Laser'])
  })

  it('poradie z techniky, názov z odčítaní a bez opakovania', () => {
    expect(mergeCounters(['výbojka', 'Laser'], ['Lampa', 'Výbojka'], ['lampa', 'Nová'])).toEqual(['Výbojka', 'Laser', 'Lampa', 'Nová'])
    expect(mergeCounters([], [])).toEqual([])
  })

  it('prázdne pole sa preskočí, neplatné sa označí', () => {
    expect(parseHours('1350,5')).toBe(1350.5)
    expect(parseHours('0')).toBe(0)
    expect([parseHours(''), parseHours(undefined), parseHours('-5'), parseHours('abc')]).toEqual([null, null, null, null])
    expect([invalidHours(''), invalidHours('12'), invalidHours('-5'), invalidHours('abc')]).toEqual([false, false, true, true])
  })

  it('posledné odčítanie podľa počítadla a kusu', () => {
    const reading = (id: string, counter: string, unit: number | null): HourReading => ({ id, counter, unit, readOn: '2026-11-01', hours: 1, note: '', authorName: '' })
    const all = [reading('a', 'Výbojka', 2), reading('b', '', 1), reading('c', 'Výbojka', 1)]
    expect(latestReading(all, 'Výbojka')?.id).toBe('a')
    expect(latestReading(all, 'Výbojka', 1)?.id).toBe('c')
    expect(latestReading(all, '', 2)).toBeUndefined()
  })

  it('pri technike sa uložia len so sledovaním hodín', () => {
    const base = { kind: 'light' as const, connector: '', lengthM: undefined, powerW: undefined, lightSource: '' as const, hoursLabel: ' Beh hlavy ', hourCounters: ['Výbojka', ''] }
    expect(attributesFor({ ...base, trackHours: true })).toMatchObject({ trackHours: true, hoursLabel: 'Beh hlavy', hourCounters: ['Výbojka'] })
    const off = attributesFor({ ...base, trackHours: false })
    expect(off.hoursLabel).toBeUndefined()
    expect(off.hourCounters).toBeUndefined()
    expect(attributesFor({ ...base, trackHours: true, hoursLabel: '', hourCounters: [] })).not.toHaveProperty('hourCounters')
  })
})
