import { describe, expect, it } from 'vitest'
import { findHourReadings, findSerials } from './labelText'

describe('findSerials', () => {
  it('reads the value after a serial label, also on the next line', () => {
    expect(findSerials('Model: UK-200\nS/N: ab1234567\nMade in EU')).toEqual(['AB1234567'])
    expect(findSerials('Serial No. 2104-0042-77.')).toEqual(['2104-0042-77'])
    expect(findSerials('Sériové číslo\nUK20240099')).toEqual(['UK20240099'])
    expect(findSerials('SN 0042A  MAC 00:1A:2B:3C:4D:5E')).toEqual(['0042A'])
  })

  it('does not guess without a label but takes barcodes, skipping URLs and MACs', () => {
    expect(findSerials('Model UK-200 2024 230V 50Hz')).toEqual([])
    expect(findSerials('Service: call us', ['UK7788123', 'https://example.org/x', '001A2B3C4D5E'])).toEqual(['UK7788123'])
    expect(findSerials('', ['S/N:UK55501'])).toEqual(['UK55501'])
  })
})

describe('findHourReadings', () => {
  it('prefers numbers next to an hours label', () => {
    expect(findHourReadings('DMX 001\nLamp hours: 1 234\nVersion 2.1')).toEqual([1234, 1, 2.1])
    expect(findHourReadings('Total 1234,5 h')).toEqual([1234.5])
    expect(findHourReadings('Betriebsstunden\n0123:45')).toEqual([123])
    expect(findHourReadings('Uptime 12.345 h')).toEqual([12345])
  })
})
