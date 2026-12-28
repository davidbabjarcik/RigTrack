// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb } from './helpers'

// Migrácia 0230: dobropisy k nákupom, doprava ako druh položky, presná suma a zľava z dokladu.

let t: Awaited<ReturnType<typeof createTestDb>>
let companyA: string
let companyB: string
let order: string
let foreignOrder: string

const createOrder = async (user: string, company: string, order: object, items: object[]) =>
  (await t.as(user, 'select public.create_order($1, $2::jsonb, $3::jsonb) as id', [company, JSON.stringify({ supplier: 'Ukážkový obchod', ordered_at: '2026-10-01', ...order }), JSON.stringify(items)]))[0].id as string

const credit = (user: string, company: string, orderId: string, amount: number, number = '') =>
  t.as(user, `insert into public.order_credits (company_id, order_id, credit_number, credited_on, amount, goods_returned) values ($1, $2, $3, '2026-10-20', $4, true) returning id`, [company, orderId, number, amount])

const overview = async (id: string) => (await t.as('admin', 'select total, shipping, discount, credited from public.orders_overview where id = $1', [id]))[0]

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['admin', 'skladnik', 'technik', 'viewer', 'outsider']) await t.signUp(name, `${name}@example.com`)
  companyA = (await t.as('admin', `select public.create_company('A') as id`))[0].id
  companyB = (await t.as('outsider', `select public.create_company('B') as id`))[0].id
  for (const role of ['skladnik', 'technik', 'viewer']) {
    await t.rows('insert into public.company_members (company_id, user_id, role) values ($1, $2, $3)', [companyA, t.users[role], role])
  }
  order = await createOrder('skladnik', companyA, { order_number: 'F-1', document_total: 99.98, discount: 3 }, [
    { name: 'Svetlo', quantity: 3, unit_price: 30, mode: 'bulk' },
    { name: 'Doprava', quantity: 1, unit_price: 10, mode: 'shipping' },
  ])
  foreignOrder = await createOrder('outsider', companyB, {}, [{ name: 'Cudzie', quantity: 1, unit_price: 5, mode: 'none' }])
})

describe('purchase totals', () => {
  it('keeps the exact document total, the discount and the shipping cost', async () => {
    expect(await overview(order)).toEqual({ total: '99.98', shipping: '10.00', discount: '3.00', credited: '0.00' })
  })

  it('adds up the lines when the document total is unknown', async () => {
    const id = await createOrder('admin', companyA, {}, [{ name: 'Hák', quantity: 4, unit_price: 2.5, mode: 'none' }])
    expect(await overview(id)).toEqual({ total: '10.00', shipping: '0.00', discount: '0.00', credited: '0.00' })
  })

  it('does not turn shipping into equipment', async () => {
    expect(await t.rows(`select name, quantity from public.equipment where company_id = $1`, [companyA])).toEqual([{ name: 'Svetlo', quantity: 3 }])
  })

  it('keeps a set header and a replacement out of equipment, but lets them be linked later', async () => {
    const count = () => t.as('admin', 'select count(*)::int as n from public.equipment where company_id = $1', [companyA])
    const before = await count()
    const id = await createOrder('admin', companyA, {}, [{ name: 'Sada kolies', quantity: 1, unit_price: 20, mode: 'covered' }])
    expect(await count()).toEqual(before)
    const [{ id: item }] = await t.as('admin', 'select id from public.order_items where order_id = $1', [id])
    const [{ id: gear }] = await t.as('admin', 'select id from public.equipment where company_id = $1 limit 1', [companyA])
    await t.as('admin', `select public.link_order_item($1, $2, '{}')`, [item, gear])
    expect(await t.as('admin', 'select mode from public.order_items where id = $1', [item])).toEqual([{ mode: 'link' }])
    await t.as('admin', 'select public.unlink_order_item($1, $2)', [item, gear])
  })

  it('rejects an unknown item mode and a negative total', async () => {
    await expect(createOrder('admin', companyA, {}, [{ name: 'X', quantity: 1, unit_price: 1, mode: 'gift' }])).rejects.toThrow(/order_items_mode_check|Neznámy režim/)
    await expect(createOrder('admin', companyA, { document_total: -1 }, [{ name: 'X', quantity: 1, unit_price: 1 }])).rejects.toThrow(/document_total/)
  })
})

describe('credit notes', () => {
  it('lets a stock keeper add credit notes and lowers the price of the purchase', async () => {
    await credit('skladnik', companyA, order, 20.5, 'D-1')
    await credit('admin', companyA, order, 9.5, 'D-2')
    expect(await overview(order)).toMatchObject({ total: '99.98', credited: '30.00' })
    // Počet kusov sa dobropisom nemení.
    expect(await t.rows(`select quantity from public.equipment where name = 'Svetlo'`)).toEqual([{ quantity: 3 }])
  })

  it('refuses the same credit note twice, but allows it on another purchase', async () => {
    await expect(credit('admin', companyA, order, 20.5, 'd-1')).rejects.toThrow(/order_credits_number_idx/)
    const other = await createOrder('admin', companyA, {}, [{ name: 'Kábel', quantity: 1, unit_price: 8, mode: 'none' }])
    expect(await credit('admin', companyA, other, 1, 'D-1')).toHaveLength(1)
  })

  it('refuses a zero or negative amount and items that are not a list', async () => {
    await expect(credit('admin', companyA, order, 0)).rejects.toThrow(/amount/)
    await expect(credit('admin', companyA, order, -5)).rejects.toThrow(/amount/)
    await expect(t.as('admin', `insert into public.order_credits (company_id, order_id, credited_on, amount, items) values ($1, $2, '2026-10-20', 1, '{"a": 1}')`, [companyA, order])).rejects.toThrow(/items/)
  })

  it('hides credit notes from technik, viewer and other companies', async () => {
    for (const user of ['technik', 'viewer', 'outsider']) {
      expect(await t.as(user, 'select 1 from public.order_credits where company_id = $1', [companyA])).toEqual([])
      await expect(credit(user, companyA, order, 1)).rejects.toThrow(/row-level security/)
      expect(await t.as(user, 'delete from public.order_credits where company_id = $1 returning id', [companyA])).toEqual([])
    }
    await expect(t.as(null, 'select 1 from public.order_credits')).rejects.toThrow(/permission denied/)
  })

  it('refuses a purchase of another company and any later change', async () => {
    await expect(credit('admin', companyA, foreignOrder, 1)).rejects.toThrow(/foreign key/)
    await expect(credit('admin', companyB, foreignOrder, 1)).rejects.toThrow(/row-level security/)
    await expect(t.as('admin', 'update public.order_credits set amount = 1 where company_id = $1', [companyA])).rejects.toThrow(/permission denied/)
  })

  it('writes the credit note to the change history and deletes it with the purchase', async () => {
    expect((await t.rows(`select 1 from public.audit_log where entity = 'order_credits' and action = 'insert' and company_id = $1`, [companyA])).length).toBeGreaterThan(0)
    const [removed] = await t.as('skladnik', `delete from public.order_credits where order_id = $1 and credit_number = 'D-2' returning id`, [order])
    expect(removed.id).toBeTruthy()
    expect(await overview(order)).toMatchObject({ credited: '20.50' })
    await t.as('admin', 'delete from public.orders where id = $1', [order])
    expect(await t.rows('select 1 from public.order_credits where order_id = $1', [order])).toEqual([])
  })
})
