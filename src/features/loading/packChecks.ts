import type { PackCheck, PackPhase } from '@/features/pack/api'

/** Položka pack listu pre kus v pláne: case, alebo technika mimo cases („eq:<id>#<kus>“ – odškrtáva sa celá). */
export function packItem(placementId: string): { caseId?: string; equipmentId?: string } {
  return placementId.startsWith('eq:') ? { equipmentId: placementId.slice(3).split('#')[0] } : { caseId: placementId }
}

/** Odškrtnutie kusu v danej fáze (tie isté záznamy ako v pack liste). */
export function packCheckFor(checks: PackCheck[], placementId: string, phase: PackPhase): PackCheck | undefined {
  const item = packItem(placementId)
  return checks.find((check) => check.phase === phase && (item.caseId ? check.caseId === item.caseId : check.equipmentId === item.equipmentId))
}
