import { expect, test, type Page } from '@playwright/test'
import { fakeBackend, signIn } from './fakeBackend'

// Prvé otvorenie (bez uloženého jazyka): appka sa neprihláseného opýta, v akom jazyku ju chce.
test.use({ storageState: { cookies: [], origins: [] } })

const prompt = (page: Page) => page.getByRole('dialog', { name: /Vyberte jazyk/ })
const englishHeading = (page: Page) => page.getByRole('heading', { name: 'Warehouse, shows and documents for sound and light' })

test('pri prvom otvorení sa appka opýta na jazyk a voľbu si zapamätá', async ({ page }) => {
  await fakeBackend(page)
  await page.goto('/')
  // Predvýraznený je jazyk prehliadača.
  await expect(prompt(page).getByRole('button', { name: 'Slovenčina' })).toBeFocused()
  await prompt(page).getByRole('button', { name: 'English' }).click()
  await expect(prompt(page)).toHaveCount(0)
  await expect(englishHeading(page)).toBeVisible()
  // Voľba sa pamätá, aj keď niekto odmietne nepovinné ukladanie.
  await page.getByRole('button', { name: 'Reject optional' }).click()
  await page.reload()
  await expect(englishHeading(page)).toBeVisible()
  await expect(prompt(page)).toHaveCount(0)
})

test('na stránke na odkaz ani prihláseného sa na jazyk nepýta', async ({ page }) => {
  await fakeBackend(page)
  await page.goto('/h/00000000-0000-4000-8000-0000000000ab')
  await expect(page.getByRole('button', { name: 'Prijať všetky' })).toBeVisible()
  await expect(prompt(page)).toHaveCount(0)

  await signIn(page)
  await page.goto('/')
  await expect(page.getByRole('main')).toBeVisible()
  await expect(prompt(page)).toHaveCount(0)
})
