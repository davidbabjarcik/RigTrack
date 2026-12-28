import { expect, test } from '@playwright/test'
import { COMPANY_ID, USER_ID, fakeBackend, signIn } from './fakeBackend'

// Termíny vozidla: Overiť otvorí oficiálnu stránku, Overené potvrdí dátum; pri termíne kto a kedy overil.
const ID = '00000000-0000-4000-8000-0000000000b1'
const vehicle = {
  id: ID, company_id: COMPANY_ID, plate: 'UK-123AA', model: 'Ukážková dodávka', vin: '', status: 'active', driver: '', odometer_km: null,
  stk_until: '2027-03-01', ek_until: '2027-03-01', vignette_until: null, pzp_until: null, casco_until: '2027-05-01', leasing_until: null, photo_path: '',
  payload_kg: null, cargo_length_cm: null, cargo_width_cm: null, cargo_height_cm: null, cargo_obstacles: [], technician_id: null, note: '',
  deadline_checks: { stk: { until: '2027-03-01', on: '2026-12-02', by: 'x', byName: 'Ukážkový technik' }, ek: { until: '2026-03-01', on: '2025-12-02', byName: 'Starý' } },
}

test('termíny vozidla: overené, Overiť a potvrdenie', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, { vehicles: [vehicle], 'rpc:verify_vehicle_deadline': [{}] })
  await page.goto(`/vehicles/${ID}`)
  const stk = page.getByRole('listitem').filter({ hasText: /^STK/ })
  await expect(stk.getByText('overené 2. 12. 2026 · Ukážkový technik')).toBeVisible()
  await expect(stk.getByRole('link', { name: 'Overiť' })).toHaveAttribute('href', 'https://www.stkonline.sk/spz/UK123AA')
  await expect(stk.getByRole('link', { name: 'Overiť' })).toHaveAttribute('rel', 'noopener noreferrer')
  // EK má overený iný (starší) dátum → neoverené; havarijné poistenie sa neoveruje.
  await expect(page.getByRole('listitem').filter({ hasText: /^Emisná kontrola/ }).getByText('neoverené')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: /^Havarijné poistenie/ }).getByRole('link', { name: 'Overiť' })).toHaveCount(0)
  const vignette = page.getByRole('listitem').filter({ hasText: /^Diaľničná známka/ })
  await expect(vignette.getByText('nezadané')).toBeVisible()
  await expect(vignette.getByRole('link', { name: 'Overiť' })).toHaveAttribute('href', /eznamka\.sk/)
  await page.screenshot({ path: info.outputPath(`vozidlo-terminy-${info.project.name}.png`), fullPage: true })

  await vignette.getByRole('button', { name: 'Overené' }).click()
  await page.getByLabel('Platí do (podľa overenia)').fill('2027-01-31')
  const request = page.waitForRequest((req) => req.url().includes('/rpc/verify_vehicle_deadline'))
  await page.getByRole('button', { name: 'Potvrdiť' }).click()
  // Kto a kedy sa neposiela – doplní ich server.
  expect((await request).postDataJSON()).toEqual({ _vehicle_id: ID, _key: 'vignette', _until: '2027-01-31' })
})

test('termíny vozidla: Overiť bez Overené svieti na červeno, kým sa nepotvrdí', async ({ page, context }, info) => {
  await signIn(page)
  await context.route(/stkonline\.sk|eznamka\.sk/, (route) => route.fulfill({ body: 'ok' }))
  await fakeBackend(page, { vehicles: [vehicle], 'rpc:verify_vehicle_deadline': [{}] })
  await page.goto(`/vehicles/${ID}`)
  // EK má overený iný dátum, takže kliknutie na Overiť ostane nedokončené.
  const ek = page.getByRole('listitem').filter({ hasText: /^Emisná kontrola/ })
  const warning = ek.getByRole('alert')
  await expect(warning).toHaveCount(0)
  const popup = context.waitForEvent('page')
  await ek.getByRole('link', { name: 'Overiť' }).click()
  await (await popup).close()
  await expect(warning).toContainText('Overenie nie je dokončené')
  // Upozornenie vydrží aj po obnovení stránky.
  await page.reload()
  await expect(warning).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: /^STK/ }).getByRole('alert')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath(`vozidlo-neoverene-${info.project.name}.png`), fullPage: true })
  // Aj na prehľade.
  await page.goto('/')
  const home = page.getByRole('alert').filter({ hasText: 'Nedokončené overenie termínov' })
  await expect(home).toContainText('UK-123AA · Emisná kontrola')
  await home.getByRole('link').click()
  await expect(page).toHaveURL(new RegExp(`/vehicles/${ID}$`))

  await ek.getByRole('button', { name: 'Overené' }).click()
  await page.getByRole('button', { name: 'Potvrdiť' }).click()
  // Formulár sa zavrie až po uložení – obnovenie skôr by nechalo overenie nedokončené.
  await expect(page.getByRole('button', { name: 'Potvrdiť' })).toHaveCount(0)
  await expect(warning).toHaveCount(0)
  await page.reload()
  await expect(ek.getByText('neoverené')).toBeVisible()
  await expect(warning).toHaveCount(0)
  await page.goto('/')
  await expect(page.getByText('Nedokončené overenie termínov')).toHaveCount(0)
})

test('termíny vozidla: bez práva upravovať len Overiť', async ({ page }) => {
  await signIn(page)
  const viewer = { role: 'technik', company: { id: COMPANY_ID, name: 'Ukážková firma' }, profile: { email: 'tester@example.com', full_name: 'Tester' }, user_id: USER_ID, company_id: COMPANY_ID }
  await fakeBackend(page, { vehicles: [vehicle], company_members: [viewer], 'rpc:my_permissions': [['vehicles.view', 'vehicles.log']] })
  await page.goto(`/vehicles/${ID}`)
  await expect(page.getByText('overené 2. 12. 2026 · Ukážkový technik')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Overiť' }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Overené' })).toHaveCount(0)
})
