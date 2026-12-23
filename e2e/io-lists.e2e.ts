import { expect, test } from '@playwright/test'
import { COMPANY_ID, fakeBackend, signIn } from './fakeBackend'

// Input / output list akcie: varovania, import CSV s náhľadom a výstupy (monitory, PA).
const EVENT_ID = '00000000-0000-4000-8000-0000000000e1'
const MIC = '00000000-0000-4000-8000-0000000000a1'
const event = {
  id: EVENT_ID, company_id: COMPANY_ID, name: 'Ukážkový koncert', client: '', venue: 'Sála', starts_on: '2026-11-15', ends_on: '2026-11-15', status: 'planned', note: '',
  organizer: '', organizer_person: '', organizer_phone: '', organizer_email: '', description: '', get_in_time: null, show_time: null, show_end_time: null,
  setting: 'indoor', power: '', power_count: 1, power_note: '', weather_place: '',
}
const mic = { id: MIC, company_id: COMPANY_ID, name: 'Ukážkový kondenzátor', kind: 'audio', manufacturer: 'Ukážka', model: 'K1', quantity: 1, track_units: false, unit_ids: [], status: 'available', photo_path: 'x.jpg', category_id: 'c', attributes: { micType: 'condenser' }, updated_at: '2026-11-01T00:00:00Z' }
const patch = (id: string, channel: number, name: string) => ({ id, channel, name, stagebox: 'SB1', stagebox_input: 1, source: 'mic', equipment_id: MIC, capsule_id: null, connector: '', stand: 'tall', phantom: false, note: '', insert_note: '', color: '', company_id: COMPANY_ID, event_id: EVENT_ID })
const output = { id: 'o1', number: 1, name: 'Wedge spev', kind: 'wedge', mix: 'Mix 1', destination: 'SB1 OUT 1', equipment_id: null, stereo: false, note: '', company_id: COMPANY_ID, event_id: EVENT_ID }

test('input list: varovania, výstupy a návrh z CSV', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, { events: [event], equipment: [mic], event_patch: [patch('p1', 1, 'Spev'), patch('p2', 2, 'Gitara')], event_outputs: [output] })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  const warnings = page.getByRole('list', { name: 'Varovania' })
  await expect(warnings.getByText('Vstup SB1-1 je použitý viackrát (kanály 1, 2)')).toBeVisible()
  await expect(warnings.getByText('Kondenzátorový mikrofón bez phantomu 48 V (kanály 1, 2)')).toBeVisible()
  await expect(warnings.getByText('Ukážkový kondenzátor: v liste 2×, vo firme len 1 ks')).toBeVisible()
  await expect(page.getByText('Stojany: 2× Vysoký stojan')).toBeVisible()
  await expect(page.getByText('Wedge spev')).toBeVisible()
  await expect(page.getByRole('button', { name: 'CSV výstupy' })).toBeVisible()

  await page.locator('input[type=file][accept*=csv]').setInputFiles({ name: 'rider.csv', mimeType: 'text/csv', buffer: Buffer.from('Kanál;Názov;Mikrofón\n1;Kick;Beta 91A\n2;Spev;Ukážka K1\n3;Bass;DI') })
  const preview = page.getByRole('dialog', { name: 'Návrh input listu' })
  await expect(preview.getByText('Návrh z „rider.csv“ – 3 kanálov.', { exact: false })).toBeVisible()
  await expect(preview.getByRole('cell', { name: 'Ukážkový kondenzátor' })).toBeVisible()
  await expect(preview.getByRole('button', { name: 'Pridať za koniec' })).toBeVisible()
  await page.screenshot({ path: info.outputPath(`io-list-${info.project.name}.png`), fullPage: true })
  await preview.getByRole('button', { name: 'Zrušiť' }).click()
  await expect(preview).toHaveCount(0)
})

