import { expect, test } from '@playwright/test'
import { COMPANY_ID, fakeBackend, signIn } from './fakeBackend'

// Rozpisky rozvodu elektriny: voľba rozvodu pri mieste v Elektrike a štítky na tlač (Socapex s okruhmi a fázami).
const EVENT_ID = '00000000-0000-4000-8000-0000000000e1'
const SPOT = '00000000-0000-4000-8000-0000000000a5'
const event = {
  id: EVENT_ID, company_id: COMPANY_ID, name: 'Ukážkový festival', client: '', venue: 'Námestie', starts_on: '2026-11-15', ends_on: '2026-11-15', status: 'planned', note: '',
  organizer: '', organizer_person: '', organizer_phone: '', organizer_email: '', description: '', get_in_time: null, show_time: null, show_end_time: null,
  setting: 'indoor', power: 'cee32', power_count: 1, power_note: '', weather_place: '',
}
const spot = {
  id: SPOT, company_id: COMPANY_ID, name: 'Ukážkový spot', kind: 'light', category_id: null, location_id: null, case_id: null, label_role: 'main', quantity: 5, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {},
  attributes: { powerW: 2000 },
}
const zone = { id: 'z1', name: 'Strecha', kind: 'light', items: [{ equipmentId: SPOT, quantity: 5 }], extraKw: 0 }

test('elektrika: rozvod Socapex pri mieste a rozpisky na tlač', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, {
    events: [event],
    equipment: [spot],
    event_equipment: [{ company_id: COMPANY_ID, event_id: EVENT_ID, equipment_id: SPOT, quantity: 5, case_id: null }],
    event_power_plans: [{ company_id: COMPANY_ID, event_id: EVENT_ID, plan: { zones: [zone], generators: [] } }],
  })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  const saved = page.waitForRequest((req) => req.url().includes('/event_power_plans') && ['PATCH', 'POST'].includes(req.method()))
  await page.getByLabel('Rozvod pre rozpisky').selectOption('socapex')
  await page.getByLabel('Označenie rozvádzača (nepovinné)').fill('Rozvádzač D')
  await expect(page.getByText(/Rozpiska: 1 štítkov, 5 obsadených okruhov · Rozvádzač D · SOX 1: 10 kW, L1 54 %, L2 54 %, L3 27 %/)).toBeVisible()
  expect((await saved).postDataJSON().plan.zones[0]).toMatchObject({ distro: 'socapex' })
  await expect(page.getByRole('link', { name: 'Rozpisky rozvodu na štítky – tlač / PDF' })).toHaveAttribute('href', `/events/${EVENT_ID}/power-labels`)

  // Tlač: uložený plán už s rozvodom.
  await fakeBackend(page, {
    events: [event],
    equipment: [spot],
    event_power_plans: [{ company_id: COMPANY_ID, event_id: EVENT_ID, plan: { zones: [{ ...zone, distro: 'socapex', distroName: 'Rozvádzač D' }], generators: [] } }],
  })
  await page.goto(`/events/${EVENT_ID}/power-labels`)
  const label = page.getByRole('article', { name: 'Štítok Rozvádzač D · SOX 1' })
  await expect(label).toContainText('Socapex 19p – 6 okruhov po 16 A (230 V)')
  await expect(label.getByRole('region', { name: 'Okruh 1' })).toContainText('1× Ukážkový spot')
  await expect(label.getByRole('region', { name: 'Okruh 1' })).toContainText('8,7 / 16 A')
  await expect(label.getByRole('region', { name: 'Okruh 6' })).toContainText('voľný')
  await expect(label).toContainText('32 A / fáza')
  await expect(label).toContainText('Spolu 10,0 kW · najviac na fáze L1: 17,4 A (54 %)')
  await page.screenshot({ path: info.outputPath(`rozpisky-${info.project.name}.png`), fullPage: true })
})

test('elektrika: antoník s prívodom CEE 16 A – svetlá na dva antoníky', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, {
    events: [event],
    equipment: [spot],
    event_equipment: [{ company_id: COMPANY_ID, event_id: EVENT_ID, equipment_id: SPOT, quantity: 5, case_id: null }],
    event_power_plans: [{ company_id: COMPANY_ID, event_id: EVENT_ID, plan: { zones: [zone], generators: [] } }],
  })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  await page.getByLabel('Rozvod pre rozpisky').selectOption('antonik')
  await expect(page.getByLabel('Prívod antoníka')).toHaveValue('16')
  await expect(page.getByText(/Rozpiska: 2 štítkov, 5 obsadených okruhov · Antoník 1/)).toBeVisible()
  const saved = page.waitForRequest((req) => req.url().includes('/event_power_plans') && ['PATCH', 'POST'].includes(req.method()) && (req.postData() ?? '').includes('"distroOutlets":9'))
  await page.getByLabel('Prívod antoníka').selectOption('32')
  await page.getByLabel('Zásuvky 230 V na antoníku').selectOption('9')
  await expect(page.getByText(/Rozpiska: 1 štítkov, 5 obsadených okruhov · Antoník 1/)).toBeVisible()
  expect((await saved).postDataJSON().plan.zones[0]).toMatchObject({ distro: 'antonik', distroFeed: 32 })

  await fakeBackend(page, {
    events: [event],
    equipment: [spot],
    event_power_plans: [{ company_id: COMPANY_ID, event_id: EVENT_ID, plan: { zones: [{ ...zone, distro: 'antonik', distroFeed: 32, distroOutlets: 9 }], generators: [] } }],
  })
  await page.goto(`/events/${EVENT_ID}/power-labels`)
  const label = page.getByRole('article', { name: 'Štítok Antoník 1' })
  await expect(label).toContainText('Antoník – prívod CEE 32 A → 9× 230 V 16 A')
  await expect(label.getByRole('region', { name: 'Okruh 9' })).toBeVisible()
  await expect(label).toContainText('32 A / fáza')
})
