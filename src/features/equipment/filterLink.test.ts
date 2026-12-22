import { describe, expect, it } from 'vitest'
import { NO_TASK_FILTER, taskFilterFromLink } from '@/features/tasks/board'
import { equipmentFilterFromLink, filterEquipment, NO_CABLES, NO_CONNECTOR, NO_EQUIPMENT_FILTER, type Equipment } from './model'

const link = (query: string) => equipmentFilterFromLink(new URLSearchParams(query))

const item = (id: string, kind: Equipment['kind'], attributes: Equipment['attributes'] = {}, patch: Partial<Equipment> = {}): Equipment =>
  ({ id, name: id, kind, attributes, manufacturer: '', model: '', serialNumber: '', inventoryNumber: '', macAddress: '', ipAddress: '', status: 'available', caseId: null, categoryId: null, locationId: null, quantity: 1, unitPurchases: {}, links: [], ...patch }) as Equipment

const gear = [
  item('mix', 'audio'),
  item('xlr', 'cable', { connector: 'XLR', lengthM: 10 }),
  item('power', 'cable', { connector: 'PowerCon' }),
  item('spare', 'cable'),
  item('tape', 'consumable'),
  item('broken', 'light', {}, { status: 'in_service' }),
]
const ids = (query: string) => filterEquipment(gear, link(query)!).map((found) => found.id)

describe('odkaz na zoznam techniky s filtrom', () => {
  it('bez parametrov filtra platí zapamätaný filter', () => {
    expect(link('')).toBeNull()
    expect(link('add=license')).toBeNull()
  })

  it('káble ukáže len káble, technika bez káblov ani spotrebný materiál nie', () => {
    expect(link('kind=cable')).toEqual({ ...NO_EQUIPMENT_FILTER, kind: 'cable' })
    expect(ids('kind=cable')).toEqual(['xlr', 'power', 'spare'])
    expect(ids(`kind=${NO_CABLES}`)).toEqual(['mix', 'broken'])
  })

  it('zúži káble podľa konektora aj bez zapísaného', () => {
    expect(ids('kind=cable&connector=XLR')).toEqual(['xlr'])
    expect(ids(`kind=cable&connector=${encodeURIComponent(NO_CONNECTOR)}`)).toEqual(['spare'])
  })

  it('stav, case, kategória a hľadanie; neznámu hodnotu ignoruje', () => {
    expect(ids('status=in_service')).toEqual(['broken'])
    expect(link('case=none&category=c1&q=beam')).toEqual({ ...NO_EQUIPMENT_FILTER, caseId: 'none', categoryId: 'c1', search: 'beam' })
    expect(link('kind=nonsense&status=nonsense')).toEqual(NO_EQUIPMENT_FILTER)
    expect(link('it=licenses')).toEqual({ ...NO_EQUIPMENT_FILTER, kind: 'it', itType: 'licenses' })
  })
})

describe('odkaz na moje úlohy', () => {
  it('po termíne a na doplnenie začínajú od čistého filtra', () => {
    const task = (query: string) => taskFilterFromLink(new URLSearchParams(query))
    expect(task('')).toBeNull()
    expect(task('show=mine')).toEqual(NO_TASK_FILTER)
    expect(task('due=overdue')).toEqual({ ...NO_TASK_FILTER, due: 'overdue' })
    expect(task('fill=1')).toEqual({ ...NO_TASK_FILTER, fill: true })
  })
})
