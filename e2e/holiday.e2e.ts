import { expect, test, type Page } from '@playwright/test'
import { fakeBackend, signIn } from './fakeBackend'

// Vianoce v minulosti: prihlásenie z testu ostáva platné.
async function open(page: Page, when: string) {
  await page.clock.setFixedTime(new Date(when))
  await signIn(page, { holidayGreeting: true })
  await fakeBackend(page)
}

const greeting = (page: Page) => page.getByRole('dialog', { name: 'Šťastné a veselé Vianoce 2025' })

test('vianočný pozdrav sa cez sviatky ukáže a po zavretí sa nevráti', async ({ page }) => {
  await open(page, '2025-12-24T10:00:00')
  await page.goto('/')
  await expect(greeting(page)).toContainText('Váš RigTrack')
  await greeting(page).getByRole('button', { name: 'Zavrieť' }).click()
  await expect(greeting(page)).toBeHidden()

  await page.reload()
  await expect(page.getByRole('main')).toBeVisible()
  await expect(greeting(page)).toBeHidden()
})

test('pozdrav počká, kým sa zvolí ukladanie údajov', async ({ page }) => {
  await open(page, '2025-12-24T10:00:00')
  await page.addInitScript(() => localStorage.removeItem('rigtrack:consent'))
  await page.goto('/')
  await expect(page.getByRole('main')).toBeVisible()
  await expect(greeting(page)).toBeHidden()

  await page.getByRole('button', { name: 'Prijať všetky' }).click()
  await expect(greeting(page)).toBeVisible()
})

test('mimo sviatkov sa pozdrav neukáže', async ({ page }) => {
  await open(page, '2025-06-15T10:00:00')
  await page.goto('/')
  await expect(page.getByRole('main')).toBeVisible()
  await expect(page.getByRole('dialog', { name: /Vianoce/ })).toHaveCount(0)
})
