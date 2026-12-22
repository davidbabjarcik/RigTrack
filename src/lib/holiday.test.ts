import { describe, expect, it } from 'vitest'
import { christmasYear, greetingSeen, markGreetingSeen } from './holiday'

describe('vianočný pozdrav', () => {
  it('ukazuje sa len od 20. do 26. decembra, každý rok', () => {
    expect(christmasYear('2026-12-19')).toBeNull()
    expect(christmasYear('2026-12-20')).toBe(2026)
    expect(christmasYear('2026-12-26')).toBe(2026)
    expect(christmasYear('2026-12-27')).toBeNull()
    expect(christmasYear('2027-01-01')).toBeNull()
    expect(christmasYear('2031-12-24')).toBe(2031)
  })

  it('zavretie platí len pre dané Vianoce', () => {
    expect(greetingSeen(2026)).toBe(false)
    markGreetingSeen(2026)
    expect(greetingSeen(2026)).toBe(true)
    expect(greetingSeen(2027)).toBe(false)
  })
})
