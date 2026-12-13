import { expect, test, type Page } from '@playwright/test'
import { COMPANY_ID, fakeBackend, signIn } from './fakeBackend'

// Čítanie z fotky v prehliadači: sériové číslo zo štítku a stav počítadla z displeja (vždy potvrdí človek).
const ID = '00000000-0000-4000-8000-0000000000c1'
const item = (extra: object) => ({
  id: ID, company_id: COMPANY_ID, name: 'Ukážkový beam', kind: 'light', category_id: null, location_id: null, case_id: null, label_role: 'main', quantity: 1, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: 'Ukážkový výrobca', model: 'Beam 1', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: 1200, hours_read_on: '2026-11-01', photo_path: '', status: 'available', note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {},
  attributes: { trackHours: true }, ...extra,
})

/** „Fotka“ s riadkami textu vyrobená v prehliadači. */
async function photo(page: Page, lines: string[]) {
  const data = await page.evaluate((rows) => {
    const canvas = document.createElement('canvas')
    canvas.width = 900
    canvas.height = 80 + rows.length * 60
    const context = canvas.getContext('2d')!
    context.fillStyle = '#f4f4f0'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = '#111'
    context.font = '32px Arial'
    rows.forEach((row, index) => context.fillText(row, 40, 70 + index * 60))
    return canvas.toDataURL('image/png').split(',')[1]
  }, lines)
  return { name: 'fotka.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }
}

test('sériové číslo zo štítku', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, { equipment: [item({})] })
  await page.goto(`/equipment/${ID}/edit`)
  const input = page.locator('label', { hasText: 'Sériové číslo zo štítku' }).locator('input[type=file]')
  await input.setInputFiles(await photo(page, ['Model: UKAZKA BEAM 1', 'S/N: UK20240099', '230V 50Hz 400W']))
  await expect(page.getByLabel('Sériové číslo', { exact: true })).toHaveValue('UK20240099', { timeout: 60_000 })
})

test('stav počítadla z fotky displeja sa len ponúkne', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, { equipment: [item({})] })
  await page.goto(`/equipment/${ID}`)
  await page.getByRole('button', { name: 'Zapísať odčítanie' }).click()
  const input = page.locator('label', { hasText: 'Z fotky displeja' }).locator('input[type=file]')
  await input.setInputFiles(await photo(page, ['DMX 001', 'Lamp hours: 1 234']))
  await page.getByRole('button', { name: /Použiť 1\s?234 h/ }).click({ timeout: 60_000 })
  await expect(page.getByLabel('Prevádzkové hodiny (h)')).toHaveValue('1234')
})
