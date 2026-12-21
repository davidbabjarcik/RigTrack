import { expect, test } from '@playwright/test'
import { COMPANY_ID, fakeBackend, signIn } from './fakeBackend'

// HF plán: export frekvencií pre Shure Wireless Workbench.
const EVENT_ID = '00000000-0000-4000-8000-0000000000f1'
const event = { id: EVENT_ID, company_id: COMPANY_ID, name: 'Ukážkový festival', client: '', venue: 'Námestie', starts_on: '2026-11-15', ends_on: '2026-11-15', status: 'planned', note: '' }
const channel = (id: string, freq: number | null) => ({ id, name: `Spev ${id}`, kind: 'mic', equipment_id: null, min_mhz: 606, max_mhz: 630, freq_mhz: freq, locked: false })

test('HF plán: export pre Wireless Workbench', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, {
    events: [event],
    event_rf_plans: [{ event_id: EVENT_ID, company_id: COMPANY_ID, place: '', note: '', version: 1, updated_at: '2026-11-01T10:00:00Z', excluded_tv: [], settings: {}, channels: [channel('1', 614.875), channel('2', null), channel('3', 614.125)] }],
  })
  await page.goto(`/events/${EVENT_ID}/rf`)
  await expect(page.getByRole('heading', { name: 'HF frekvenčný plán' })).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'WWB' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('hf-plan-Ukážkový festival-wwb.txt')
  const text = Buffer.concat(await (await file.createReadStream()).toArray()).toString('utf8')
  // Len zadané frekvencie, od najnižšej, jedna na riadok.
  expect(text).toBe('614.125\r\n614.875\r\n')
  await expect(page.getByText('Import frequencies from file')).toBeVisible()
  await page.screenshot({ path: info.outputPath('hf.png') })
})
