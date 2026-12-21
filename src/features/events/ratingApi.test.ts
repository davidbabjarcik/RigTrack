import { describe, expect, it } from 'vitest'
import { contactHref, isContact, isSafeLink, ratingSummary, reviewPlaces } from './ratingApi'

describe('hodnotenie', () => {
  it('priemer len z ohodnotených', () => {
    expect(ratingSummary([{ stars: 5 }, { stars: 4 }, { stars: null }])).toEqual({ count: 2, average: 4.5 })
    expect(ratingSummary([])).toEqual({ count: 0, average: null })
  })

  it('odkaz na recenzie len https', () => {
    expect(isSafeLink('https://g.page/r/ukazka/review')).toBe(true)
    expect(isSafeLink('')).toBe(true)
    expect(isSafeLink('http://ukazka.sk')).toBe(false)
    expect(isSafeLink('javascript:alert(1)')).toBe(false)
  })

  it('kontakt je e-mail alebo telefónne číslo', () => {
    for (const value of ['jana@example.com', '0900 123 456', '+421 900 123 456', 'jana@example.com, 0900 123 456']) expect(isContact(value)).toBe(true)
    for (const value of ['', 'zavolajte', 'jana@', '0900']) expect(isContact(value)).toBe(false)
  })

  it('kliknúť sa dá len na čistý e-mail alebo číslo', () => {
    expect(contactHref('jana@example.com')).toBe('mailto:jana%40example.com')
    expect(contactHref('+421 900/123-456')).toBe('tel:+421900123456')
    for (const value of ['', 'jana@example.com, 0900 123 456', 'jana@example.com?bcc=iny@example.com', 'javascript:alert(1)@example.com', '- - - - - -']) expect(contactHref(value)).toBeNull()
  })

  it('vymenuje len nastavené miesta na recenziu', () => {
    expect(reviewPlaces(['google'])).toBe('na Google')
    expect(reviewPlaces(['google', 'web'])).toBe('na Google alebo na našom webe')
    expect(reviewPlaces(['google', 'facebook', 'web'])).toBe('na Google, na Facebooku alebo na našom webe')
  })
})
