import { describe, expect, it } from 'vitest'
import type { PackCheck } from '@/features/pack/api'
import { packCheckFor, packItem } from './packChecks'

const check = (id: string, phase: 'out' | 'back', caseId: string | null, equipmentId: string | null): PackCheck => ({ id, phase, caseId, equipmentId, checkedByName: 'Ukážkový technik', checkedAt: '2026-12-04T10:00:00Z' })

describe('odškrtnutia kusov v pláne nakladania', () => {
  it('case aj technika mimo cases (rozdelená na kusy) sa hľadajú v správnej fáze', () => {
    expect(packItem('c1')).toEqual({ caseId: 'c1' })
    expect(packItem('eq:e1#2')).toEqual({ equipmentId: 'e1' })
    const checks = [check('a', 'out', 'c1', null), check('b', 'back', null, 'e1')]
    expect(packCheckFor(checks, 'c1', 'out')?.id).toBe('a')
    expect(packCheckFor(checks, 'c1', 'back')).toBeUndefined()
    expect(packCheckFor(checks, 'eq:e1#1', 'back')?.id).toBe('b')
    expect(packCheckFor(checks, 'eq:e1#1', 'out')).toBeUndefined()
  })
})
