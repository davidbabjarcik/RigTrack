import { expect, test, type Page } from '@playwright/test'
import { COMPANY_ID, USER_ID, fakeBackend, signIn } from './fakeBackend'

// Klik na číslo v štatistikách otvorí zoznam, z ktorého to číslo je – s nastaveným filtrom.
const piece = (id: string, name: string, kind: string, quantity: number, attributes: object = {}, status = 'available') => ({
  id: `00000000-0000-4000-8000-0000000000${id}`, name, kind, category_id: null, location_id: null, case_id: null, label_role: 'main', quantity, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status, note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {},
  attributes,
})
const box = (id: string, name: string) => ({
  id: `00000000-0000-4000-8000-0000000000${id}`, company_id: COMPANY_ID, name, inventory_number: '', location_id: null, label_number: '', label_category: '', label_title: '', label_photo_path: '', photo_path: '',
  weight_kg: null, width_cm: null, length_cm: null, depth_cm: null, spot_id: null, spot_level: null, note: '', updated_at: '2026-11-01T00:00:00Z', layout: {},
})
const task = (id: string, title: string, dueOn: string | null) => ({ id, title, note: '', assignee_id: USER_ID, assignee_ids: [USER_ID], priority: 'none', due_on: dueOn, status: 'open', created_by: USER_ID, category: '', link: '' })

const fixtures = {
  user_prefs: [{ prefs: { dashboardWidgetsMobile: ['stats'], statsTiles: ['pieces', 'cables', 'cableMeters', 'inService', 'emptyCases', 'overdue'] } }],
  equipment: [
    piece('b1', 'Ukážkový pult', 'audio', 1),
    piece('b2', 'Ukážkový kábel XLR', 'cable', 10, { connector: 'XLR', lengthM: 10 }),
    piece('b3', 'Ukážkový kábel PowerCon', 'cable', 2, { connector: 'PowerCon', lengthM: 5 }),
    piece('b4', 'Ukážková pokazená hlava', 'light', 1, {}, 'in_service'),
    piece('b5', 'Ukážková páska', 'consumable', 20),
  ],
  cases: [box('c1', 'Ukážkový prázdny case')],
  tasks: [task('t1', 'Ukážková zmeškaná úloha', '2020-01-01'), task('t2', 'Ukážková budúca úloha', '2099-01-01')],
}

const tile = (page: Page, label: string) => page.getByRole('link', { name: new RegExp(`^\\d+ ${label.replace(/[()]/g, '\\$&')}$`) })
const shown = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(name) })
const chip = (page: Page, label: string) => page.getByRole('button', { name: `Zrušiť filter: ${label}`, exact: true })

async function openPanel(page: Page) {
  await signIn(page)
  await fakeBackend(page, fixtures)
  await page.goto('/panel')
}

test('káble zo štatistík otvoria len káble a filter ostane aj po návrate z detailu', async ({ page }) => {
  await openPanel(page)
  await tile(page, 'Káble (ks)').click()
  await expect(page).toHaveURL((url) => url.pathname === '/equipment' && url.search === '')
  await expect(page.getByText('2 z 5 položiek · 12 ks · 110 m')).toBeVisible()
  // Panel filtrov ostáva zavretý, zapnutý filter je vidieť ako štítok a káble sú hneď pod ním.
  await expect(chip(page, 'Kábel')).toBeVisible()
  await expect(page.getByLabel('Druh', { exact: true })).toHaveCount(0)
  // Aj na mobile s upozorneniami hore je prvý kábel celý na obrazovke, nie pod spodnou lištou.
  await expect(shown(page, 'Ukážkový kábel XLR')).toBeInViewport({ ratio: 1 })
  const bar = await page.locator('nav.fixed').boundingBox()
  if (bar) {
    const item = (await shown(page, 'Ukážkový kábel XLR').boundingBox())!
    expect(item.y + item.height).toBeLessThanOrEqual(bar.y)
  }
  await expect(shown(page, 'Ukážkový pult')).toHaveCount(0)
  await expect(shown(page, 'Ukážková páska')).toHaveCount(0)
  await shown(page, 'Ukážkový kábel XLR').click()
  await expect(page.getByRole('heading', { name: 'Ukážkový kábel XLR' })).toBeVisible()
  await page.goBack()
  await expect(page.getByText('2 z 5 položiek · 12 ks · 110 m')).toBeVisible()
  await page.getByRole('button', { name: 'Viac filtrov (1)' }).click()
  await expect(page.getByLabel('Druh', { exact: true })).toHaveValue('cable')
  await page.getByRole('button', { name: 'Viac filtrov (1)' }).click()
  await chip(page, 'Kábel').click()
  await expect(shown(page, 'Ukážkový pult')).toBeVisible()
})

test('technika bez káblov, v servise, prázdne cases a úlohy po termíne', async ({ page }) => {
  await openPanel(page)
  await tile(page, 'Kusov techniky (bez káblov)').click()
  await expect(page.getByText('2 z 5 položiek · 2 ks')).toBeVisible()
  await expect(shown(page, 'Ukážkový kábel XLR')).toHaveCount(0)

  await page.goto('/panel')
  await tile(page, 'V servise').click()
  await expect(page.getByText('1 z 5 položiek · 1 ks')).toBeVisible()
  await expect(chip(page, 'V servise')).toBeVisible()

  await page.goto('/panel')
  await tile(page, 'Prázdne cases').click()
  await expect(page.getByLabel('Obsah')).toHaveValue('empty')

  await page.goto('/panel')
  await tile(page, 'Moje úlohy po termíne').click()
  await expect(page.getByText('Ukážková zmeškaná úloha')).toBeVisible()
  await expect(page.getByText('Ukážková budúca úloha')).toHaveCount(0)
})

test('na stránke Štatistiky riadok s konektorom ukáže len tie káble', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, fixtures)
  await page.goto('/stats')
  await page.getByRole('link', { name: 'PowerCon 10 m' }).click()
  await expect(chip(page, 'PowerCon')).toBeVisible()
  await expect(chip(page, 'Kábel')).toBeVisible()
  await expect(shown(page, 'Ukážkový kábel PowerCon')).toBeVisible()
  await expect(shown(page, 'Ukážkový kábel XLR')).toHaveCount(0)
  // Riadok bol nízko na stránke – nová stránka sa aj tak otvorí od začiatku.
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})
