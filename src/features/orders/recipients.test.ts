import { describe, expect, it } from 'vitest'
import type { Partner } from '@/features/partners/api'
import { recipients, toWhom } from './recipients'

// Vymyslení ľudia a firmy.
const partner = (id: string, name: string, people: string[] = []) => ({ id, name, contacts: people.map((person) => ({ id: person, name: person, role: 'produkcia', phone: '', email: '' })) }) as unknown as Partner
const known = recipients(
  [{ userId: 'u1', email: 'jano@example.com', fullName: 'Jano Vzorový', role: 'technik' }, { userId: 'u2', email: 'bez.mena@example.com', fullName: '', role: 'viewer' }],
  [partner('p1', 'Ukážková agentúra', ['Eva Vzorová']), partner('p2', 'Klub Vzor')],
)

describe('recipients', () => {
  it('offers members, companies from contacts and their people', () => {
    expect(known.map(({ whom, partnerId }) => [whom, partnerId])).toEqual([
      ['Jano Vzorový', null],
      ['bez.mena@example.com', null],
      ['Ukážková agentúra', 'p1'],
      ['Eva Vzorová (Ukážková agentúra)', 'p1'],
      ['Klub Vzor', 'p2'],
    ])
  })

  it('links a typed name only when it matches a contact', () => {
    expect(toWhom(' klub vzor ', known)).toEqual({ whom: ' klub vzor ', partnerId: 'p2' })
    expect(toWhom('Eva Vzorová (Ukážková agentúra)', known).partnerId).toBe('p1')
    expect(toWhom('Klub', known).partnerId).toBeNull()
    expect(toWhom('Jano Vzorový', known).partnerId).toBeNull()
  })
})
