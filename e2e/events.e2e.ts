import { expect, test } from '@playwright/test'
import { COMPANY_ID, FAKE_SUPABASE, fakeBackend, signIn, USER_ID } from './fakeBackend'

// Event: program po dňoch už pri zakladaní a v detaile miesto a elektrina vedľa organizátora.
const EVENT_ID = '00000000-0000-4000-8000-0000000000e1'
const event = {
  id: EVENT_ID, company_id: COMPANY_ID, name: 'Ukážkový festival', client: '', venue: 'Námestie', starts_on: '2026-11-15', ends_on: '2026-11-17', status: 'planned', note: '',
  organizer: 'Agentúra', organizer_person: '', organizer_phone: '', organizer_email: '', description: '', get_in_time: '14:00:00', show_time: '21:00:00', show_end_time: '03:00:00',
  setting: 'indoor', power: 'cee32', power_count: 1, power_note: '', weather_place: '',
}
const day = (id: string, date: string, kind: string, from: string, to: string) => ({ id, day: date, kind, starts_at: from, ends_at: to, note: '', company_id: COMPANY_ID, event_id: EVENT_ID })
const fixtures = {
  events: [event],
  event_days: [day('d1', '2026-11-15', 'build', '14:00:00', '22:00:00'), day('d2', '2026-11-16', 'show', '21:00:00', '03:00:00'), day('d3', '2026-11-17', 'teardown', '03:00:00', '07:00:00')],
  partners: [{ id: 'p1', company_id: COMPANY_ID, name: 'Agentúra', ico: '', dic: '', address: '', uses_app: false, note: '', linked_company_id: null, shared: false, legal_name: '', ic_dph: '', ceo: '', legal_form: '' }],
  event_partners: [{ event_id: EVENT_ID, partner_id: 'p1', kind: 'organizer', company_id: COMPANY_ID }],
}

test('nový event: program po dňoch podľa dátumov', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page)
  await page.goto('/events/new')
  await page.getByLabel('Od *').fill('2026-11-15')
  await page.getByLabel('Do *').fill('2026-11-17')
  const kinds = page.getByLabel(/^Druh dňa/)
  await expect(kinds).toHaveCount(3)
  await expect(kinds.nth(0)).toHaveValue('build')
  await expect(kinds.nth(1)).toHaveValue('show')
  await expect(kinds.nth(2)).toHaveValue('teardown')
  await page.getByLabel(/^Od 15/).fill('14:00')
  await page.screenshot({ path: info.outputPath(`novy-event-${info.project.name}.png`), fullPage: true })
})

test('detail eventu: časy len v programe, organizátor vedľa miesta', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, fixtures)
  await page.goto(`/events/${EVENT_ID}`)
  await expect(page.getByText('Program po dňoch')).toBeVisible()
  await expect(page.getByText('Časy (prvý deň)')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath(`detail-eventu-${info.project.name}.png`), fullPage: true })
})

