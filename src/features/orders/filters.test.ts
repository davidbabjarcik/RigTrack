import { describe, expect, it } from 'vitest'
import { filterOrders, netTotal, NO_ORDER_FILTER, orderFilterFromLink, ordersLink, orderStats, othersOf, ourCost, supplierNames, type OrderSummary } from './model'

const order = (patch: Partial<OrderSummary>): OrderSummary => ({
  id: patch.id ?? 'o',
  source: 'shop',
  supplier: 'Thomann',
  seller: '',
  photoPath: '',
  orderNumber: '',
  orderedAt: '2026-03-01',
  currency: 'EUR',
  note: '',
  itemCount: 1,
  total: 100,
  createdAt: '2026-03-01T10:00:00Z',
  orderedBy: 'u1',
  forUs: true,
  forWhom: '',
  addToStock: true,
  hasInvoice: true,
  ...patch,
})

const orders = [
  order({ id: 'a', total: 50, orderedAt: '2026-01-10', createdAt: '2026-05-01T00:00:00Z' }),
  order({ id: 'b', total: 300, orderedAt: '2026-02-10', orderedBy: 'u2', supplier: 'Bazoš.sk', source: 'marketplace' }),
  order({ id: 'c', total: 20, orderedAt: '2025-12-24', forUs: false, forWhom: 'Klient', hasInvoice: false }),
]

describe('filterOrders', () => {
  it('sorts by price and by when they were added', () => {
    expect(filterOrders(orders, { ...NO_ORDER_FILTER, sort: 'total_desc' }).map((o) => o.id)).toEqual(['b', 'a', 'c'])
    expect(filterOrders(orders, { ...NO_ORDER_FILTER, sort: 'total_asc' }).map((o) => o.id)).toEqual(['c', 'a', 'b'])
    expect(filterOrders(orders, { ...NO_ORDER_FILTER, sort: 'created_desc' })[0].id).toBe('a')
    expect(filterOrders(orders, NO_ORDER_FILTER).map((o) => o.id)).toEqual(['b', 'a', 'c'])
  })

  it('filters by orderer, recipient, year and flags', () => {
    expect(filterOrders(orders, { ...NO_ORDER_FILTER, orderedBy: 'u2' }).map((o) => o.id)).toEqual(['b'])
    expect(filterOrders(orders, { ...NO_ORDER_FILTER, forWhom: 'others' }).map((o) => o.id)).toEqual(['c'])
    expect(filterOrders(orders, { ...NO_ORDER_FILTER, year: '2026', forWhom: 'us' })).toHaveLength(2)
    expect(filterOrders(orders, { ...NO_ORDER_FILTER, flag: 'noInvoice' }).map((o) => o.id)).toEqual(['c'])
    expect(filterOrders(orders, { ...NO_ORDER_FILTER, search: 'bazos' }).map((o) => o.id)).toEqual(['b'])
  })
})

