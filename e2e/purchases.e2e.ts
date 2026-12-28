import { expect, test, type Page } from '@playwright/test'
import { COMPANY_ID, USER_ID, fakeBackend, signIn } from './fakeBackend'
import { thomannPdf } from './thomannPdf'

// Nákupy: viac faktúr a dobropisov naraz, dobropis ručne, nákup, ktorý nebol pre nás, a štatistiky. Všetko vymyslené.
const id = (suffix: string) => `00000000-0000-4000-8000-0000000000${suffix}`
const purchase = (suffix: string, supplier: string, number: string, date: string, total: number, extra: object = {}) => ({
  id: id(suffix), company_id: COMPANY_ID, source: 'shop', supplier, seller: '', photo_path: '', order_number: number, ordered_at: date, currency: 'EUR', note: '', item_count: 2, total,
  created_at: `${date}T10:00:00Z`, ordered_by: USER_ID, for_us: true, for_whom: '', add_to_stock: true, has_invoice: true,
  shipping: 0, discount: 0, credited: 0, for_partner_id: null, edited_at: null, edited_by_name: '', others: [], ...extra,
})
const item = (suffix: string, position: number, name: string, code: string, quantity: number, price: number, mode: string) => ({
  id: id(suffix), position, name, article_number: code, quantity, unit_price: price, category_id: null, mode,
  for_us: true, for_whom: '', for_partner_id: null, edited_at: null, edited_by_name: '', order_item_equipment: [],
})
const gear = (suffix: string, name: string, quantity: number) => ({
  id: id(suffix), name, kind: 'light', category_id: null, location_id: null, case_id: null, label_role: 'main', quantity, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {}, attributes: {},
})
const year = new Date().getFullYear()
const partner = { id: id('d1'), company_id: COMPANY_ID, name: 'Ukážkový kultúrny dom', ico: '', dic: '', address: '', uses_app: false, note: '', legal_name: '', ic_dph: '', ceo: '' }

const fixtures = {
  orders_overview: [
    purchase('a1', 'Ukážkový obchod', 'UK-1', `${year}-02-10`, 310, { shipping: 10 }),
    purchase('a2', 'Druhý obchod', 'DR-7', `${year}-01-05`, 90),
  ],
  order_items: [item('b1', 0, 'Vzorka reflektor', '900001', 3, 80, 'bulk'), item('b2', 1, 'Vzorka stojan', '900002', 1, 60, 'separate'), item('b3', 2, 'Doprava', '', 1, 10, 'shipping')],
  equipment_purchases: [
    { order_id: id('a1'), order_item_id: id('b1'), equipment_id: id('e1'), quantity: 3, unit_numbers: [] },
    { order_id: id('a1'), order_item_id: id('b2'), equipment_id: id('e2'), quantity: 1, unit_numbers: [] },
  ],
  equipment: [gear('e1', 'Ukážkový reflektor', 5), gear('e2', 'Ukážkový stojan', 1)],
  partners: [partner],
  partner_contacts: [],
}

/** Telá zápisov, ktoré appka poslala na danú adresu. */
function sent(page: Page, path: string) {
  const bodies: Record<string, unknown>[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === `/rest/v1/${path}`) bodies.push(request.postDataJSON())
  })
  return bodies
}

async function open(page: Page, path: string, data: Record<string, unknown[]> = fixtures) {
  await signIn(page)
  await fakeBackend(page, data)
  await page.goto(path)
}

const pdf = (name: string, document: Parameters<typeof thomannPdf>[0]) => ({ name, mimeType: 'application/pdf', buffer: thomannPdf(document) })
const chooseFiles = (page: Page, files: { name: string; mimeType: string; buffer: Buffer }[]) => page.getByLabel('PDF faktúry a dobropisy').setInputFiles(files)

test('viac faktúr a dobropis naraz: každá faktúra je nákup a dobropis patrí k svojej', async ({ page }) => {
  const orders = sent(page, 'rpc/create_order')
  const credits = sent(page, 'order_credits')
  await open(page, '/orders/new', { ...fixtures, orders_overview: [], 'rpc:create_order': [id('f1'), id('f2')] })
  await chooseFiles(page, [
    pdf('dobropis.pdf', { number: '95000001', date: `${year}-03-20`, creditFor: '91000001', lines: [{ code: '900011', name: 'Vzorka reflektor', quantity: 1, price: 50 }] }),
    pdf('druha.pdf', { number: '91000002', date: `${year}-03-10`, lines: [{ code: '900013', name: 'Vzorka mikrofon', quantity: 1, price: 99.9 }] }),
    pdf('prva.pdf', {
      number: '91000001', date: `${year}-03-01`, discount: 5,
      lines: [
        { code: '900011', name: 'Vzorka reflektor', quantity: 4, price: 50 },
        { code: '900012', name: 'Vzorka stojan', quantity: 1, price: 50 },
        { code: '10', name: 'Shipping', quantity: 1, price: 9.9 },
      ],
    }),
    { name: 'poznamky.pdf', mimeType: 'application/pdf', buffer: Buffer.from('toto nie je PDF') },
  ])

  await expect(page.getByText('Vynechané (1)')).toBeVisible()
  await expect(page.getByText(/Vybrané: faktúry 2 za 354,80\s€, dobropisy 1 za 50,00\s€/)).toBeVisible()
  await page.getByRole('button', { name: 'Uložiť vybrané (3)' }).click()
  await expect(page.getByText(/Uložené: faktúry 2 za 354,80\s€, dobropisy 1 za 50,00\s€/)).toBeVisible()

  // Staršia faktúra ide prvá, aby počty v technike išli za sebou; suma je tá z dokladu.
  expect(orders.map((body) => (body._order as { order_number: string }).order_number)).toEqual(['91000001', '91000002'])
  expect(orders[0]._company_id).toBe(COMPANY_ID)
  expect(orders[0]._order).toMatchObject({ supplier: 'Thomann', ordered_at: `${year}-03-01`, document_total: 254.9, discount: 5 })
  expect((orders[0]._items as { article_number: string; quantity: number; mode: string }[]).map((line) => [line.article_number, line.quantity, line.mode])).toEqual([
    ['900011', 4, 'bulk'],
    ['900012', 1, 'separate'],
    ['', 1, 'shipping'],
  ])
  expect(credits).toHaveLength(1)
  expect(credits[0]).toMatchObject({ company_id: COMPANY_ID, order_id: id('f1'), credit_number: '95000001', credited_on: `${year}-03-20`, amount: 50 })
  await expect(page.getByRole('link', { name: 'Faktúra 91000001' })).toHaveAttribute('href', new RegExp(`/orders/${id('f1')}$`))
})

