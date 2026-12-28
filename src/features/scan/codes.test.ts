import { describe, expect, it } from 'vitest'
import { addScan } from './bulkMove'
import { isLabelCode, isProductCode, newLabelCode, nextUnitWithoutCode, normalizeCode, scanResolver, type ItemCode } from './codes'
import { readerText, type ReaderKey } from './readerInput'

const ID = '0b6f2c1e-4a3d-4c2b-9f1e-2d3c4b5a6f70'
const code = (patch: Partial<ItemCode>): ItemCode => ({ id: 'c', code: 'ABC-1', equipmentId: null, unit: null, caseId: null, ...patch })
const piece = (id: string, serialNumber = '', unitInfo = {}) => ({ id, serialNumber, inventoryNumber: '', unitInfo })

describe('codes', () => {
  it('reads the same code from any reader the same way', () => {
    expect(normalizeCode(' e280\u001d1160\r\n')).toBe('E2801160')
    // Tá istá etiketa: raz ako UPC-A, raz ako EAN-13 s nulou.
    expect(normalizeCode('0036000291452')).toBe('036000291452')
    expect(normalizeCode('036000291452')).toBe('036000291452')
  })

  it('recognises product codes by their check digit', () => {
    expect(isProductCode('4006381333931')).toBe(true)
    expect(isProductCode('036000291452')).toBe(true)
    expect(isProductCode('4006381333932')).toBe(false)
    expect(isProductCode('E2801160')).toBe(false)
  })
})

describe('scanResolver', () => {
  const resolve = scanResolver(
    [code({ code: 'CASE-1', caseId: 'box' }), code({ code: 'E2801160', equipmentId: 'cable', unit: 3 }), code({ code: '4006381333931', equipmentId: 'cable' })],
    [piece('mixer', 'sn-77'), piece('amp', 'SAME-1'), piece('amp2', 'SAME-1'), piece('mic', '', { 2: { serial: 'M-2' } })],
  )

  it('knows app labels, assigned codes and serial numbers', () => {
    expect(resolve(`https://x.sk/cases/${ID}`)).toEqual({ kind: 'case', id: ID })
    expect(resolve('case-1')).toEqual({ kind: 'case', id: 'box', code: 'CASE-1' })
    expect(resolve('E2801160')).toEqual({ kind: 'equipment', id: 'cable', unit: 3, code: 'E2801160' })
    expect(resolve('SN-77')).toEqual({ kind: 'equipment', id: 'mixer', code: 'SN-77' })
    expect(resolve('m-2')).toEqual({ kind: 'equipment', id: 'mic', unit: 2, code: 'M-2' })
  })

  it('does not guess when two items share a number, and refuses unknown codes', () => {
    expect(resolve('SAME-1')).toBeNull()
    expect(resolve('UNKNOWN')).toBeNull()
    expect(resolve('')).toBeNull()
  })

  it('counts a chip once and a product code every time', () => {
    const chip = { kind: 'equipment', id: 'cable', code: 'E1' } as const
    const once = addScan([], chip).list
    expect(addScan(once, chip)).toEqual({ list: once, added: false })
    expect(addScan(once, { ...chip, code: 'E2' }).list[0].count).toBe(2)
    const product = resolve('4006381333931')!
    expect(addScan(addScan([], product).list, product).list[0].count).toBe(2)
  })
})

describe('nextUnitWithoutCode', () => {
  it('goes through the pieces in order', () => {
    expect(nextUnitWithoutCode([1, 4, 8], [code({ unit: 1 }), code({ unit: null })])).toBe(4)
    expect(nextUnitWithoutCode([1], [code({ unit: 1 })])).toBeNull()
  })
})

describe('readerText', () => {
  const press = (items: [string, string, boolean?][]): ReaderKey[] => items.map(([key, code, shift = false]) => ({ key, code, shift }))

  it('repairs a reader with the American layout on a Slovak keyboard', () => {
    expect(readerText(press([['+', 'Digit1'], ['é', 'Digit0'], ['Y', 'KeyZ', true], ['=', 'Minus'], ['ľ', 'Digit2']]))).toBe('10Z-2')
  })

  it('keeps the text when the layouts match', () => {
    expect(readerText(press([['1', 'Digit1'], ['Z', 'KeyZ', true], ['-', 'Minus']]))).toBe('1Z-')
    expect(readerText(press([['1', 'Digit1', true], ['Y', 'KeyZ', true]]))).toBe('1Y')
    expect(readerText(press([['7', 'Numpad7'], ['a', '']]))).toBe('7a')
  })
})

describe('kódy na štítky', () => {
  it('nový kód sa neopakuje a nepodobá sa na kód výrobku', () => {
    const made = newLabelCode(new Set())
    expect(isLabelCode(made)).toBe(true)
    expect(isProductCode(made)).toBe(false)
    expect(isLabelCode('E2801160')).toBe(false)
  })
  it('rovnaký štítok na viacerých kusoch sa ráta pri každom naskenovaní', () => {
    const target = scanResolver([code({ code: 'RT12345678', equipmentId: 'cable' })], [])('rt12345678')!
    expect(addScan(addScan([], target).list, target).list[0].count).toBe(2)
  })
  it('kus s vytlačeným štítkom môže dostať aj čip', () => {
    expect(nextUnitWithoutCode([1, 2], [code({ code: 'RT12345678', equipmentId: 'cable', unit: 1 })])).toBe(1)
  })
})
