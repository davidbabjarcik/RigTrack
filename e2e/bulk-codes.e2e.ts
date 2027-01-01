import { expect, test } from '@playwright/test'
import { COMPANY_ID, fakeBackend, signIn } from './fakeBackend'

// Hromadné priradenie kódov a technika od inej firmy v cenovej ponuke.
const XLR = '00000000-0000-4000-8000-0000000000b1'
const DMX = '00000000-0000-4000-8000-0000000000b2'
const piece = (id: string, name: string, patch: object = {}) => ({
  id, company_id: COMPANY_ID, name, kind: 'cables', category_id: null, location_id: null, case_id: null, label_role: null, quantity: 10, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {}, attributes: {},
  ...patch,
})

test('čipy dvom druhom káblov za sebou', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, {
    equipment: [piece(XLR, 'Kábel XLR'), piece(DMX, 'Kábel DMX'), piece('00000000-0000-4000-8000-0000000000b3', 'Kábel s kódom')],
    item_codes: [{ id: 'c1', code: 'STARY-1', equipment_id: '00000000-0000-4000-8000-0000000000b3', unit_number: null, case_id: null }],
  })
  const saved: unknown[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/rest/v1/item_codes')) saved.push(request.postDataJSON())
  })
  await page.goto('/equipment')
  await page.getByRole('link', { name: 'Priradiť kódy' }).click()
  await expect(page.getByText('Kábel s kódom')).toHaveCount(0)
  await page.getByRole('checkbox', { name: /Kábel XLR/ }).check()
  await page.getByRole('checkbox', { name: /Kábel DMX/ }).check()
  await page.getByRole('button', { name: 'Začať skenovať' }).click()
  const scanner = page.getByRole('dialog', { name: 'Priradiť kódy' })
  const scan = async (code: string) => {
    await page.keyboard.type(code)
    await page.keyboard.press('Enter')
  }
  await scan('E2000001')
  await scan('E2000002')
  await expect(scanner.getByText('Kódy: 2, kusy: 10 (1/2)')).toBeVisible()
  await scanner.getByRole('button', { name: 'Ďalšia technika' }).click()
  await expect(scanner.getByText('Kábel DMX')).toBeVisible()
  // Čip z predošlej kopy čítačka zachytí znova: ostane pôvodnej technike.
  await scan('E2000001')
  await expect(scanner.getByText('✗ Tento kód už má Kábel XLR.')).toBeVisible()
  await scan('E2000003')
  await expect(scanner.getByText('Kódy: 1, kusy: 10 (2/2)')).toBeVisible()
  expect(saved).toMatchObject([
    { code: 'E2000001', equipment_id: XLR },
    { code: 'E2000002', equipment_id: XLR },
    { code: 'E2000003', equipment_id: DMX },
  ])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('technika od inej firmy v cenovej ponuke', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, { equipment: [], quotes: [] })
  await page.goto('/offers/new')
  await page.getByRole('radio', { name: 'Z techniky a položiek' }).first().click()
  await page.getByRole('button', { name: 'Technika od inej firmy' }).click()
  const form = page.getByRole('group', { name: 'Technika od inej firmy' })
  await form.getByLabel('Od koho').fill('Ukážková požičovňa')
  await form.getByLabel('Čo požičiavate').fill('Subwoofer')
  await form.getByLabel('Počet').fill('2')
  await form.getByLabel('Cena pre klienta').fill('40,50')
  await form.getByLabel('Koľko platíte vy').fill('25')
  await form.getByRole('button', { name: 'Pridať', exact: true }).click()
  await expect(page.getByText('od: Ukážková požičovňa')).toBeVisible()
  await expect(page.getByText('81,00 €').first()).toBeVisible()
  const margin = page.getByRole('region', { name: 'Náklady a zisk' })
  await expect(margin.getByText('15,85 €', { exact: true })).toBeVisible()
  await page.getByLabel('Koľko platíte za Subwoofer').fill('30')
  await expect(margin.getByText('5,85 €', { exact: true })).toBeVisible()
  const request = page.waitForRequest((item) => item.method() === 'POST' && item.url().includes('/rest/v1/quotes'))
  await page.getByRole('button', { name: 'Uložiť', exact: true }).click()
  const body = (await request).postDataJSON()
  const line = body.sections[0].lines[0]
  expect(line).toMatchObject({ label: 'Subwoofer', quantity: 2, unitPrice: 40.5 })
  expect(body.hired).toEqual({ [line.id]: { partnerId: null, supplier: 'Ukážková požičovňa', cost: 30 } })
  // Časti ponuky vidí klient, dodávateľ ani náklad v nich nesmie byť.
  expect(JSON.stringify(body.sections)).not.toContain('požičovňa')
  expect(JSON.stringify(body.sections)).not.toContain('cost')
})

