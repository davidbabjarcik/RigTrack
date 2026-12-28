// @vitest-environment node
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import { code128 } from './code128'

beforeAll(() => {
  prepareZXingModule({ overrides: { wasmBinary: new Uint8Array(readFileSync('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm')).buffer } })
})

/** Nakreslí kód ako obrázok a prečíta ho tou istou knižnicou ako skener. */
async function read(text: string, scale = 3, offset = 0) {
  const { bars, width } = code128(text)
  const height = 60
  const columns = Math.ceil(width * scale) + 1
  const at = (x: number) => Math.round(x * scale + offset)
  const data = new Uint8ClampedArray(columns * height * 4).fill(255)
  for (const bar of bars)
    for (let y = 0; y < height; y++) for (let x = at(bar.x); x < at(bar.x + bar.width); x++) data.fill(0, (y * columns + x) * 4, (y * columns + x) * 4 + 3)
  const found = await readBarcodes({ data, width: columns, height, colorSpace: 'srgb' } as ImageData, { formats: ['Code128'], maxNumberOfSymbols: 1 })
  return found[0]?.text
}

describe('code128', () => {
  it('prečíta sa presne to, čo sa zapísalo', async () => {
    for (const text of ['RT12345678', 'RT00000000', 'ABC-1', 'RT123', '1234']) expect(await read(text)).toBe(text)
  })
  it('každá dvojica číslic a každý znak', async () => {
    for (let from = 0; from < 100; from += 5) {
      const text = `RT${Array.from({ length: 5 }, (_, index) => String(from + index).padStart(2, '0')).join('')}`
      expect(await read(text)).toBe(text)
    }
    for (let from = 32; from < 127; from += 10) {
      const text = `A${String.fromCharCode(...Array.from({ length: Math.min(10, 127 - from) }, (_, index) => from + index))}A`
      expect(await read(text)).toBe(text)
    }
  })
  it('aj najmenší štítok z PDF z mobilu, kde čiary nemajú celý počet bodov', async () => {
    // 192 bodov na palec; najužší štítok má 35 mm.
    const scale = ((35 / 25.4) * 192) / code128('RT12345678').width
    for (const text of ['RT12345678', 'RT90817263', 'RT00451199'])
      for (const offset of [0, 0.25, 0.5, 0.75]) expect(await read(text, scale, offset)).toBe(text)
  })
  it('iné znaky odmietne', () => {
    expect(() => code128('kábel')).toThrow()
  })
})
