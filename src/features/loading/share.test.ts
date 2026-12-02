import { describe, expect, it } from 'vitest'
import { planLoading, type CargoSpace, type Parcel } from './model'
import { loadingSnapshot, sharedSpace } from './share'

const VAN: CargoSpace = { id: 'van', name: 'Ukážková dodávka', payloadKg: 1000, length: 300, width: 170, height: 180, obstacles: [{ label: 'Podbeh', x: 200, y: 0, z: 0, length: 60, width: 20, height: 30 }] }
const parcel = (id: string, name: string): Parcel => ({ id, name, length: 60, width: 40, height: 40, weightKg: 12 })

describe('snímka plánu nakladania na zdieľanie', () => {
  it('berie vozidlá, kusy v poradí nakladania, voľby a nezmestené kusy', () => {
    const plan = planLoading([VAN], [{ ...parcel('a', 'Case A'), place: 'doors' }, parcel('b', 'Case B'), { ...parcel('c', 'Obrovský'), length: 900 }])
    const snapshot = loadingSnapshot(plan, { places: { a: 'doors' }, vehicles: { b: 'van' }, excluded: [] }, (item) => item.reason)
    expect(snapshot.unplaced).toEqual(['Obrovský – too-big'])
    expect(snapshot.vehicles).toHaveLength(1)
    const [vehicle] = snapshot.vehicles
    expect(vehicle).toMatchObject({ name: 'Ukážková dodávka', length: 300, payload_kg: 1000, weight_kg: 24 })
    expect(vehicle.obstacles).toEqual([{ label: 'Podbeh', x: 200, y: 0, z: 0, length: 60, width: 20, height: 30 }])
    // Case A je pri dverách, teda posledný v poradí.
    expect(vehicle.placements.map((item) => [item.name, item.spot, item.pinned])).toEqual([
      ['Case B', null, true],
      ['Case A', 'doors', false],
    ])
    expect(Object.keys(vehicle.placements[0]).sort()).toEqual(['height', 'length', 'name', 'on', 'pinned', 'rotated', 'spot', 'weight_kg', 'width', 'x', 'y', 'z'])
  })

  it('zo zdieľaných údajov zostaví priestor a kusy na nákres', () => {
    const plan = planLoading([VAN], [parcel('a', 'Case A')])
    const { space, placements } = sharedSpace(loadingSnapshot(plan, { places: {}, vehicles: {}, excluded: [] }, () => '').vehicles[0], 2)
    expect(space).toMatchObject({ id: 'shared-2', name: 'Ukážková dodávka', payloadKg: 1000, length: 300 })
    expect(placements).toEqual([{ ...plan.loads[0].placements[0], id: 'p0' }])
  })
})
