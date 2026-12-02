import { describe, expect, it } from 'vitest'
import { checkOf, cleanPlate, isPending, readChecks, readPending, verifyUrl, writePending } from './verify'

describe('overenie termínov vozidla', () => {
  it('EČV bez medzier a pomlčiek, veľkými písmenami', () => {
    expect(cleanPlate('uk-123 aa')).toBe('UK123AA')
  })

  it('odkaz na overenie: STK s EČV, známka na kontrolu platnosti', () => {
    expect(verifyUrl('stk', 'UK 123AA')).toBe('https://www.stkonline.sk/spz/UK123AA')
    expect(verifyUrl('stk', '../x?y')).toBe('https://www.stkonline.sk/spz/XY')
    expect(verifyUrl('vignette', 'UK123AA')).toBe('https://eznamka.sk/selfcare/modification/select/select-vignettes/?operation=Check')
  })

  it('z databázy prevezme len overenia v správnom tvare', () => {
    const checks = readChecks({
      stk: { until: '2027-03-01', on: '2026-12-02', by: 'x', byName: 'Ukážkový technik' },
      ek: { until: 'zajtra', on: '2026-12-02' },
      vignette: { until: '2027-01-31', on: '2026-12-02', byName: 5 },
      casco: { until: '2027-01-31', on: '2026-12-02' },
    })
    expect(checks).toEqual({
      stk: { until: '2027-03-01', on: '2026-12-02', byName: 'Ukážkový technik' },
      vignette: { until: '2027-01-31', on: '2026-12-02', byName: '' },
    })
    expect(readChecks(null)).toEqual({})
    expect(readChecks([1])).toEqual({})
  })

  it('overenie platí len pre overený dátum', () => {
    const checks = readChecks({ stk: { until: '2027-03-01', on: '2026-12-02', byName: 'A' } })
    expect(checkOf(checks, 'stkUntil', '2027-03-01')?.byName).toBe('A')
    expect(checkOf(checks, 'stkUntil', '2027-04-01')).toBeNull()
    expect(checkOf(checks, 'cascoUntil', '2027-03-01')).toBeNull()
    expect(checkOf(checks, 'ekUntil', '2027-03-01')).toBeNull()
  })
})

describe('nedokončené overenie', () => {
  it('svieti, kým niekto nepotvrdí dátum v deň kliknutia alebo neskôr', () => {
    const check = { until: '2027-03-01', on: '2026-12-02', byName: 'A' }
    expect(isPending(undefined, null)).toBe(false)
    expect(isPending('2026-12-02', null)).toBe(true)
    expect(isPending('2026-12-03', check)).toBe(true)
    expect(isPending('2026-12-02', check)).toBe(false)
  })

  it('pamätá si len platné dni', () => {
    localStorage.setItem('rigtrack.verifyPending.v1', JSON.stringify({ stk: '2026-12-02', ek: 'x', casco: '2026-12-02' }))
    expect(readPending('v1')).toEqual({ stk: '2026-12-02' })
    writePending('v1', {})
    expect(localStorage.getItem('rigtrack.verifyPending.v1')).toBeNull()
    localStorage.setItem('rigtrack.verifyPending.v2', '{zle')
    expect(readPending('v2')).toEqual({})
  })
})