test('faktúra, ktorú firma už má, sa druhýkrát neuloží', async ({ page }) => {
  await open(page, '/orders/new', { ...fixtures, orders_overview: [purchase('a3', 'Thomann', '91000001', `${year}-03-01`, 99.9)] })
  await chooseFiles(page, [
    pdf('prva.pdf', { number: '91000001', date: `${year}-03-01`, lines: [{ code: '900013', name: 'Vzorka mikrofon', quantity: 1, price: 99.9 }] }),
    pdf('druha.pdf', { number: '91000002', date: `${year}-03-10`, lines: [{ code: '900013', name: 'Vzorka mikrofon', quantity: 1, price: 99.9 }] }),
  ])
  await expect(page.getByText(/už je v objednávkach/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Uložiť vybrané (1)' })).toBeVisible()
})

test('dobropis sa dá k nákupu pripísať ručne', async ({ page }) => {
  const credits = sent(page, 'order_credits')
  await open(page, `/orders/${id('a1')}`)
  await page.getByRole('button', { name: 'Pridať dobropis' }).click()
  await page.getByLabel('Číslo dobropisu').fill('D-15')
  await page.getByLabel('Vrátená suma v EUR').fill('12,50')
  await page.getByLabel('Čo s tovarom').selectOption({ label: 'Tovar nám ostal (zľava, reklamácia)' })
  await page.getByRole('button', { name: 'Uložiť dobropis' }).click()
  await expect(page.getByRole('button', { name: 'Pridať dobropis' })).toBeVisible()
  expect(credits[0]).toMatchObject({ order_id: id('a1'), credit_number: 'D-15', amount: 12.5, goods_returned: false })
})

test('položka, ktorá nebola pre nás: vidieť, čo odíde z techniky, a pre koho bola', async ({ page }) => {
  const changes = sent(page, 'rpc/set_purchase_for_us')
  await open(page, `/orders/${id('a1')}`, { ...fixtures, 'rpc:set_purchase_for_us': [1] })
  // Úpravy sa ukážu až po kliknutí na Upraviť.
  await expect(page.getByRole('heading', { name: 'Ukážkový obchod' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nebolo pre nás' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Upraviť', exact: true }).click()
  await page.getByRole('button', { name: 'Nebolo pre nás' }).first().click()
  await expect(page.getByText('Ukážkový reflektor: o 3 ks menej, ostane 2 ks')).toBeVisible()
  await page.getByLabel('Pre koho').fill('Ukážkový kultúrny dom')
  await expect(page.getByText('Prepojené s firmou z kontaktov.')).toBeVisible()
  await page.getByRole('button', { name: 'Označiť, že nebolo pre nás' }).click()
  await expect(page.getByRole('button', { name: 'Označiť, že nebolo pre nás' })).toHaveCount(0)
  expect(changes).toEqual([{ _order_id: id('a1'), _item_id: id('b1'), _for_us: false, _for_whom: 'Ukážkový kultúrny dom', _partner_id: partner.id, _change_stock: true }])
  await page.getByRole('button', { name: 'Uložiť', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Nebolo pre nás' })).toHaveCount(0)
})

test('zo štatistík nákupov vedie číslo na nákupy, z ktorých je', async ({ page }) => {
  await open(page, '/orders/stats')
  await expect(page.getByRole('link', { name: /^Najviac z obchodu Ukážkový obchod/ })).toBeVisible()
  await page.getByRole('link', { name: /^Doprava a poplatky 10,00/ }).click()
  await expect(page).toHaveURL((url) => url.pathname === '/orders' && url.search === '')
  await expect(page.getByRole('button', { name: `Zrušiť filter: ${year}`, exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /Ukážkový obchod/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Druhý obchod/ })).toHaveCount(0)
  // Štítok filter vypne: ostanú všetky nákupy s dopravou bez ohľadu na rok, potom všetky.
  await page.getByRole('button', { name: `Zrušiť filter: ${year}`, exact: true }).click()
  await page.getByRole('button', { name: /^Zrušiť filter: / }).click()
  await expect(page.getByRole('link', { name: /Druhý obchod/ })).toBeVisible()
})