test('scéna X32 / M32: mená, farby a phantom do scény z pultu', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, { events: [event], equipment: [mic], event_patch: [{ ...patch('p1', 1, 'Spev'), color: 'red', phantom: true }], event_outputs: [output] })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  const scene = ['#4.0# "Ukazka" "" %000000000 1', '/config/routing/IN AN1-8 AN9-16 AN17-24 AN25-32 AUX1-4', '/ch/01/config "" 1 OFF 1', '/bus/01/config "" 1 CY', '/headamp/000 +30.0 OFF', ''].join('\n')
  await page.locator('input[type=file][accept=".scn"]').setInputFiles({ name: 'zaklad.scn', mimeType: 'application/octet-stream', buffer: Buffer.from(scene) })
  const panel = page.getByRole('dialog', { name: 'Scéna X32 / M32' })
  await expect(panel.getByText('Scéna „zaklad.scn“ – zmenených riadkov: 3.')).toBeVisible()
  await expect(panel.getByText('/ch/01/config "Spev" 1 RD 1')).toBeVisible()
  await expect(panel.getByText('/headamp/000 +30.0 ON')).toBeVisible()
  await expect(panel.getByText('/bus/01/config "Wedge spev" 1 CY')).toBeVisible()
  const download = page.waitForEvent('download')
  await panel.getByRole('button', { name: 'Stiahnuť upravenú scénu' }).click()
  expect((await download).suggestedFilename()).toBe('Ukazkovy_koncert.scn')
  await page.screenshot({ path: info.outputPath(`x32-scena-${info.project.name}.png`), fullPage: true })
})

test('scéna X32 / M32: zostava pultu – stagebox na AES50 A, routing vstupov a výstupov', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, {
    events: [event],
    equipment: [mic],
    event_patch: [{ ...patch('p1', 1, 'Spev'), stagebox_input: 9, phantom: true }],
    event_outputs: [output, { ...output, id: 'o2', number: 2, name: 'PA', kind: 'pa', mix: 'Main', stereo: true }],
  })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  await page.getByRole('button', { name: 'Zostava pultu' }).click()
  const region = page.getByRole('region', { name: 'Zostava pultu' })
  await region.getByLabel('Pult').selectOption('x32compact')
  await region.getByLabel('AES50 A – typ').selectOption('s16')
  const saved = page.waitForRequest((req) => req.url().includes('/event_console_setups') && req.method() === 'POST')
  await region.getByLabel('AES50 A – meno v input liste').fill('SB1')
  await region.getByLabel('Zásuvka: Wedge spev').selectOption('A:1')
  await region.getByLabel('Zásuvka: PA').selectOption('L:7')
  await expect(region.getByLabel('Výsledný routing')).toContainText('A9-16')
  await expect(region.getByLabel('Výsledný routing')).toContainText('AES50 A: blok 1 = OUT9-16')
  expect((await saved).postDataJSON()).toMatchObject({ event_id: EVENT_ID, company_id: COMPANY_ID, setup: { model: 'x32compact' } })
  // Stereo PA na zásuvku 8 by pretieklo za 8 výstupov Compactu.
  await region.getByLabel('Zásuvka: PA').selectOption('L:8')
  await expect(region.getByText('Zásuvka mimo rozsahu pultu alebo stageboxu: PA')).toBeVisible()
  await region.getByLabel('Zásuvka: PA').selectOption('L:7')
  await region.screenshot({ path: info.outputPath(`x32-zostava-${info.project.name}.png`) })

  const scene = [
    '#4.0# "Ukazka" "" %000000000 1',
    '/config/routing/IN AN1-8 AN9-16 AN17-24 AN25-32 AUX1-4',
    '/config/routing/AES50A OUT1-8 OUT9-16 OUT1-8 OUT9-16 P161-8 P169-16',
    '/config/routing/OUT OUT1-4 OUT5-8 OUT9-12 OUT13-16',
    '/ch/01/config "" 1 OFF 1',
    '/bus/01/config "" 1 CY',
    '/headamp/000 +30.0 OFF',
    '/headamp/032 +30.0 OFF',
    '/outputs/main/07 4 POST OFF',
    '/outputs/main/08 4 POST OFF',
    '/outputs/main/09 12 POST OFF',
    '',
  ].join('\n')
  await page.locator('input[type=file][accept=".scn"]').setInputFiles({ name: 'zaklad.scn', mimeType: 'application/octet-stream', buffer: Buffer.from(scene) })
  const panel = page.getByRole('dialog', { name: 'Scéna X32 / M32' })
  // Vstup 9 stageboxu na AES50 A → blok A9-16 na mieste kanála 1; headamp stageboxu (040) v tejto scéne nie je.
  await expect(panel.getByText('/config/routing/IN A9-16 AN9-16 AN17-24 AN25-32 AUX1-4')).toBeVisible()
  await expect(panel.getByText('/ch/01/config "Spev" 1 OFF 1')).toBeVisible()
  await expect(panel.getByText('/headamp/000 +30.0 ON')).toHaveCount(0)
  await expect(panel.getByText('/config/routing/AES50A OUT9-16 OUT9-16 OUT1-8 OUT9-16 P161-8 P169-16')).toBeVisible()
  await expect(panel.getByText('/outputs/main/07 1 POST OFF')).toBeVisible()
  await expect(panel.getByText('/outputs/main/08 2 POST OFF')).toBeVisible()
  await expect(panel.getByText('/outputs/main/09 4 POST OFF')).toBeVisible()
})