test('detail eventu: karty a viac áut v jeden deň', async ({ page }, info) => {
  await signIn(page)
  const travel = (id: string, stay: string, label: string) => ({ id, travel_date: '2026-11-15', vehicles: 1, round_trips: 1, stay, stay_place: '', extra_km: 0, note: '', label, company_id: COMPANY_ID, event_id: EVENT_ID })
  await fakeBackend(page, { ...fixtures, events: [{ ...event, address: 'Námestie 1', distance_km: 50 }], event_travel: [travel('t1', 'home', 'Dodávka'), travel('t2', 'venue', 'Osobné')] })
  await page.goto(`/events/${EVENT_ID}`)
  await expect(page.getByRole('tab', { name: 'Prehľad' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('Program po dňoch')).toBeVisible()
  await page.getByRole('tab', { name: 'Doprava a peniaze' }).click()
  await expect(page).toHaveURL(/tab=money/)
  await expect(page.getByText('Program po dňoch')).toHaveCount(0)
  await expect(page.getByLabel('Auto alebo šofér')).toHaveCount(4)
  await expect(page.getByRole('button', { name: 'Ďalšie auto v tento deň' })).toHaveCount(1)
  await page.screenshot({ path: info.outputPath(`doprava-${info.project.name}.png`), fullPage: true })
})

test('technika eventu: celková váha', async ({ page }) => {
  await signIn(page)
  const item = (id: string, name: string, weightKg?: number) => ({
    id, company_id: COMPANY_ID, name, kind: 'light', category_id: null, location_id: null, case_id: null, label_role: 'main', quantity: 4, track_units: false, unit_ids: [],
    rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
    service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
    updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {},
    attributes: weightKg ? { weightKg } : {},
  })
  await fakeBackend(page, {
    ...fixtures,
    equipment: [item('00000000-0000-4000-8000-0000000000a1', 'Ukážková hlava', 20.5), item('00000000-0000-4000-8000-0000000000a2', 'Ukážkový kábel')],
    event_equipment: [
      { company_id: COMPANY_ID, event_id: EVENT_ID, equipment_id: '00000000-0000-4000-8000-0000000000a1', quantity: 2, case_id: null },
      { company_id: COMPANY_ID, event_id: EVENT_ID, equipment_id: '00000000-0000-4000-8000-0000000000a2', quantity: 3, case_id: null },
    ],
  })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  await expect(page.getByText('Celková váha')).toContainText('≈ 41 kg')
  await expect(page.getByText('(1 položka bez zadanej váhy)')).toBeVisible()
})

test('nakladanie: case s technikou a repro mimo case', async ({ page }, info) => {
  await signIn(page)
  const gear = (id: string, name: string, attributes: object) => ({
    id, company_id: COMPANY_ID, name, kind: 'audio', category_id: null, location_id: null, case_id: null, label_role: 'main', quantity: 2, track_units: false, unit_ids: [],
    rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
    service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
    updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {},
    attributes,
  })
  const CASE = '00000000-0000-4000-8000-0000000000d9'
  await fakeBackend(page, {
    ...fixtures,
    equipment: [
      gear('00000000-0000-4000-8000-0000000000a3', 'Ukážkový top', { audioType: 'pa_top', boxWidthCm: 50, boxDepthCm: 40, boxHeightCm: 70, weightKg: 25 }),
      gear('00000000-0000-4000-8000-0000000000a4', 'Ukážkový mikrofón', { weightKg: 0.5 }),
    ],
    cases: [{ id: CASE, company_id: COMPANY_ID, name: 'Ukážkový case', inventory_number: '', location_id: null, label_number: '', label_category: '', label_title: '', label_photo_path: '', photo_path: '', weight_kg: 10, width_cm: 40, length_cm: 60, depth_cm: 40, spot_id: null, spot_level: null, note: '', updated_at: '2026-11-01T00:00:00Z' }],
    event_equipment: [
      { company_id: COMPANY_ID, event_id: EVENT_ID, equipment_id: '00000000-0000-4000-8000-0000000000a3', quantity: 2, case_id: null },
      { company_id: COMPANY_ID, event_id: EVENT_ID, equipment_id: '00000000-0000-4000-8000-0000000000a4', quantity: 4, case_id: CASE },
    ],
    vehicles: [{ id: 'v1', company_id: COMPANY_ID, plate: 'UK-123AA', model: 'Ukážková dodávka', vin: '', status: 'active', driver: '', odometer_km: null, stk_until: null, ek_until: null, vignette_until: null, pzp_until: null, casco_until: null, leasing_until: null, photo_path: '', payload_kg: 1000, cargo_length_cm: 300, cargo_width_cm: 170, cargo_height_cm: 170, cargo_obstacles: [], technician_id: null, note: '' }],
    'rpc:save_loading_version': [1],
  })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  await expect(page.getByText('Treba 1 vozidlo')).toBeVisible()
  // Case 10 kg + 4 mikrofóny po 0,5 kg; dva topy po 25 kg.
  await expect(page.getByText(/1 z 1 cases a 2 ks techniky mimo cases · spolu 62 kg/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ukážkový top (1/2)' })).toHaveAttribute('href', /\/equipment\//)
  // Pri dverách: ide do auta posledné (v zozname nakladania na konci) a voľba sa uloží pre celý tím.
  const spot = page.getByRole('group', { name: 'Miesto: Ukážkový case' })
  const saved = page.waitForRequest((req) => req.url().includes('/event_loading_prefs') && req.method() === 'POST')
  await spot.getByRole('button', { name: 'Pri dverách' }).click()
  await expect(spot.getByRole('button', { name: 'Pri dverách' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('ol li').last()).toContainText('Ukážkový case')
  await expect(page.locator('ol li').last()).toContainText('Pri dverách')
  expect((await saved).postDataJSON()).toMatchObject({ event_id: EVENT_ID, company_id: COMPANY_ID, places: { [CASE]: 'doors' }, vehicles: {}, excluded: [] })
  // Pri kabíne: naopak na začiatku.
  await spot.getByRole('button', { name: 'Pri kabíne' }).click()
  await expect(page.locator('ol li').first()).toContainText('Ukážkový case')
  await page.getByRole('button', { name: 'Z boku' }).click()
  await expect(page.getByRole('img', { name: /pohľad z boku/ })).toBeVisible()
  await expect(page.getByRole('meter', { name: 'Využitie nosnosti' })).toHaveAttribute('aria-valuenow', '62')
  // Odškrtnutie v poradí = odškrtnutie v pack liste (fáza Nakladanie).
  await expect(page.getByText('Naložené 0 z 3')).toBeVisible()
  const ticked = page.waitForRequest((req) => req.url().includes('/event_pack_checks') && req.method() === 'POST')
  await page.getByRole('checkbox', { name: 'Naložené: Ukážkový case' }).click()
  expect((await ticked).postDataJSON()).toMatchObject({ event_id: EVENT_ID, case_id: CASE, equipment_id: null, phase: 'out' })
  await page.locator('section').filter({ has: page.getByRole('heading', { name: 'Nakladanie' }) }).screenshot({ path: info.outputPath(`nakladanie-${info.project.name}.png`) })
  // Verzia na zdieľanie: snímka plánu v poradí nakladania (case pri kabíne prvý).
  const version = page.waitForRequest((req) => req.url().includes('/rpc/save_loading_version'))
  await page.getByRole('button', { name: 'Uložiť verziu na zdieľanie (0)' }).click()
  const body = (await version).postDataJSON()
  expect(body._event_id).toBe(EVENT_ID)
  expect(body._plan.vehicles).toHaveLength(1)
  expect(body._plan.vehicles[0]).toMatchObject({ name: 'UK-123AA · Ukážková dodávka', payload_kg: 1000, weight_kg: 62 })
  expect(body._plan.vehicles[0].placements[0]).toMatchObject({ name: 'Ukážkový case', spot: 'cab', pinned: false })
  await expect(page.getByText('Uložená verzia 1.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Zdieľanie plánu nakladania/ })).toBeVisible()
})

test('zdieľaný plán nakladania: nákres zhora, z boku a poradie', async ({ page }, info) => {
  const placement = (name: string, x: number, spot: string | null) => ({ name, x, y: 0, z: 0, length: 60, width: 40, height: 40, weight_kg: 12, rotated: false, on: null, spot, pinned: false })
  const doc = {
    docType: 'loading', recipient: 'Šofér', title: '', version: 1, savedAt: '2026-12-02T09:00:00Z', previousVersion: null, names: {},
    data: {
      vehicles: [{ name: 'Ukážková dodávka', length: 300, width: 170, height: 180, payload_kg: 1000, weight_kg: 24, obstacles: [{ label: 'Podbeh', x: 200, y: 0, z: 0, length: 60, width: 20, height: 30 }], placements: [placement('Ukážkový case 1', 0, 'cab'), placement('Ukážkový case 2', 140, 'doors')] }],
      unplaced: ['Ukážkový sub – nezmestí sa do žiadneho vozidla'],
      note: '',
    },
    previous: null,
    companyName: 'Ukážková firma', logoPath: '', logoStyle: 'auto', contact: '', event: 'Ukážkový koncert', startsOn: '2026-12-05', endsOn: '2026-12-05', venue: 'Ukážková hala',
  }
  await fakeBackend(page, { 'rpc:get_shared_doc': [doc] })
  await page.goto(`/d/${'c'.repeat(64)}`)
  await expect(page.getByRole('heading', { name: 'Plán nakladania' })).toBeVisible()
  await expect(page.getByRole('img', { name: /pohľad zhora/ })).toBeVisible()
  await expect(page.getByRole('img', { name: /pohľad z boku/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /Ukážkový case 2/ })).toContainText('má byť pri dverách')
  await expect(page.getByText('Ukážkový sub – nezmestí sa do žiadneho vozidla')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tlačiť / PDF' })).toBeVisible()
  await page.screenshot({ path: info.outputPath(`nakladanie-zdielane-${info.project.name}.png`), fullPage: true })
})

test('nakladanie: uložené voľby vidí aj posádka bez práva upravovať', async ({ page }) => {
  await signIn(page)
  const CASE = '00000000-0000-4000-8000-0000000000d9'
  const viewer = { role: 'technik', company: { id: COMPANY_ID, name: 'Ukážková firma' }, profile: { email: 'tester@example.com', full_name: 'Tester' }, user_id: USER_ID, company_id: COMPANY_ID }
  await fakeBackend(page, {
    ...fixtures,
    company_members: [viewer],
    'rpc:my_permissions': [['events.view', 'equipment.view', 'vehicles.view', 'cases.view']],
    cases: [{ id: CASE, company_id: COMPANY_ID, name: 'Ukážkový case', inventory_number: '', location_id: null, label_number: '', label_category: '', label_title: '', label_photo_path: '', photo_path: '', weight_kg: 10, width_cm: 40, length_cm: 60, depth_cm: 40, spot_id: null, spot_level: null, note: '', updated_at: '2026-11-01T00:00:00Z' }],
    event_equipment: [{ company_id: COMPANY_ID, event_id: EVENT_ID, equipment_id: '00000000-0000-4000-8000-0000000000a4', quantity: 1, case_id: CASE }],
    vehicles: [{ id: 'v1', company_id: COMPANY_ID, plate: 'UK-123AA', model: 'Ukážková dodávka', vin: '', status: 'active', driver: '', odometer_km: null, stk_until: null, ek_until: null, vignette_until: null, pzp_until: null, casco_until: null, leasing_until: null, photo_path: '', payload_kg: 1000, cargo_length_cm: 300, cargo_width_cm: 170, cargo_height_cm: 170, cargo_obstacles: [], technician_id: null, note: '' }],
    event_pack_checks: [{ id: 'k1', equipment_id: null, case_id: CASE, phase: 'out', checked_by_name: 'Ukážkový technik', checked_at: '2026-12-02T10:00:00Z' }],
    event_loading_prefs: [{ event_id: EVENT_ID, company_id: COMPANY_ID, places: { [CASE]: 'doors' }, vehicles: {}, excluded: [] }],
  })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  await expect(page.getByText('Treba 1 vozidlo')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Miesto: Ukážkový case' })).toHaveCount(0)
  await expect(page.locator('fieldset').filter({ hasText: 'Poradie a vozidlá' })).toContainText('Pri dverách')
  await expect(page.getByRole('checkbox', { name: /UK-123AA/ })).toBeDisabled()
  await expect(page.getByText('Naložené 1 z 1')).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Naložené: Ukážkový case' })).toBeChecked()
  // Návrat: naložený case sa ešte nevrátil – upozornenie a odškrtnutie do fázy Návrat.
  await page.getByRole('group', { name: 'Odškrtávanie' }).getByRole('button', { name: 'Návrat' }).click()
  await expect(page.getByText('Vrátené 0 z 1')).toBeVisible()
  await expect(page.getByRole('alert').filter({ hasText: 'Na event sa naložilo, ale ešte sa nevrátilo (1)' })).toContainText('Ukážkový case · UK-123AA')
  const back = page.waitForRequest((req) => req.url().includes('/event_pack_checks') && req.method() === 'POST')
  await page.getByRole('checkbox', { name: 'Vrátené: Ukážkový case' }).click()
  expect((await back).postDataJSON()).toMatchObject({ event_id: EVENT_ID, case_id: CASE, phase: 'back' })
})

test('po skončení eventu sa cenová ponuka neponúka', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, { ...fixtures, events: [{ ...event, starts_on: '2026-01-10', ends_on: '2026-01-11' }] })
  await page.goto(`/events/${EVENT_ID}`)
  await expect(page.getByText('Odohraný').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Rýchla ponuka' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Cenová ponuka' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Zmluva' })).toBeVisible()
})

test('chýbajúca technika: náhrada zo skladu jedným ťuknutím', async ({ page }) => {
  await signIn(page)
  const light = (id: string, name: string, quantity: number) => ({
    id, company_id: COMPANY_ID, name, kind: 'light', category_id: null, location_id: null, case_id: null, label_role: 'main', quantity, track_units: false, unit_ids: [],
    rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
    service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
    updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {}, attributes: {},
  })
  const OTHER = '00000000-0000-4000-8000-0000000000e2'
  const HEAD = '00000000-0000-4000-8000-0000000000a1'
  await fakeBackend(page, {
    ...fixtures,
    events: [event, { ...event, id: OTHER, name: 'Ukážkový iný event' }],
    equipment: [light(HEAD, 'Ukážková hlava', 4), light('00000000-0000-4000-8000-0000000000a5', 'Ukážková iná hlava', 2)],
    event_equipment: [
      { company_id: COMPANY_ID, event_id: EVENT_ID, equipment_id: HEAD, quantity: 2, case_id: null },
      { company_id: COMPANY_ID, event_id: OTHER, equipment_id: HEAD, quantity: 4, case_id: null },
    ],
  })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  await expect(page.getByText('Chýba 2 ks v tomto termíne.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ukážková iná hlava (2 voľné)' })).toBeEnabled()
})

test('šablóna eventu: uloženie z detailu a nový event zo šablóny', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, {
    ...fixtures,
    event_templates: [{ id: 't1', company_id: COMPANY_ID, name: 'Ukážková svadba', updated_at: '2026-11-01T00:00:00Z', data: { venue: 'Ukážková sála', power: 'cee32', getInTime: '12:00', equipment: [], crew: [{ memberId: null, name: 'Ukážkový technik', role: 'Zvuk' }] } }],
  })
  await page.goto(`/events/${EVENT_ID}`)
  await expect(page.getByRole('button', { name: 'Uložiť ako šablónu' })).toBeVisible()

  await page.goto('/events/new')
  await page.getByLabel('Zo šablóny').selectOption({ label: 'Ukážková svadba' })
  await expect(page.getByLabel('Miesto')).toHaveValue('Ukážková sála')
  await expect(page.getByText('Po uložení sa pridá technika (0 položiek) a posádka (1).')).toBeVisible()
})

const RATING_LINK = '/h/00000000-0000-4000-8000-0000000000ab'

test('hodnotenie od klienta: meno, kontakt a potom odkazy na recenzie', async ({ page, context }, info) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await signIn(page)
  const base = { event: 'Ukážková svadba', startsOn: '2026-11-15', endsOn: '2026-11-15', companyName: 'Ukážková firma', comment: '', links: { google: 'https://g.page/r/ukazka/review', facebook: '', web: 'https://example.com/recenzie' } }
  await fakeBackend(page, { 'rpc:get_event_rating': [{ ...base, stars: null, ratedAt: null }, { ...base, stars: 5, comment: 'Výborný zvuk', ratedAt: '2026-11-16T10:00:00Z', canEdit: true }], 'rpc:rate_event': [null] })
  await page.goto(RATING_LINK)
  await expect(page.getByRole('heading', { name: 'Ako sme sa vám páčili?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Odoslať hodnotenie' })).toBeDisabled()
  await page.getByRole('button', { name: '5 z 5' }).click()
  // Bez mena a kontaktu sa neodošle.
  await page.getByRole('button', { name: 'Odoslať hodnotenie' }).click()
  await expect(page.getByText('Napíšte svoje meno.')).toBeVisible()
  await expect(page.getByText('Napíšte e-mail alebo telefónne číslo.')).toBeVisible()
  await page.screenshot({ path: info.outputPath(`hodnotenie-formular-${info.project.name}.png`), fullPage: true })
  await page.getByLabel('Čo sa vám páčilo').fill('Výborný zvuk')
  await page.getByLabel('Meno a priezvisko *').fill('Jana Ukážková')
  await page.getByLabel('Firma (nepovinné)').fill('Ukážková agentúra')
  await page.getByLabel('E-mail alebo telefón *').fill('jana@example.com')
  const sent = page.waitForRequest((request) => request.url().includes('/rpc/rate_event'))
  await page.getByRole('button', { name: 'Odoslať hodnotenie' }).click()
  expect((await sent).postDataJSON()).toEqual({ _token: RATING_LINK.slice(3), _stars: 5, _comment: 'Výborný zvuk', _name: 'Jana Ukážková', _company: 'Ukážková agentúra', _contact: 'jana@example.com' })
  await expect(page.getByText('Recenziu nám môžete nechať aj na Google alebo na našom webe. Napíšte novú, alebo skopírujte svoj text')).toBeVisible()
  await page.getByRole('button', { name: 'Kopírovať text' }).click()
  await expect(page.getByRole('button', { name: 'Skopírované' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Výborný zvuk')
  await page.screenshot({ path: info.outputPath(`hodnotenie-hotovo-${info.project.name}.png`), fullPage: true })
  await expect(page.getByRole('link', { name: 'Ohodnotiť na Google' })).toHaveAttribute('href', 'https://g.page/r/ukazka/review')
  await expect(page.getByRole('link', { name: 'Ohodnotiť na Facebooku' })).toHaveCount(0)
})

test('po evente sa ponúkne odkaz na hodnotenie', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, { ...fixtures, events: [{ ...event, starts_on: '2026-01-10', ends_on: '2026-01-11' }], event_ratings: [], 'rpc:create_event_rating': ['00000000-0000-4000-8000-0000000000ab'] })
  await page.goto(`/events/${EVENT_ID}`)
  await page.getByRole('button', { name: 'Vytvoriť odkaz na hodnotenie' }).click()
  await expect(page.getByLabel('Odkaz na hodnotenie pre klienta')).toHaveValue(/\/h\/00000000-0000-4000-8000-0000000000ab$/)
})

test('klient svoje hodnotenie upraví cez ten istý odkaz', async ({ page }) => {
  await signIn(page)
  const base = { event: 'Ukážková svadba', startsOn: '2026-11-15', endsOn: '2026-11-15', companyName: 'Ukážková firma', ratedAt: '2026-11-16T10:00:00Z', canEdit: true, name: 'Jana Ukážková', company: '', contact: '0900 123 456', links: { google: 'https://g.page/r/ukazka/review', facebook: '', web: '' } }
  await fakeBackend(page, { 'rpc:get_event_rating': [{ ...base, stars: 3, comment: 'Dobre' }, { ...base, stars: 5, comment: 'Výborne' }], 'rpc:rate_event': [null] })
  await page.goto(RATING_LINK)
  // Odkazy na recenzie ukáže, čo pošle databáza – aj pri 3 hviezdičkách (predvolené nastavenie firmy).
  await expect(page.getByText('Mrzí nás, že nie všetko bolo podľa predstáv.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ohodnotiť na Google' })).toBeVisible()
  await page.getByRole('button', { name: 'Upraviť hodnotenie' }).click()
  await expect(page.getByLabel('Meno a priezvisko *')).toHaveValue('Jana Ukážková')
  await page.getByRole('button', { name: '5 z 5' }).click()
  await page.getByLabel('Čo sa vám páčilo').fill('Výborne')
  const sent = page.waitForRequest((request) => request.url().includes('/rpc/rate_event'))
  await page.getByRole('button', { name: 'Uložiť zmeny' }).click()
  expect((await sent).postDataJSON()).toMatchObject({ _stars: 5, _comment: 'Výborne', _name: 'Jana Ukážková', _contact: '0900 123 456' })
  await expect(page.getByText('Ďakujeme za hodnotenie ★★★★★')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ohodnotiť na Google' })).toBeVisible()
})

test('admin vidí, kto hodnotil, a hodnotenie zmaže', async ({ page }, info) => {
  await signIn(page)
  const rating = { event_id: EVENT_ID, stars: 2, comment: 'Ukážkový text', rated_at: '2026-01-12T10:00:00Z', edited_at: '2026-01-13T10:00:00Z', author_name: 'Jana Ukážková', author_company: 'Ukážková agentúra' }
  await fakeBackend(page, {
    ...fixtures, events: [{ ...event, starts_on: '2026-01-10', ends_on: '2026-01-11' }], event_ratings: [rating],
    'rpc:event_rating_private': [{ token: RATING_LINK.slice(3), contact: 'jana@example.com' }], 'rpc:delete_event_rating': [null],
  })
  await page.goto(`/events/${EVENT_ID}`)
  const card = page.getByRole('region', { name: 'Hodnotenie od klienta' })
  await expect(card.getByText('Jana Ukážková, Ukážková agentúra')).toBeVisible()
  await expect(card.getByText('(upravené 13. 1. 2026)')).toBeVisible()
  await expect(card.getByRole('link', { name: 'jana@example.com' })).toHaveAttribute('href', 'mailto:jana%40example.com')
  await expect(card.getByRole('button', { name: 'Kopírovať hodnotenie' })).toBeVisible()
  await expect(card.getByRole('button', { name: 'Kopírovať odkaz pre klienta' })).toBeVisible()
  await card.screenshot({ path: info.outputPath(`hodnotenie-karta-${info.project.name}.png`) })
  page.on('dialog', (dialog) => void dialog.accept())
  const sent = page.waitForRequest((request) => request.url().includes('/rpc/delete_event_rating'))
  await card.getByRole('button', { name: 'Zmazať hodnotenie' }).click()
  expect((await sent).postDataJSON()).toEqual({ _event_id: EVENT_ID })
})

test('pri nastavení len 4–5 hviezdičiek databáza odkazy nepošle a stránka ich neukáže', async ({ page }) => {
  await signIn(page)
  const base = { event: 'Ukážková svadba', startsOn: '2026-11-15', endsOn: '2026-11-15', companyName: 'Ukážková firma', ratedAt: '2026-11-16T10:00:00Z', canEdit: true, comment: 'Dobre' }
  await fakeBackend(page, { 'rpc:get_event_rating': [{ ...base, stars: 3, links: { google: '', facebook: '', web: '' } }] })
  await page.goto(RATING_LINK)
  await expect(page.getByText('Ďakujeme za hodnotenie ★★★☆☆')).toBeVisible()
  await expect(page.getByText('Recenziu nám môžete nechať aj')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Ohodnotiť na/ })).toHaveCount(0)
})

test.describe('klient s anglickým prehliadačom', () => {
  // Bez uloženého jazyka: rozhoduje prehliadač klienta.
  test.use({ locale: 'en-US', storageState: { cookies: [], origins: [] } })

  // Prihlásený prehliadač: prvá udalosť prihlásenia nesmie vymazať dotaz verejnej stránky, ktorá sa práve načítava
  // (inak ostane navždy na „Načítavam…“). Pozri AuthProvider.
  test('hodnotenie sa ukáže po anglicky', async ({ page }) => {
    await signIn(page)
    await fakeBackend(page, {
      'rpc:get_event_rating': [{ event: 'Ukážková svadba', startsOn: '2026-11-15', endsOn: '2026-11-15', companyName: 'Ukážková firma', stars: null, comment: '', ratedAt: null, canEdit: false, name: '', company: '', contact: '', links: { google: '', facebook: '', web: '' } }],
    })
    await page.goto(RATING_LINK)
    await expect(page.getByRole('heading', { name: 'How did we do?' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Send rating' })).toBeVisible()
  })
})

test('ďalší ročník akcie: technika a posádka z minula sa pridajú po uložení', async ({ page }) => {
  const NEW_ID = '00000000-0000-4000-8000-0000000000e2'
  const GEAR = '00000000-0000-4000-8000-0000000000a1'
  await signIn(page)
  await fakeBackend(page, {
    ...fixtures,
    event_equipment: [{ company_id: COMPANY_ID, event_id: EVENT_ID, equipment_id: GEAR, quantity: 2, case_id: null }],
    event_crew: [{ id: 'c1', company_id: COMPANY_ID, event_id: EVENT_ID, member_id: null, name: 'Ukážkový technik', role: 'Zvuk' }],
  })
  // Náhradná databáza pri zápise nič nevracia – nový event potrebuje svoje id.
  await page.route((url) => url.href.startsWith(`${FAKE_SUPABASE}/rest/v1/events?`), (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ id: NEW_ID }) })
      : route.fallback())
  await page.goto('/events/new')
  await page.getByLabel('Názov eventu *').fill('Ukážkový festival 2027')
  await expect(page.getByText('položiek techniky: 1.')).toBeVisible()
  await page.getByLabel(/Po uložení pridať aj techniku a posádku/).check()
  const sent = (table: string) => page.waitForRequest((req) => req.url().includes(`/rest/v1/${table}`) && req.method() === 'POST')
  const gear = sent('event_equipment')
  const crew = sent('event_crew')
  await page.getByRole('button', { name: 'Uložiť', exact: true }).click()
  expect((await gear).postDataJSON()).toMatchObject({ event_id: NEW_ID, equipment_id: GEAR })
  expect((await crew).postDataJSON()).toMatchObject({ event_id: NEW_ID, name: 'Ukážkový technik', role: 'Zvuk' })
})