test('event z ponuky dostane aj techniku od inej firmy', async ({ page }) => {
  const id = '00000000-0000-4000-8000-0000000000c1'
  const line = (key: string, label: string) => ({ id: key, equipmentId: null, label, quantity: 2, days: 1, unitPrice: 40 })
  await signIn(page)
  await fakeBackend(page, {
    equipment: [],
    quotes: [{
      id, company_id: COMPANY_ID, event_id: null, number: '1', status: 'draft', client: {}, issuer_id: null, issuer: {}, budget: null, title: 'Ukážkový koncert', place: '', service_dates: '',
      issued_on: '2026-12-01', vat_mode: 'plus', vat_pct: 23, total_override: null, notes: '', author_name: '', updated_at: '2026-12-01T00:00:00Z', share_token: null, responded_at: null, response_note: '',
      sections: [{ id: 's1', title: 'Zvuk', priceMode: 'lines', lines: [line('r1', 'Subwoofer'), line('r2', 'Doprava')] }],
      hired: { r1: { partnerId: null, supplier: 'Ukážková požičovňa' } },
    }],
  })
  const hired: unknown[] = []
  page.on('request', (item) => {
    if (item.method() === 'POST' && item.url().includes('/rest/v1/event_hired_gear')) hired.push(item.postDataJSON())
  })
  await page.goto(`/offers/${id}`)
  await expect(page.getByText('od: Ukážková požičovňa')).toBeVisible()
  await page.getByRole('button', { name: 'Vytvoriť event z ponuky' }).click()
  await page.getByRole('button', { name: 'Vytvoriť event', exact: true }).click()
  await expect.poll(() => hired.length).toBe(1)
  expect(hired[0]).toMatchObject({ name: 'Subwoofer', quantity: 2, supplier: 'Ukážková požičovňa', partner_id: null })
})

test('tlač štítkov s čiarovým kódom', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, {
    equipment: [piece(XLR, 'Kábel XLR'), piece(DMX, 'Mikrofón', { quantity: 2, track_units: true })],
    item_codes: [{ id: 'c1', code: 'RT12345678', equipment_id: XLR, unit_number: null, case_id: null }],
  })
  await page.goto('/qr/equipment')
  await page.getByRole('radio', { name: 'Čiarový kód' }).click()
  await expect(page.getByRole('img', { name: 'Čiarový kód: Kábel XLR' })).toBeVisible()
  await expect(page.getByText('RT12345678')).toBeVisible()
  const request = page.waitForRequest((item) => item.method() === 'POST' && item.url().includes('/rest/v1/item_codes'))
  await page.getByRole('button', { name: 'Vytvoriť kódy (2)' }).click()
  const rows = (await request).postDataJSON()
  expect(rows).toMatchObject([{ equipment_id: DMX, unit_number: 1 }, { equipment_id: DMX, unit_number: 2 }])
  for (const row of rows) expect(row.code).toMatch(/^RT\d{8}$/)
  // Vytlačené čiary musí prečítať aj skener: najužšia čiara má aspoň štvrť milimetra.
  const width = await page.getByRole('img', { name: 'Čiarový kód: Kábel XLR' }).evaluate((node) => (node as unknown as SVGSVGElement).clientWidth / (node as unknown as SVGSVGElement).viewBox.baseVal.width)
  expect((width * 25.4) / 96).toBeGreaterThan(0.25)
})
