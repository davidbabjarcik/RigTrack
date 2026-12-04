import { describe, expect, it } from 'vitest'
import type { Equipment } from '@/features/equipment/model'
import { compareVersions, firmwareUrlAllowed, matchesModel, modelOverview, modelSuggestions, versionParts, type FirmwareModel } from './firmware'

const item = (patch: Partial<Equipment>): Equipment => ({
  id: '1',
  name: 'Ukážkový prijímač',
  kind: 'audio',
  attributes: {},
  macAddress: '',
  ipAddress: '',
  serviceIntervalMonths: null,
  lastServiceOn: null,
  hoursIntervalMonths: null,
  operatingHours: null,
  hoursReadOn: null,
  photoPath: '',
  categoryId: null,
  locationId: null,
  caseId: null,
  labelRole: null,
  minQuantity: null,
  trackUnits: false,
  unitIds: [],
  rentalPrice: null,
  quantity: 1,
  manufacturer: 'Ukážka Audio',
  model: 'RX-4',
  serialNumber: '',
  inventoryNumber: '',
  status: 'available',
  note: '',
  updatedAt: '2026-01-01T00:00:00Z',
  ...patch,
})

const model: FirmwareModel = {
  id: 'm1',
  manufacturer: 'ukážka audio',
  model: 'RX-4',
  latestVersion: '2.10.1',
  url: '',
  note: '',
  checkStatus: 'new',
  checkedAt: null,
  detectedVersion: null,
  pending: false,
}

describe('firmware versions', () => {
  it('compares versions number by number', () => {
    expect(versionParts('v2.10.3 build 7')).toEqual([2, 10, 3, 7])
    expect(compareVersions('2.10', '2.9')).toBeGreaterThan(0)
    expect(compareVersions('1.2', '1.2.1')).toBeLessThan(0)
    expect(compareVersions('v1.2.0', '1.2.0')).toBe(0)
  })

  it('allows only https pages of known manufacturers', () => {
    expect(firmwareUrlAllowed('https://github.com/ukazka/releases')).toBe(true)
    expect(firmwareUrlAllowed('https://github.com')).toBe(true)
    expect(firmwareUrlAllowed('http://github.com/')).toBe(false)
    expect(firmwareUrlAllowed('https://evilgithub.com/')).toBe(false)
    expect(firmwareUrlAllowed('https://github.com.example.org/')).toBe(false)
    expect(firmwareUrlAllowed('https://user@github.com/')).toBe(false)
    expect(firmwareUrlAllowed('https://github.com:8443/')).toBe(false)
    expect(firmwareUrlAllowed('nie je adresa')).toBe(false)
  })
})

describe('firmware overview', () => {
  it('matches manufacturer and model without case and diacritics; empty model = whole manufacturer', () => {
    expect(matchesModel(item({ manufacturer: 'Ukazka audio ', model: 'rx-4' }), model)).toBe(true)
    expect(matchesModel(item({ model: 'RX-8' }), model)).toBe(false)
    expect(matchesModel(item({ model: 'RX-8' }), { ...model, model: '' })).toBe(true)
  })

  it('counts units behind and unknown – per unit or by whole item', () => {
    const equipment = [
      item({ id: 'a', trackUnits: true, quantity: 3 }),
      item({ id: 'b', quantity: 2 }),
      item({ id: 'c', quantity: 1 }),
      item({ id: 'x', model: 'Iný' }),
    ]
    const entries = [
      { equipmentId: 'a', unit: 0, version: '2.9.0', updatedOn: '2026-11-01' },
      { equipmentId: 'a', unit: 2, version: '2.10.1', updatedOn: '2026-12-01' },
      { equipmentId: 'b', unit: 0, version: '2.10.1', updatedOn: '2026-12-01' },
    ]
    const overview = modelOverview(model, equipment, entries)
    expect(overview.items.map((entry) => entry.item.id)).toEqual(['a', 'b', 'c'])
    // a: #1 a #3 zdedia 2.9.0 (pozadu), #2 má 2.10.1; b: 2 ks aktuálne; c: bez verzie.
    expect(overview.items[0].units.map((unit) => [unit.unit, unit.version, unit.behind])).toEqual([
      [1, '2.9.0', true],
      [2, '2.10.1', false],
      [3, '2.9.0', true],
    ])
    expect(overview).toMatchObject({ total: 6, behind: 2, unknown: 1 })
  })

  it('without a latest version nothing is behind', () => {
    const overview = modelOverview({ ...model, latestVersion: '' }, [item({})], [{ equipmentId: '1', unit: 0, version: '1.0', updatedOn: '2026-12-01' }])
    expect(overview.behind).toBe(0)
  })

  it('suggests untracked models from equipment, most pieces first, without cables', () => {
    const equipment = [
      item({ id: 'a', quantity: 2 }),
      item({ id: 'b', manufacturer: 'Ukážka Light', model: 'Wash 7', kind: 'light', quantity: 8 }),
      item({ id: 'c', manufacturer: 'Ukážka Cable', model: 'XLR 10', kind: 'cable', quantity: 40 }),
      item({ id: 'd', manufacturer: '', model: 'bez výrobcu' }),
    ]
    expect(modelSuggestions(equipment, [model])).toEqual([{ manufacturer: 'Ukážka Light', model: 'Wash 7', count: 8 }])
  })
})
