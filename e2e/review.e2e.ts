import { expect, test } from '@playwright/test'
import { COMPANY_ID, fakeBackend, signIn } from './fakeBackend'

// Upratanie techniky z nákupov: máme, máme menej, už nemáme, nebolo pre nás a vrátenie poslednej voľby.
const id = (n: number) => `00000000-0000-4000-8000-0000000000b${n}`
const piece = (n: number, name: string, quantity: number) => ({
  id: id(n), company_id: COMPANY_ID, name, kind: 'general', category_id: null, location_id: null, case_id: null, label_role: null, quantity, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {}, attributes: {},
})
const bought = (n: number, quantity: number) => ({ company_id: COMPANY_ID, equipment_id: id(n), order_item_id: `i${n}`, order_id: 'o1', supplier: 'Ukážkový obchod', ordered_at: '2025-03-04', quantity, article_number: `10${n}`, item_name: `T${n}` })

test('upratanie techniky z nákupov', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, {
    equipment: [piece(1, 'Kábel', 10), piece(2, 'Mikrofón', 1), piece(3, 'Stojan', 4), piece(4, 'Bez nákupu', 1)],
    equipment_purchases: [bought(1, 10), bought(2, 1), bought(3, 4)],
    order_credits: [{ id: 'c1', company_id: COMPANY_ID, order_id: 'o1', goods_returned: true, items: [{ name: 'T1', article_number: '101', quantity: 3, amount: 9 }] }],
    order_items: [],
    equipment_reviews: [],
    'rpc:set_purchase_for_us': [1],
  })
  // Úprava techniky vráti upravený riadok, inak by ju appka brala ako nepovolenú.
  await page.route('**/rest/v1/equipment?*', (route) => (route.request().method() === 'PATCH' ? route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[{"id":"x"}]' }) : route.fallback()))
  const sent: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname.split('/rest/v1/')[1]
    if (path && request.method() !== 'GET' && /^(equipment|equipment_reviews|rpc\/set_purchase_for_us)$/.test(path)) sent.push(`${request.method()} ${path} ${request.postData() ?? ''}`)
  })
  await page.goto('/orders/review')
  await expect(page.getByRole('heading', { name: 'Kábel' })).toBeVisible()
  await expect(page.getByText('Na dobropise: 3 ks')).toBeVisible()
  await expect(page.getByLabel('Máme menej, počet kusov')).toHaveValue('7')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Uložiť počet' }).click()

  // Omyl sa dá vrátiť a položka sa ukáže znova s pôvodným počtom.
  await expect(page.getByRole('heading', { name: 'Mikrofón' })).toBeVisible()
  await page.getByRole('button', { name: 'Vrátiť späť' }).click()
  await expect(page.getByText('V technike: 10 ks')).toBeVisible()
  await page.getByRole('button', { name: 'Máme všetkých 10' }).click()

  await expect(page.getByRole('heading', { name: 'Mikrofón' })).toBeVisible()
  await page.getByRole('button', { name: 'Neskôr' }).click()
  await expect(page.getByRole('heading', { name: 'Stojan' })).toBeVisible()
  await page.getByRole('button', { name: 'Už nemáme' }).click()
  await expect(page.getByRole('heading', { name: 'Mikrofón' })).toBeVisible()
  await expect(page.getByText('Prejdené: 1, v tomto výbere ostáva: 1')).toBeVisible()
  await page.getByRole('button', { name: 'Nákup 4. 3. 2025 nebol pre nás' }).click()
  await expect(page.getByText('Mikrofón: nákup 4. 3. 2025 nebol pre nás')).toBeVisible()

  expect(sent.map((item) => item.replace(/"company_id":"[^"]+",/, ''))).toEqual([
    'PATCH equipment {"quantity":7}',
    expect.stringContaining(`POST equipment_reviews`),
    expect.stringContaining('DELETE equipment_reviews'),
    'PATCH equipment {"quantity":10}',
    expect.stringContaining(id(1)),
    'PATCH equipment {"status":"retired"}',
    expect.stringMatching(/set_purchase_for_us .*"_item_id":"i2","_for_us":false.*"_change_stock":true/),
  ])
})
