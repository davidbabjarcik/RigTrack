import { tf } from '@/lib/i18n'
import { useStaff } from './useStaff'

/** Dovetok k potvrdeniu zmazania: vec, ktorá patrí členovi tímu, zmizne len z tejto firmy (0229). */
export function useOwnerNote(companyId: string, staffId: string | null | undefined) {
  const { people } = useStaff(companyId)
  const owner = staffId ? people.find((person) => person.staffId === staffId) : undefined
  return owner?.isMember ? '\n\n' + tf('Patrí: {0}. Zmaže sa len v tejto firme, vlastníkovi ostane v Mojej technike.', owner.name) : ''
}
