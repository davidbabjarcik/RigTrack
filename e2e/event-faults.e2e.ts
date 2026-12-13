import { expect, test } from '@playwright/test'
import { COMPANY_ID, fakeBackend, signIn } from './fakeBackend'

// Čo nešlo na akcii: na sklade to uvidia pri technike a v zozname na kontrolu – funguje, alebo do servisu.
const WASH = '00000000-0000-4000-8000-0000000000b1'
const EVENT = '00000000-0000-4000-8000-0000000000b2'
const equipment = [
  {
    id: WASH, company_id: COMPANY_ID, name: 'Ukážkový wash', kind: 'light', category_id: null, location_id: null, case_id: null, label_role: null, quantity: 8, track_units: true, unit_ids: [],
    rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
    service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
    updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {}, attributes: {},
  },
]
const request = {
  id: 'r1', equipment_id: WASH, vehicle_id: null, event_id: EVENT, unit_id: 4, title: 'Nešlo na akcii: Ukážkový wash #4', description: 'po hodine zhaslo', priority: 'normal',
  status: 'open', response: '', requested_by: null, requested_by_name: 'Ukážkový technik', created_at: '2026-12-06T22:00:00Z', resolved_at: null,
}
const events = [{ id: EVENT, company_id: COMPANY_ID, name: 'Ukážková akcia', starts_on: '2026-12-06', ends_on: '2026-12-06', status: 'confirmed', equipment: [], crew: [] }]

test('na kontrolu po akciách: sklad potvrdí poruchu a pošle do servisu', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, { equipment, service_requests: [request], events })
  await page.goto('/equipment')
  await page.getByRole('link', { name: 'Na kontrolu po akciách (1)' }).click()
  await expect(page.getByRole('heading', { name: 'Na kontrolu po akciách' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ukážkový wash #4' })).toBeVisible()
  await expect(page.getByText('po hodine zhaslo')).toBeVisible()
  await page.getByLabel('Čo ste zistili (nepovinné)').fill('uvoľnený DMX konektor')
  const checked = page.waitForRequest((req) => req.url().includes('/rpc/resolve_event_fault'))
  await page.getByRole('button', { name: 'Do servisu' }).click()
  expect((await checked).postDataJSON()).toEqual({ _request_id: 'r1', _ok: false, _note: 'uvoľnený DMX konektor' })

  await page.goto(`/equipment/${WASH}`)
  await expect(page.getByRole('region', { name: 'Na kontrolu po akcii' })).toContainText('Na akcii to nešlo, ako malo')
})