test('zdieľanie input listu: zoznam odkazov a stránka pre príjemcu so zmenami', async ({ page }, info) => {
  await signIn(page)
  const share = { id: 's1', company_id: COMPANY_ID, doc_type: 'iolist', doc_id: EVENT_ID, recipient: 'FOH technik klubu', token: 'a'.repeat(64), expires_on: null, revoked_at: null, created_at: '2026-11-20T10:00:00Z', view_count: 2, last_viewed_at: '2026-11-21T18:30:00Z', last_viewed_version: 1, doc_share_views: [{ version: 1, viewed_at: '2026-11-21T18:30:00Z' }] }
  const input = (channel: number, name: string, phantom = false) => ({ channel, name, source: 'mic', equipment_id: channel === 1 ? MIC : null, stagebox: 'SB1', stagebox_input: channel, phantom, stand: 'tall', insert_note: '', color: channel === 1 ? 'red' : '', note: '' })
  const doc = {
    docType: 'iolist', recipient: 'FOH technik klubu', title: '', version: 2, savedAt: '2026-11-22T09:00:00Z', previousVersion: 1,
    data: { inputs: [input(1, 'Spev'), input(2, 'Gitara', true)], outputs: [{ number: 1, name: 'Wedge spev', kind: 'wedge', mix: 'Mix 1', destination: 'SB1 OUT 1', equipment_id: null, stereo: false, note: '' }] },
    previous: { inputs: [input(1, 'Spev'), input(2, 'Gitara'), input(3, 'Basa')], outputs: [] },
    names: { [MIC]: 'Ukážkový kondenzátor' }, companyName: 'Ukážková firma', logoPath: '', logoStyle: 'auto', contact: 'info@example.com',
    event: 'Ukážkový koncert', startsOn: '2026-11-15', endsOn: '2026-11-15', venue: 'Sála',
  }
  await fakeBackend(page, { events: [event], equipment: [mic], event_patch: [patch('p1', 1, 'Spev')], doc_shares: [share], 'rpc:get_shared_doc': [doc] })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  await expect(page.getByText('FOH technik klubu')).toBeVisible()
  await expect(page.getByText(/zobrazený 2× · naposledy .* \(verzia 1\)/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Kopírovať odkaz' })).toBeVisible()

  await page.goto(`/d/${'a'.repeat(64)}`)
  await expect(page.getByRole('heading', { name: 'Input / output list' })).toBeVisible()
  await expect(page.getByText('Ukážkový koncert · 15. 11. 2026 · Sála')).toBeVisible()
  await expect(page.getByText(/Od vašej poslednej návštevy \(verzia 1\)/)).toBeVisible()
  await expect(page.getByRole('row', { name: /Gitara/ })).toHaveClass(/bg-amber-100/)
  await expect(page.getByRole('row', { name: /Spev Ukážkový kondenzátor/ })).not.toHaveClass(/bg-amber-100/)
  await expect(page.getByText('3 Basa')).toBeVisible()
  await expect(page.getByRole('row', { name: /Wedge spev/ })).toHaveClass(/bg-amber-100/)
  await page.screenshot({ path: info.outputPath(`zdielany-input-list-${info.project.name}.png`), fullPage: true })
})

test('tlač input listu: nákres zapojenia pultu a patch sheet stageboxu', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, {
    events: [event],
    equipment: [mic],
    event_patch: [{ ...patch('p1', 1, 'Spev'), stagebox_input: 9, phantom: true }, { ...patch('p2', 2, 'Gitara'), stagebox: '', stagebox_input: 3 }],
    event_outputs: [output, { ...output, id: 'o2', number: 2, name: 'PA', kind: 'pa', mix: 'Main', stereo: true }],
    event_console_setups: [{ event_id: EVENT_ID, company_id: COMPANY_ID, setup: { model: 'x32compact', aes50a: { type: 's16', name: 'SB1' }, aes50b: { type: 'none', name: '' }, ultranet: true, outs: { o1: 'A:1', o2: 'L:7' } } }],
  })
  await page.goto(`/events/${EVENT_ID}/patch`)
  await expect(page.getByRole('heading', { name: 'Zapojenie pultu a stageboxov' })).toBeVisible()
  const wiring = page.getByRole('img', { name: 'Nákres zapojenia pultu a stageboxov' })
  await expect(wiring).toContainText('AES50 A (Cat5e STP)')
  await expect(wiring).toContainText('Osobné mixy P16')
  await expect(wiring).toContainText('1/16 vstupov · 1/8 výstupov')
  const box = page.locator('div').filter({ has: page.getByRole('heading', { name: 'AES50 A – SB1' }) }).last()
  await expect(box.getByRole('row', { name: /^9 1 Spev · 48V$/ })).toBeVisible()
  await expect(box.getByRole('row', { name: /^1 Wedge spev Mix 1$/ })).toBeVisible()
  const desk = page.locator('div').filter({ has: page.getByRole('heading', { name: 'Behringer X32 Compact', exact: true }) }).last()
  await expect(desk.getByRole('row', { name: /^3 2 Gitara$/ })).toBeVisible()
  await expect(desk.getByRole('row', { name: /^8 PA R Main$/ })).toBeVisible()
  await page.screenshot({ path: info.outputPath(`patch-zapojenie-${info.project.name}.png`), fullPage: true })
})

