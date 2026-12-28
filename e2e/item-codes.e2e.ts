import { expect, test, type Page } from '@playwright/test'
import { fakeBackend, signIn } from './fakeBackend'

// Čiarové kódy a RFID čipy: kamera, čítačka (píše ako klávesnica) aj ručné zadanie.
const CABLE = '00000000-0000-4000-8000-0000000000b1'
const MIXER = '00000000-0000-4000-8000-0000000000b2'
const piece = (id: string, name: string, patch: object = {}) => ({
  id, name, kind: 'general', category_id: null, location_id: null, case_id: null, label_role: null, quantity: 1, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {}, attributes: {},
  ...patch,
})
const EAN = '4006381333931'
const fixtures = {
  equipment: [piece(CABLE, 'Ukážkový kábel', { quantity: 3, track_units: true }), piece(MIXER, 'Ukážkový pult', { serial_number: 'SN-77' })],
  item_codes: [
    { id: 'c1', code: 'E2801160', equipment_id: CABLE, unit_number: 1, case_id: null },
    { id: 'c2', code: EAN, equipment_id: MIXER, unit_number: null, case_id: null },
  ],
}

/** Kamera, ktorá ukazuje čiarový kód EAN-13 (alebo nič); čítanie v prehliadači sa vypne, aby sa overilo vlastné. */
async function fakeCamera(page: Page, ean: string) {
  await page.addInitScript((digits) => {
    delete (window as { BarcodeDetector?: unknown }).BarcodeDetector
    const left = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
    const flip = (bits: string) => bits.replace(/./g, (bit) => (bit === '1' ? '0' : '1'))
    const parity = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']
    const canvas = document.createElement('canvas')
    canvas.width = 1280
    canvas.height = 720
    const context = canvas.getContext('2d')!
    const draw = () => {
      context.fillStyle = '#fff'
      context.fillRect(0, 0, 1280, 720)
      if (!digits) return
      const right = (digit: string) => flip(left[Number(digit)])
      const even = (digit: string) => [...right(digit)].reverse().join('')
      const first = [...digits.slice(1, 7)].map((digit, index) => (parity[Number(digits[0])][index] === 'L' ? left[Number(digit)] : even(digit))).join('')
      const bits = `101${first}01010${[...digits.slice(7)].map(right).join('')}101`
      context.fillStyle = '#000'
      ;[...bits].forEach((bit, index) => bit === '1' && context.fillRect(260 + index * 8, 200, 8, 320))
    }
    draw()
    setInterval(draw, 100)
    navigator.mediaDevices.getUserMedia = async () => canvas.captureStream(10)
  }, ean)
}

test('kamera prečíta čiarový kód a otvorí techniku', async ({ page }) => {
  await signIn(page)
  await fakeCamera(page, EAN)
  await fakeBackend(page, fixtures)
  await page.goto('/equipment')
  await page.getByRole('button', { name: 'Skenovať' }).click()
  await expect(page).toHaveURL(new RegExp(`/equipment/${MIXER}$`), { timeout: 20_000 })
})

test('čítačka: priradený čip, sériové číslo aj neznámy kód', async ({ page }) => {
  await signIn(page)
  await fakeCamera(page, '')
  await fakeBackend(page, fixtures)
  await page.goto('/equipment')
  await page.getByRole('button', { name: 'Skenovať' }).click()
  const scanner = page.getByRole('dialog', { name: 'Skenovať štítok' })
  await expect(scanner).toBeVisible()
  await page.keyboard.type('NEZNAMY-1')
  await page.keyboard.press('Enter')
  await expect(scanner.getByText('nie je priradený')).toBeVisible()
  await page.keyboard.type('E2801160')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp(`/equipment/${CABLE}\\?unit=1$`))
  await page.goto('/equipment')
  await page.getByRole('button', { name: 'Skenovať' }).click()
  await page.getByLabel('Čítačka skenuje rovno, kód môžete aj napísať').fill('sn-77')
  await page.getByRole('button', { name: 'Potvrdiť' }).click()
  await expect(page).toHaveURL(new RegExp(`/equipment/${MIXER}$`))
})

test('priradenie: každý čip dostane ďalší kus bez kódu', async ({ page }) => {
  await signIn(page)
  await fakeCamera(page, '')
  await fakeBackend(page, fixtures)
  const saved: unknown[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/rest/v1/item_codes')) saved.push(request.postDataJSON())
  })
  await page.goto(`/equipment/${CABLE}`)
  await expect(page.getByText('Čiarové kódy a RFID (1)')).toBeVisible()
  await page.getByRole('button', { name: 'Priradiť kód' }).click()
  const scanner = page.getByRole('dialog', { name: 'Priradiť kód' })
  await expect(scanner).toBeVisible()
  await expect(scanner.getByText('Skenujte kusy za sebou')).toBeVisible()
  // Čítačka RFID pošle čipy naraz, jeden z nich dvakrát.
  for (const chip of ['E2801161', 'E2801161', 'E2801162']) {
    await page.keyboard.type(chip)
    await page.keyboard.press('Enter')
  }
  await expect(scanner.getByText('✓ Kus #3 má kód E2801162')).toBeVisible()
  await page.keyboard.type('E2801163')
  await page.keyboard.press('Enter')
  await expect(scanner.getByText('✗ Každý kus už svoj kód má.')).toBeVisible()
  expect(saved).toMatchObject([
    { code: 'E2801161', equipment_id: CABLE, unit_number: 2 },
    { code: 'E2801162', equipment_id: CABLE, unit_number: 3 },
  ])
})
