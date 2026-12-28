import { describe, expect, it } from 'vitest'
import { scanOutcome } from './scanFeedback'

describe('scanOutcome', () => {
  it('✓ je v poriadku, ✗ chyba, ostatné informácia', () => {
    expect(scanOutcome('✓ Ukážkový case')).toBe('ok')
    expect(scanOutcome(undefined)).toBe('ok')
    expect(scanOutcome('✗ Toto nie je v pack liste eventu.')).toBe('error')
    expect(scanOutcome('ℹ Kus je v case – naskenujte QR case.')).toBe('info')
  })
})