test('input list ako tabuľka: vloženie z Excelu a uloženie naraz', async ({ page }, info) => {
  await signIn(page)
  await fakeBackend(page, { events: [event], equipment: [mic], event_patch: [patch('p1', 1, 'Spev'), patch('p2', 2, 'Gitara')], event_outputs: [output] })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  await page.getByRole('button', { name: 'Upraviť ako tabuľku' }).first().click()
  const table = page.getByRole('table', { name: 'Input list – patch zvuku' })
  await expect(table.getByLabel('Čo ide na kanál, riadok 1', { exact: true })).toHaveValue('Spev')
  // Výber pultu: toľko riadkov, koľko má kanálov; prázdne sa neuložia.
  await page.getByLabel('Pult', { exact: true }).selectOption('n32')
  await expect(table.getByRole('row')).toHaveCount(33)
  await expect(table.getByLabel('Kanál, riadok 32', { exact: true })).toHaveValue('32')
  // Blok skopírovaný z tabuľky: riadok s nadpismi a tri kanály.
  await table.getByLabel('Kanál, riadok 1', { exact: true }).evaluate((field, text) => {
    const data = new DataTransfer()
    data.setData('text/plain', text)
    field.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  }, 'Ch\tInstrument\tMic\n1\tKick\tBeta 91A\n2\tSnare\tDI\n3\tOH\tUkážkový kondenzátor\n')
  await expect(table.getByLabel('Čo ide na kanál, riadok 3', { exact: true })).toHaveValue('OH')
  await expect(table.getByLabel('Mikrofón / DI, riadok 1', { exact: true })).toHaveValue('Beta 91A')
  await expect(table.getByLabel('48 V, riadok 3', { exact: true })).toBeChecked()
  await page.screenshot({ path: info.outputPath(`tabulka-${info.project.name}.png`), fullPage: true })

  const inserted = page.waitForRequest((req) => req.url().includes('/event_patch') && req.method() === 'POST')
  const updated = page.waitForRequest((req) => req.url().includes('/event_patch?id=eq.p1') && req.method() === 'PATCH')
  await page.getByRole('button', { name: 'Uložiť', exact: true }).click()
  expect((await inserted).postDataJSON()).toEqual([expect.objectContaining({ channel: 3, name: 'OH', equipment_id: MIC, phantom: true, event_id: EVENT_ID, company_id: COMPANY_ID })])
  expect((await updated).postDataJSON()).toMatchObject({ name: 'Kick', mic_text: 'Beta 91A', equipment_id: null })
  await expect(table).toHaveCount(0)
})

