import { expect, test, type Page } from '@playwright/test'
import { COMPANY_ID, FAKE_SUPABASE, USER_ID, fakeBackend, signIn } from './fakeBackend'

// Hromadná úprava v Technike: označiť viac položiek a zmeniť im umiestnenie naraz.
const id = (end: string) => `00000000-0000-4000-8000-0000000000${end}`
const [PULT, MIX, TAPE, STORE] = [id('a1'), id('a2'), id('a3'), id('d1')]
const piece = (pieceId: string, name: string) => ({
  id: pieceId, name, kind: 'audio', category_id: null, location_id: null, case_id: null, label_role: 'main', quantity: 1, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {},
  attributes: {},
})
const fixtures = {
  equipment: [piece(PULT, 'Ukážkový pult'), piece(MIX, 'Ukážkový mix'), piece(TAPE, 'Ukážkový stojan')],
  locations: [{ id: STORE, company_id: COMPANY_ID, name: 'Ukážkový sklad' }],
}
const box = (page: Page, name: string) => page.getByRole('checkbox', { name: new RegExp(name) })

test('dve označené položky dostanú nové umiestnenie, tretia ostane', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, fixtures)
  // Náhradná databáza pri zápise nič nevracia – appka čaká zmenené riadky.
  await page.route((url) => url.href.startsWith(`${FAKE_SUPABASE}/rest/v1/equipment?`), (route) =>
    route.request().method() === 'PATCH'
      ? route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([{ id: PULT }, { id: MIX }]) })
      : route.fallback())
  page.on('dialog', (dialog) => void dialog.accept())
  await page.goto('/equipment')
  await page.getByRole('button', { name: 'Upraviť viac naraz' }).click()
  await box(page, 'Ukážkový pult').check()
  await box(page, 'Ukážkový mix').check()
  await expect(page.getByText('Označené: 2')).toBeVisible()
  await page.getByRole('button', { name: 'Zmeniť', exact: true }).click()
  await page.getByLabel('Umiestnenie').selectOption(STORE)
  const sent = page.waitForRequest((req) => req.method() === 'PATCH' && req.url().includes('/rest/v1/equipment?'))
  await page.getByRole('button', { name: 'Uložiť (2)' }).click()
  const request = await sent
  expect(request.postDataJSON()).toEqual({ location_id: STORE })
  const target = decodeURIComponent(request.url())
  expect(target).toContain(PULT)
  expect(target).toContain(MIX)
  expect(target).not.toContain(TAPE)
  expect(target).toContain(`company_id=eq.${COMPANY_ID}`)
  await expect(page.getByText('Uložené. Položiek: 2')).toBeVisible()
  await page.getByRole('button', { name: 'Hotovo' }).click()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
})

test('kto techniku neupravuje, hromadnú úpravu nevidí', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, {
    ...fixtures,
    company_members: [{ role: 'viewer', company: { id: COMPANY_ID, name: 'Ukážková firma' }, profile: { email: 'tester@example.com', full_name: 'Tester' }, user_id: USER_ID, company_id: COMPANY_ID }],
    'rpc:my_permissions': [['equipment.view']],
  })
  await page.goto('/equipment')
  await expect(page.getByRole('link', { name: /Ukážkový pult/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Upraviť viac naraz' })).toHaveCount(0)
})
