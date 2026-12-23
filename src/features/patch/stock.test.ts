import { describe, expect, it } from 'vitest'
import type { Equipment } from '@/features/equipment/model'
import { missingStands, overusedPieces, pieceFree, standFree, stockOf, stockProblem } from './stock'

const item = (id: string, quantity: number, attributes: Equipment['attributes'], status: Equipment['status'] = 'available') =>
  ({ id, name: id, quantity, trackUnits: false, unitIds: [], status, attributes }) as Parameters<typeof stockOf>[0][number]

const tall = item('tall', 2, { audioType: 'mic_stand', standSize: 'tall' })
const unknown = item('unknown', 1, { audioType: 'mic_stand' })
const sm58 = item('sm58', 2, { audioType: 'microphone' })
const set = item('set', 1, { audioType: 'wireless', wirelessTxs: [{ kind: 'handheld', model: 'T', count: 2 }, { kind: 'bodypack', model: 'B', count: 1 }] })
const lines = (...stands: string[]) => stands.map((stand) => ({ stand }))

describe('zásoby pre input list', () => {
  it('počíta mikrofóny po kusoch, bezdrôtový systém po vysielačoch a predanú techniku vôbec', () => {
    const stock = stockOf([tall, unknown, sm58, set, item('old', 5, { audioType: 'microphone' }, 'sold'), item('di', 1, { audioType: 'di' })])
    expect([...stock.pieces]).toEqual([['sm58', 2], ['set', 3]])
    expect(stock.stands).toEqual({ tall: 2, short: 0, clamp: 0, other: 1 })
  })

  it('stojany: nízky nemá, takže prejde len na stojane bez druhu; klipsy sa bez záznamu nestrážia', () => {
    const stock = stockOf([tall, unknown])
    expect(standFree('short', lines(), stock)).toBe(true)
    expect(standFree('short', lines('short'), stock)).toBe(false)
    expect(standFree('tall', lines('tall', 'tall'), stock)).toBe(true)
    expect(standFree('tall', lines('tall', 'tall', 'short'), stock)).toBe(false)
    expect(standFree('clamp', lines('clamp', 'clamp'), stock)).toBe(true)
    expect(standFree('none', lines('short', 'short'), stock)).toBe(true)
    expect(missingStands(lines('short', 'short', 'tall'), stock)).toEqual({ total: 1, sizes: [{ size: 'short', used: 2, have: 0 }] })
  })

  it('bez druhu stojana vo firme sa nestráži nič; bez nízkeho stojana sa nízky nedá pridať', () => {
    expect(standFree('short', lines('short', 'short'), stockOf([sm58]))).toBe(true)
    expect(standFree('short', lines(), stockOf([tall]))).toBe(false)
  })

  it('mikrofón po vyčerpaní kusov už nie je voľný, iná technika sa nestráži', () => {
    const stock = stockOf([sm58])
    expect(pieceFree('sm58', ['sm58'], stock)).toBe(true)
    expect(pieceFree('sm58', ['sm58', 'sm58'], stock)).toBe(false)
    expect(pieceFree('di', ['di', 'di'], stock)).toBe(true)
    expect([...overusedPieces(['sm58', 'sm58', 'sm58', null], stock)]).toEqual([['sm58', 3]])
  })

  it('uloženie zastaví len to, čo pribudlo nad zásoby', () => {
    const stock = stockOf([tall, sm58])
    const line = (stand: string, equipmentId: string | null = null) => ({ stand, equipmentId })
    const over = [line('short', 'sm58'), line('', 'sm58'), line('', 'sm58')]
    expect(stockProblem(over, over, [], stock, (id) => id)).toBeNull()
    expect(stockProblem(over, [...over, line('', 'sm58')], [], stock, (id) => id)).toContain('sm58: v liste 4×, vo firme len 2 ks')
    expect(stockProblem([], [line('short')], [], stock, (id) => id)).toBe('Nízky stojan: v liste 1×, vo firme len 0 ks')
    // Mikrofón použitý vo výstupoch sa ráta tiež.
    expect(stockProblem([], [line('', 'sm58')], ['sm58', 'sm58'], stock, (id) => id)).toContain('v liste 3×')
  })
})