test('tabuľka: odchod s neuloženými zmenami sa opýta', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, { events: [event], equipment: [mic], event_patch: [patch('p1', 1, 'Spev')], event_outputs: [] })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)
  await page.getByRole('button', { name: 'Upraviť ako tabuľku' }).first().click()
  const name = page.getByLabel('Čo ide na kanál, riadok 1', { exact: true })
  await name.fill('Spev hlavný')
  // Enter za posledným riadkom pridá ďalší kanál a kurzor zostane v tom istom stĺpci.
  await name.press('Enter')
  await expect(page.getByLabel('Čo ide na kanál, riadok 2', { exact: true })).toBeFocused()
  await expect(page.getByLabel('Kanál, riadok 2', { exact: true })).toHaveValue('2')
  page.once('dialog', (dialog) => void dialog.dismiss())
  await page.getByRole('button', { name: 'Zrušiť', exact: true }).click()
  await expect(name).toHaveValue('Spev hlavný')
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: 'Zrušiť', exact: true }).click()
  await expect(page.getByRole('table', { name: 'Input list – patch zvuku' })).toHaveCount(0)
})

test('input list: mikrofón ani stojan, ktorý firma nemá voľný, sa pridať nedá', async ({ page }, info) => {
  await signIn(page)
  const item = (id: string, name: string, attributes: object) => ({ ...mic, id, name, quantity: 1, attributes })
  const sm = '00000000-0000-4000-8000-0000000000a2'
  await fakeBackend(page, {
    events: [event],
    equipment: [item(sm, 'Ukážkový dynamický', { audioType: 'microphone' }), item('00000000-0000-4000-8000-0000000000a3', 'Ukážkový stojan', { audioType: 'mic_stand', standSize: 'tall' })],
    event_patch: [{ ...patch('p1', 1, 'Spev'), equipment_id: sm }, { ...patch('p2', 2, 'Gitara'), equipment_id: null, stand: '' }],
    event_outputs: [],
  })
  await page.goto(`/events/${EVENT_ID}?tab=gear`)

  // Jeden kanál: jediný kus mikrofónu aj vysokého stojana je obsadený, nízky firma nemá.
  await page.getByRole('button', { name: 'Pridať kanál' }).click()
  const stand = page.getByLabel('Stojan', { exact: true })
  await expect(stand).toHaveValue('')
  await expect(stand.locator('option[value=tall]')).toBeDisabled()
  await expect(stand.locator('option[value=short]')).toBeDisabled()
  await expect(stand.locator('option[value=short]')).toHaveText('Nízky stojan – žiadny voľný')
  await expect(page.getByLabel('Mikrofón', { exact: true }).locator(`option[value="${sm}"]`)).toBeDisabled()
  await page.getByRole('button', { name: 'Zrušiť', exact: true }).click()

  // Tabuľka: to isté, a napísaný obsadený mikrofón sa neuloží.
  await page.getByRole('button', { name: 'Upraviť ako tabuľku' }).first().click()
  const table = page.getByRole('table', { name: 'Input list – patch zvuku' })
  await expect(table.getByLabel('Stojan, riadok 2', { exact: true }).locator('option[value=short]')).toBeDisabled()
  const second = table.getByLabel('Mikrofón / DI, riadok 2', { exact: true })
  await second.fill('Ukážkový dynamický')
  await second.press('Tab')
  await expect(second).toHaveAttribute('aria-invalid', 'true')
  await page.getByRole('button', { name: 'Uložiť', exact: true }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Požičaný kus' })).toContainText('Ukážkový dynamický: v liste 2×, vo firme len 1 ks')
  await page.screenshot({ path: info.outputPath(`zasoby-${info.project.name}.png`), fullPage: true })
})

