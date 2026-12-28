import { describe, expect, it } from 'vitest'
import { discountFor, discountTiers, formatPct, withDiscount } from './discounts'

describe('long-rental discounts', () => {
  it('keeps only usable steps, sorted, one per number of days, at most six', () => {
    expect(discountTiers([{ from: 7, pct: 20 }, { from: 3, pct: 10 }, { from: 3, pct: 12 }, { from: 1, pct: 5 }, { from: 5, pct: 0 }, { from: 6, pct: 101 }, null])).toEqual([
      { from: 3, pct: 12 },
      { from: 7, pct: 20 },
    ])
    expect(discountTiers(undefined)).toEqual([])
    expect(discountTiers(Array.from({ length: 10 }, (_, index) => ({ from: index + 2, pct: 1 })))).toHaveLength(6)
  })

  it('applies the highest step the rental reaches', () => {
    const tiers = discountTiers([{ from: 3, pct: 10 }, { from: 7, pct: 25 }])
    expect([1, 2, 3, 6, 7, 30].map((days) => discountFor(tiers, days))).toEqual([0, 0, 10, 10, 25, 25])
    expect(discountFor([], 30)).toBe(0)
  })

  it('rounds the discounted amount to cents and writes the percent the Slovak way', () => {
    expect(withDiscount(99.99, 15)).toBe(84.99)
    expect(withDiscount(100, undefined)).toBe(100)
    expect(withDiscount(100, 100)).toBe(0)
    expect(formatPct(7.5)).toBe('7,5 %')
  })
})