describe('orderStats', () => {
  it('counts orders for others separately', () => {
    const stats = orderStats(orders)
    expect(stats.totals).toEqual({ EUR: 350 })
    expect(stats.forOthers).toEqual({ EUR: 20 })
    expect(stats.byMonth.map((row) => row.month)).toEqual(['2026-02', '2026-01'])
    expect(stats.bySupplier[0].name).toBe('Bazoš.sk')
    expect(stats.byOrderer.map((row) => row.id)).toEqual(['u2', 'u1'])
  })

  it('adds up shipping, credit notes, discounts and the top shop by year', () => {
    const stats = orderStats([
      order({ id: '1', orderedAt: '2025-02-01', total: 100, shipping: 10 }),
      order({ id: '2', orderedAt: '2026-02-01', total: 200, shipping: 5.1, discount: 20, credited: 50 }),
      order({ id: '3', orderedAt: '2026-03-01', total: 300, supplier: 'Iný obchod', shipping: 5.2 }),
      order({ id: '4', orderedAt: '2026-04-01', total: 160, supplier: 'THOMANN ' }),
      order({ id: '5', orderedAt: '2026-05-01', total: 40, currency: 'CZK' }),
    ])
    expect(stats.byYear).toEqual([
      { year: '2026', count: 4, totals: { EUR: 610, CZK: 40 }, shipping: { EUR: 10.3 }, credited: { EUR: 50 }, discount: { EUR: 20 }, topSupplier: 'Thomann' },
      { year: '2025', count: 1, totals: { EUR: 100 }, shipping: { EUR: 10 }, credited: {}, discount: {}, topSupplier: 'Thomann' },
    ])
    // Ten istý obchod napísaný inak je jeden riadok.
    expect(stats.bySupplier.map((row) => [row.name, row.count])).toEqual([['Thomann', 4], ['Iný obchod', 1]])
    expect(stats).toMatchObject({ oursCount: 5, shipping: { EUR: 20.3 }, credited: { EUR: 50 } })
  })

  it('counts what was bought for others, also single items of a purchase', () => {
    const mixed = order({ id: 'm', total: 100, credited: 10, others: [{ whom: 'Klub', partnerId: 'p1', amount: 30 }, { whom: 'Jano', partnerId: null, amount: 5 }] })
    const whole = order({ id: 'w', total: 80, credited: 20, forUs: false, forWhom: 'Peter (Klub)', forPartnerId: 'p1', others: [] })
    expect([netTotal(mixed), ourCost(mixed), othersOf(whole)]).toEqual([90, 55, [{ whom: 'Peter (Klub)', partnerId: 'p1', amount: 60 }]])

    const stats = orderStats([mixed, whole, order({ id: 'j', total: 10, forUs: false, forWhom: 'jano' })])
    expect(stats).toMatchObject({ oursCount: 1, totals: { EUR: 55 }, forOthers: { EUR: 105 } })
    // Firma z kontaktov aj jej človek sú spolu, ručne písané mená bez ohľadu na veľkosť písmen.
    expect(stats.byRecipient).toEqual([
      { name: 'Klub', partnerId: 'p1', count: 2, totals: { EUR: 90 } },
      { name: 'Jano', partnerId: null, count: 2, totals: { EUR: 15 } },
    ])
  })
})

describe('links from statistics', () => {
  it('opens the list with the same filter the number was counted with', () => {
    const filter = (link: string) => orderFilterFromLink(new URLSearchParams(link.split('?')[1]))
    expect(ordersLink({ year: '', supplier: undefined })).toBe('/orders')
    expect(filter(ordersLink({ supplier: 'Ďalší & obchod', year: '2026', flag: 'shipping' }))).toMatchObject({ supplier: 'Ďalší & obchod', year: '2026', flag: 'shipping', forWhom: '' })
    expect(filter(ordersLink({ for: 'others', q: 'Jano', by: 'u2' }))).toMatchObject({ forWhom: 'others', search: 'Jano', orderedBy: 'u2' })
    expect(filter('/orders?year=26&flag=nonsense&for=me')).toEqual(NO_ORDER_FILTER)
    expect(orderFilterFromLink(new URLSearchParams('restock=1'))).toBeNull()
  })

  it('finds purchases by shop, shipping and the person an item was for', () => {
    const list = [order({ id: 'x', supplier: 'thomann', shipping: 5 }), order({ id: 'y', supplier: 'Iný obchod', others: [{ whom: 'Ján Šikovný', partnerId: null, amount: 1 }] })]
    const ids = (patch: object) => filterOrders(list, { ...NO_ORDER_FILTER, ...patch }).map((found) => found.id)
    expect(ids({ supplier: 'Thomann ' })).toEqual(['x'])
    expect(ids({ flag: 'shipping' })).toEqual(['x'])
    expect(ids({ forWhom: 'others' })).toEqual(['y'])
    expect(ids({ search: 'jan sikovny' })).toEqual(['y'])
    // Nákup, z ktorého bola len časť pre iných, ostáva aj medzi našimi.
    expect(ids({ forWhom: 'us' })).toEqual(['x', 'y'])
    expect(supplierNames([...list, order({ id: 'z', supplier: 'THOMANN' })])).toEqual(['Iný obchod', 'THOMANN'])
  })
})
