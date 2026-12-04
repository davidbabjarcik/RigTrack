import { expect, test } from '@playwright/test'
import { COMPANY_ID, fakeBackend, signIn } from './fakeBackend'

// Firmvér techniky: sledovaný model, verzie po kusoch, kusy pozadu, potvrdenie verzie od robota a nový model z techniky.
const RX = '00000000-0000-4000-8000-0000000000f1'
const WASH = '00000000-0000-4000-8000-0000000000f2'
const equipmentRow = (patch: Record<string, unknown>) => ({
  company_id: COMPANY_ID, kind: 'audio', category_id: null, location_id: null, case_id: null, label_role: null, quantity: 1, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {},
  attributes: {},
  ...patch,
})
const receivers = equipmentRow({ id: RX, name: 'Ukážkový prijímač', manufacturer: 'Ukážka Audio', model: 'RX-4', quantity: 3, track_units: true })
const wash = equipmentRow({ id: WASH, name: 'Ukážkový wash', kind: 'light', manufacturer: 'Ukážka Light', model: 'Wash 7', quantity: 8 })
const model = {
  id: 'm1', company_id: COMPANY_ID, manufacturer: 'Ukážka Audio', model: 'RX-4', latest_version: '2.9.0', url: 'https://github.com/ukazka/firmware/releases', note: '',
  check_status: 'newer', checked_at: '2026-12-01T05:20:00Z', detected_version: '2.10.1', pending_request: null,
}
const entries = [
  { company_id: COMPANY_ID, equipment_id: RX, unit: 0, version: '2.8.0', updated_on: '2026-10-01' },
  { company_id: COMPANY_ID, equipment_id: RX, unit: 2, version: '2.9.0', updated_on: '2026-11-01' },
]

test('firmvér: kusy pozadu, potvrdenie verzie od robota a zápis verzie kusu', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, { equipment: [receivers, wash], firmware_models: [model], equipment_firmware: entries })
  await page.goto('/equipment/firmware')
  const card = page.getByRole('region', { name: 'Firmvér Ukážka Audio RX-4' })
  await expect(card).toContainText('Najnovšia verzia: 2.9.0')
  await expect(card).toContainText('2 z 3 kusov je pozadu')
  await expect(card.getByLabel('Verzia firmvéru: Ukážkový prijímač #1')).toHaveValue('2.8.0')
  await expect(card.getByLabel('Verzia firmvéru: Ukážkový prijímač #2')).toHaveValue('2.9.0')
  await expect(page.getByText('Treba aktualizovať: Ukážka Audio RX-4 (2 ks)')).toBeVisible()
  await expect(card.getByRole('link', { name: 'Stránka výrobcu' })).toHaveAttribute('rel', 'noopener noreferrer')
  await page.screenshot({ path: info.outputPath(`firmver-${info.project.name}.png`), fullPage: true })

  // Robot našiel 2.10.1 – potvrdí človek.
  const confirmed = page.waitForRequest((req) => req.url().includes('/firmware_models') && req.method() === 'PATCH')
  await card.getByRole('button', { name: 'Potvrdiť 2.10.1 ako najnovšiu' }).click()
  expect((await confirmed).postDataJSON()).toEqual({ latest_version: '2.10.1' })

  // Verzia kusu #3: úprava nič nenašla (fake vracia []) → nový riadok.
  const inserted = page.waitForRequest((req) => req.url().includes('/equipment_firmware') && req.method() === 'POST')
  const unit3 = card.getByLabel('Verzia firmvéru: Ukážkový prijímač #3')
  await unit3.fill('2.9.0')
  await unit3.press('Enter')
  expect((await inserted).postDataJSON()).toMatchObject({ company_id: COMPANY_ID, equipment_id: RX, unit: 3, version: '2.9.0' })
})

test('firmvér: nový model z techniky a len povolená stránka výrobcu', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, { equipment: [receivers, wash], firmware_models: [model], equipment_firmware: [] })
  await page.goto('/equipment/firmware')
  await page.getByRole('button', { name: 'Sledovať model' }).click()
  await page.getByLabel('Vybrať z techniky').selectOption({ label: 'Ukážka Light Wash 7 (8 ks)' })
  await expect(page.getByLabel('Výrobca *')).toHaveValue('Ukážka Light')
  await page.getByLabel('Stránka výrobcu s firmvérom (https)').fill('https://example.org/firmware')
  await expect(page.getByText(/Len https stránka známeho výrobcu/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sledovať model' }).last()).toBeDisabled()
  await page.getByLabel('Stránka výrobcu s firmvérom (https)').fill('https://github.com/ukazka/wash/releases')
  await page.getByLabel('Najnovšia verzia firmvéru').fill('1.4')
  const saved = page.waitForRequest((req) => req.url().includes('/firmware_models') && req.method() === 'POST')
  await page.getByRole('button', { name: 'Sledovať model' }).last().click()
  expect((await saved).postDataJSON()).toEqual({
    company_id: COMPANY_ID, manufacturer: 'Ukážka Light', model: 'Wash 7', latest_version: '1.4', url: 'https://github.com/ukazka/wash/releases', note: '',
  })
})
