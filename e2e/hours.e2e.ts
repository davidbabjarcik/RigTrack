import { expect, test } from '@playwright/test'
import { COMPANY_ID, fakeBackend, signIn } from './fakeBackend'

// Odčítanie hodín: technika môže mať viac počítadiel (beam: beh hlavy + výbojka) a vyplnia sa naraz.
const ID = '00000000-0000-4000-8000-0000000000a1'
const item = (extra: object) => ({
  id: ID, company_id: COMPANY_ID, name: 'Ukážkový beam', kind: 'light', category_id: null, location_id: null, case_id: null, label_role: 'main', quantity: 1, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: 'Ukážkový výrobca', model: 'Beam 1', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: 1200, hours_read_on: '2026-11-01', photo_path: '', status: 'available', note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {},
  attributes: { trackHours: true, hoursLabel: 'Beh hlavy', hourCounters: ['Výbojka'] }, ...extra,
})
const reading = (id: string, counter: string, hours: number, readOn: string) => ({ id, company_id: COMPANY_ID, equipment_id: ID, read_on: readOn, hours, note: '', author_name: '', unit: null, counter })

test('odčítanie: beh hlavy, výbojka a nová kolónka naraz', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, {
    equipment: [item({})],
    equipment_hour_readings: [reading('r1', '', 1200, '2026-11-01'), reading('r2', 'Výbojka', 300, '2026-11-01')],
  })
  await page.goto(`/equipment/${ID}`)
  await expect(page.getByRole('heading', { name: 'Beh hlavy' })).toBeVisible()
  await expect(page.getByText('300 h ·', { exact: false }).first()).toBeVisible()

  await page.getByRole('button', { name: 'Zapísať odčítanie' }).click()
  const save = page.getByRole('button', { name: 'Uložiť odčítanie' })
  await expect(save).toBeDisabled()
  await page.getByLabel('Beh hlavy (h)').fill('1250')
  await page.getByLabel('Výbojka (h)').fill('abc')
  await expect(save).toBeDisabled()
  await page.getByLabel('Výbojka (h)').fill('10,5')
  await expect(page.getByText('Výbojka: stav je nižší ako posledný odčítaný (300 h)', { exact: false })).toBeVisible()

  // Rovnaká kolónka sa pridať nedá, nová áno (aj Enterom, bez odoslania odčítania).
  const name = page.getByLabel('Názov novej kolónky')
  await name.fill('výbojka')
  await expect(page.getByRole('button', { name: 'Pridať kolónku' })).toBeDisabled()
  await name.fill('Laser')
  await name.press('Enter')
  await expect(page.getByLabel('Laser (h)')).toBeVisible()
  await page.screenshot({ path: info.outputPath(`odcitanie-${info.project.name}.png`), fullPage: true })

  // Prázdny Laser sa preskočí, ostatné idú jedným zápisom.
  const request = page.waitForRequest((req) => req.url().includes('/equipment_hour_readings') && req.method() === 'POST')
  await save.click()
  const rows = (await request).postDataJSON() as Record<string, unknown>[]
  expect(rows).toEqual([
    expect.objectContaining({ equipment_id: ID, counter: '', hours: 1250 }),
    expect.objectContaining({ equipment_id: ID, counter: 'Výbojka', hours: 10.5 }),
  ])
})

test('odčítanie: technika s jedným počítadlom má jednu kolónku', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, { equipment: [item({ name: 'Ukážkový zosilňovač', kind: 'audio', attributes: { trackHours: true } })], equipment_hour_readings: [] })
  await page.goto(`/equipment/${ID}`)
  await page.getByRole('button', { name: 'Zapísať odčítanie' }).click()
  await page.getByLabel('Prevádzkové hodiny (h)').fill('800')
  await expect(page.getByLabel('Výbojka (h)')).toHaveCount(0)
  const request = page.waitForRequest((req) => req.url().includes('/equipment_hour_readings') && req.method() === 'POST')
  await page.getByRole('button', { name: 'Uložiť odčítanie' }).click()
  const rows = (await request).postDataJSON() as Record<string, unknown>[]
  expect(rows).toHaveLength(1)
  expect(rows[0]).toMatchObject({ hours: 800 })
  expect(rows[0]).not.toHaveProperty('counter')
})

test('odčítanie všetkým: kusy so všetkými kolónkami', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, {
    equipment: [item({ quantity: 2, track_units: true, unit_ids: [1, 2] })],
    equipment_hour_readings: [],
  })
  await page.goto(`/equipment/group?ids=${ID}`)
  await page.getByRole('button', { name: 'Odčítať hodiny všetkým' }).click()
  await page.getByLabel('#1 – Beh hlavy').fill('100')
  await page.getByLabel('#1 – Výbojka').fill('20')
  await page.getByLabel('#2 – Výbojka').fill('30')
  await page.screenshot({ path: info.outputPath(`odcitanie-vsetkym-${info.project.name}.png`), fullPage: true })
  const request = page.waitForRequest((req) => req.url().includes('/equipment_hour_readings') && req.method() === 'POST')
  await page.getByRole('button', { name: 'Uložiť (3)' }).click()
  expect((await request).postDataJSON()).toEqual([
    expect.objectContaining({ unit: 1, counter: '', hours: 100 }),
    expect.objectContaining({ unit: 1, counter: 'Výbojka', hours: 20 }),
    expect.objectContaining({ unit: 2, counter: 'Výbojka', hours: 30 }),
  ])
})

test('úprava techniky: názov počítadla a ďalšie kolónky', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, { equipment: [item({})], equipment_hour_readings: [] })
  await page.goto(`/equipment/${ID}/edit`)
  const main = page.getByLabel('Hlavné počítadlo')
  // Skupina s vyplnenými údajmi je otvorená, inak ju treba rozbaliť.
  await expect(main).toBeAttached()
  if (!(await main.isVisible())) await page.getByText('Prevádzkové hodiny (nepovinné)').click()
  await expect(main).toHaveValue('Beh hlavy')
  await expect(page.getByLabel('Ďalšie počítadlo 1')).toHaveValue('Výbojka')
  await page.getByRole('button', { name: 'Pridať kolónku' }).click()
  await page.getByLabel('Ďalšie počítadlo 2').fill('Laser')
  await page.screenshot({ path: info.outputPath(`pocitadla-${info.project.name}.png`), fullPage: true })
  await page.getByRole('button', { name: 'Odobrať počítadlo Výbojka' }).click()
  await expect(page.getByLabel('Ďalšie počítadlo 1')).toHaveValue('Laser')
  const request = page.waitForRequest((req) => /\/equipment(\?|$)/.test(req.url()) && req.method() === 'PATCH')
  await page.getByRole('button', { name: 'Uložiť', exact: true }).click()
  expect((await request).postDataJSON().attributes).toMatchObject({ trackHours: true, hoursLabel: 'Beh hlavy', hourCounters: ['Laser'] })
})
