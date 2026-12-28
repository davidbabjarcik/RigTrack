import { describe, expect, it } from 'vitest'
import { enqueue, enqueueUnit, mergeChecks, type PendingTick } from './offline'

const tick = (patch: Partial<PendingTick>): PendingTick => ({ rowKey: 'e:x', equipmentId: 'x', phase: 'out', checked: true, at: '2026-11-10T08:00:00Z', ...patch })
const check = (patch: object) => ({ id: 'c1', equipmentId: 'x', caseId: null, phase: 'out' as const, checkedByName: 'Jano', checkedAt: '2026-11-10T07:00:00Z', ...patch })

describe('offline pack list', () => {
  it('keeps only the newest change of a row and phase', () => {
    const queue = enqueue(enqueue([], tick({ checked: true })), tick({ checked: false }))
    expect(queue).toHaveLength(1)
    expect(queue[0].checked).toBe(false)
    expect(enqueue(queue, tick({ phase: 'back' }))).toHaveLength(2)
  })

  it('shows pending ticks and hides pending unticks', () => {
    expect(mergeChecks([], [tick({})])).toEqual([expect.objectContaining({ id: 'pending', equipmentId: 'x', checkedByName: 'čaká na odoslanie' })])
    expect(mergeChecks([check({})], [tick({ checked: false })])).toEqual([])
    expect(mergeChecks([check({})], [tick({ checked: true })])).toEqual([check({})])
    expect(mergeChecks([check({ phase: 'back' })], [tick({ checked: false })])).toEqual([check({ phase: 'back' })])
  })
})

describe('pending ticks of hired gear', () => {
  it('does not mix them with own items', () => {
    const hired = tick({ rowKey: 'h:h1', equipmentId: undefined, hiredId: 'h1' })
    expect(mergeChecks([check({})], [hired])).toEqual([check({}), expect.objectContaining({ id: 'pending', hiredId: 'h1' })])
    const stored = check({ id: 'out:h1', equipmentId: null, hiredId: 'h1' })
    expect(mergeChecks([stored, check({})], [{ ...hired, checked: false }])).toEqual([check({})])
  })
})

describe('pending pieces', () => {
  it('keeps each scanned piece once per phase', () => {
    const one = { equipmentId: 'b', unit: 7, phase: 'out' as const }
    const queue = enqueueUnit(enqueueUnit([], one), one)
    expect(queue).toEqual([one])
    expect(enqueueUnit(queue, { ...one, phase: 'back' })).toHaveLength(2)
  })
})
