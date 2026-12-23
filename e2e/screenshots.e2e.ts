import { expect, test, type Page } from '@playwright/test'
import { COMPANY_ID, fakeBackend, signIn, USER_ID } from './fakeBackend'

// Anglické snímky pre README.md a anglickú úvodnú stránku, z vymyslených údajov. Spúšťajú sa len na požiadanie:
//   SHOTS=1 npx playwright test e2e/screenshots.e2e.ts --project=pc
// a uložia sa do docs/screenshots/en a public/home/en. Slovenské snímky (docs/screenshots, public/home) ostávajú, ako sú.
// Tlačené dokumenty (faktúra, hárok case, plagát) sú vždy po slovensky, preto sú tu len obrazovky appky.
test.skip(!process.env.SHOTS, 'Snímky len na požiadanie (SHOTS=1)')
test.use({ viewport: { width: 1280, height: 820 }, colorScheme: 'light', locale: 'en-GB' })

/** Snímky, ktoré ukazuje aj úvodná stránka (HomePage.tsx). */
const ON_HOME = ['stage-plot', 'synoptic', 'rf-plan', 'case-layout', 'rack', 'sheet-cables', 'invoice', 'calendar', 'rating']

const id = (end: string) => `00000000-0000-4000-8000-0000000000${end}`

/** Appka po anglicky, prihlásená v ukážkovej firme, s pevným „dneškom“, aby snímky vyzerali vždy rovnako. */
async function open(page: Page, fixtures: Record<string, unknown[]>) {
  await page.clock.setFixedTime(new Date('2026-11-24T09:00:00'))
  await page.addInitScript(() => localStorage.setItem('rigtrack:lang', 'en'))
  await signIn(page)
  await fakeBackend(page, {
    company_members: [{ role: 'admin', user_id: USER_ID, company_id: COMPANY_ID, company: { id: COMPANY_ID, name: 'Sample Company' }, profile: { email: 'alex@example.com', full_name: 'Alex Sample' } }],
    profiles: [{ id: USER_ID, full_name: 'Alex Sample', email: 'alex@example.com' }],
    ...fixtures,
  })
}

/** Bez lišty o úložisku a upozornení „doplňte profil / zariadenia“ (patria k účtu, nie k ukážke). */
async function tidy(page: Page) {
  const decline = page.getByRole('button', { name: 'Reject optional' })
  if (await decline.isVisible().catch(() => false)) await decline.click()
  for (const text of ['Complete your profile', 'Your devices are missing:', 'Turn on two-factor sign-in']) {
    const notice = page.getByText(text, { exact: true }).first()
    if (await notice.isVisible().catch(() => false)) await notice.evaluate((element) => element.closest('[class*="rounded-xl"]')?.remove())
  }
}

async function shot(page: Page, name: string, clip?: { x: number; y: number; width: number; height: number }) {
  await tidy(page)
  await page.evaluate(() => document.fonts.ready)
  // Kurzor preč, aby po kliknutí neostal zvýraznený riadok pod ním.
  await page.mouse.move(0, 0)
  const dirs = ['docs/screenshots/en', ...(ON_HOME.includes(name) ? ['public/home/en'] : [])]
  for (const dir of dirs) await page.screenshot({ path: `${dir}/${name}.png`, clip, animations: 'disabled', caret: 'hide' })
  // Kontrola prekladu: riadky so slovenskou diakritikou na anglickej obrazovke sa vypíšu.
  const slovak = (await page.locator('body').innerText()).split('\n').filter((line) => /[ľščťžýáíéďňôĺŕäúó]/i.test(line))
  if (slovak.length > 0) console.log(`${name}: ${[...new Set(slovak)].join(' | ')}`)
}

const piece = (itemId: string, name: string, extra: object = {}) => ({
  id: itemId, company_id: COMPANY_ID, name, kind: 'general', category_id: null, location_id: null, case_id: null, label_role: null, quantity: 1, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {},
  attributes: {},
  ...extra,
})

const box = (caseId: string, name: string, extra: object = {}) => ({
  id: caseId, company_id: COMPANY_ID, name, kind: 'case', rack_units: null, inventory_number: '', location_id: null, label_number: '', label_category: '', label_title: '', label_photo_path: '', photo_path: '',
  weight_kg: null, width_cm: null, length_cm: null, depth_cm: null, spot_id: null, spot_level: null, spot_bay: null, spot_pallet: null, note: '', updated_at: '2026-11-01T00:00:00Z',
  ...extra,
})

const show = (eventId: string, name: string, day: string, extra: object = {}) => ({
  id: eventId, company_id: COMPANY_ID, kind: 'event', name, client: '', venue: '', starts_on: day, ends_on: day, status: 'confirmed', note: '',
  organizer: '', organizer_person: '', organizer_phone: '', organizer_email: '', description: '', get_in_time: null, show_time: null, show_end_time: null,
  setting: '', power: '', power_count: 1, power_note: '', weather_place: '',
  ...extra,
})

// ---------------------------------------------------------------------------
// Podklady k akcii: stage plán, synoptika, HF plán, DMX patch list a balenie na jednej ukážkovej akcii.

const SHOW = id('e1')
const showEvent = show(SHOW, 'Sample Festival', '2026-12-01', { venue: 'Sample Square', setting: 'outdoor' })
const showPatch = ['Kick', 'Snare', 'Hi-hat', 'Tom', 'Bass DI', 'Guitar 1', 'Guitar 2', 'Keys L', 'Keys R', 'Vocal 1', 'Vocal 2'].map((name, index) => ({
  id: `p${index + 1}`, company_id: COMPANY_ID, event_id: SHOW, channel: index + 1, name, stagebox: 'SB1', stagebox_input: index + 1, source: 'mic', equipment_id: null, capsule_id: null, connector: '', stand: '', phantom: false, note: '', insert_note: '', color: '',
}))

test('stage plot', async ({ page }) => {
  const item = (itemId: string, kind: string, x: number, y: number, w: number, d: number, channel: number | null, label = '', rot = 0) => ({ id: itemId, kind, x, y, rot, w, d, label, channel })
  await open(page, {
    events: [showEvent],
    event_patch: showPatch,
    stage_plots: [{
      event_id: SHOW, company_id: COMPANY_ID, width_m: 10, depth_m: 6, note: '', version: 3, updated_at: '2026-11-20T10:00:00Z',
      items: [item('a', 'riser', 5, 1.4, 3, 2, null), item('b', 'drums', 5, 1.4, 2, 1.8, 1, 'Drums'), item('c', 'amp_bass', 2.2, 1.8, 0.8, 0.5, 5), item('d', 'amp_guitar', 7.8, 1.8, 0.7, 0.35, 6), item('e', 'keys', 8.2, 3.6, 1.4, 0.6, 8, '', 345), item('f', 'vocal', 5, 4.6, 0.45, 0.45, 10), item('g', 'vocal', 3, 4.4, 0.45, 0.45, 11), item('h', 'wedge', 5, 5.4, 0.6, 0.45, null, 'Mix 1', 180), item('i', 'wedge', 3, 5.3, 0.6, 0.45, null, 'Mix 2', 180), item('j', 'stagebox', 9.2, 0.6, 0.6, 0.4, null, 'SB1'), item('k', 'power', 0.6, 0.4, 0.35, 0.25, null)],
    }],
  })
  await page.goto(`/events/${SHOW}/stage-plot`)
  await expect(page.getByRole('heading', { name: 'Stage plot' })).toBeVisible()
  await shot(page, 'stage-plot')
})

test('signal flow', async ({ page }) => {
  const node = (nodeId: string, kind: string, label: string, detail: string, x: number, y: number) => ({ id: nodeId, kind, label, detail, x, y, equipment_id: null, rack_id: null })
  const link = (linkId: string, from: string, to: string, signal: string, cable: string, length: number, count = 1) => ({ id: linkId, from, to, signal, cable, length_m: length, count, label: '' })
  await open(page, {
    events: [showEvent],
    event_synoptics: [{
      event_id: SHOW, company_id: COMPANY_ID, note: '', version: 2, updated_at: '2026-11-20T10:00:00Z',
      nodes: [node('n1', 'console', 'FOH desk', 'front of house', 40, 120), node('n2', 'stagebox', 'Stagebox SB1', 'stage right', 400, 120), node('n3', 'rack', 'Amp rack', '6 U', 400, 300), node('n4', 'speaker', 'PA left', '', 760, 220), node('n5', 'speaker', 'PA right', '', 760, 380), node('n6', 'power', 'Power distro', '32 A', 40, 300)],
      links: [link('l1', 'n1', 'n2', 'aes50', 'CAT6', 50, 2), link('l2', 'n2', 'n3', 'analog', 'Multicore 8', 5), link('l3', 'n3', 'n4', 'analog', 'NL4', 15), link('l4', 'n3', 'n5', 'analog', 'NL4', 15), link('l5', 'n6', 'n3', 'power', 'CEE 32 A', 25)],
    }],
  })
  await page.goto(`/events/${SHOW}/synoptic`)
  await expect(page.getByRole('heading', { name: 'Signal flow' })).toBeVisible()
  await shot(page, 'synoptic')
})

test('RF plan', async ({ page }) => {
  const channel = (channelId: string, name: string, kind: string, freq: number, locked = false) => ({ id: channelId, name, kind, equipment_id: null, min_mhz: 606, max_mhz: 630, freq_mhz: freq, locked })
  await open(page, {
    events: [showEvent],
    event_rf_plans: [{
      event_id: SHOW, company_id: COMPANY_ID, place: 'Sample Square', note: '', version: 1, updated_at: '2026-11-20T10:00:00Z', excluded_tv: [38],
      settings: { spacing_khz: 350, imd3_khz: 100, imd5_khz: 50, fifth: false, step_khz: 25 },
      channels: [channel('c1', 'Vocal 1', 'mic', 614.125, true), channel('c2', 'Vocal 2', 'mic', 614.875), channel('c3', 'IEM drums', 'iem', 616.375), channel('c4', 'IEM guitar', 'iem', 619.625)],
    }],
  })
  await page.goto(`/events/${SHOW}/rf`)
  await expect(page.getByRole('heading', { name: 'RF frequency plan' })).toBeVisible()
  await shot(page, 'rf-plan')
})

test('DMX patch list', async ({ page }) => {
  const [BEAM, WASH] = [id('d1'), id('d2')]
  const line = (lineId: string, universe: string, address: number, channels: number, name: string, equipmentId: string, unit: number, mode: string) => ({
    id: lineId, company_id: COMPANY_ID, event_id: SHOW, universe, address, channels, name, equipment_id: equipmentId, unit, mode, note: '',
  })
  await open(page, {
    events: [showEvent],
    equipment: [
      piece(BEAM, 'Beam 230', { kind: 'light', quantity: 8, track_units: true, unit_ids: [1, 2, 3, 4, 5, 6, 7, 8], attributes: { dmxModes: [{ name: 'Basic', channels: 16 }] } }),
      piece(WASH, 'LED Wash', { kind: 'light', quantity: 4, track_units: true, unit_ids: [1, 2, 3, 4], attributes: { dmxModes: [{ name: 'Extended', channels: 20 }] } }),
    ],
    event_dmx_patch: [
      ...Array.from({ length: 8 }, (_, index) => line(`b${index}`, '1', 1 + index * 16, 16, `Beam 230 #${index + 1}`, BEAM, index + 1, 'Basic')),
      ...Array.from({ length: 4 }, (_, index) => line(`w${index}`, '2', 1 + index * 20, 20, `LED Wash #${index + 1}`, WASH, index + 1, 'Extended')),
    ],
  })
  await page.goto(`/events/${SHOW}?tab=gear`)
  const title = page.getByRole('button', { name: 'DMX patch list (12)' })
  await expect(title).toBeVisible()
  // Časti nad DMX listom skryť, aby bol hneď pod záložkami akcie (ako keby boli zbalené).
  await title.evaluate((element) => {
    for (let above = element.closest('section')!.previousElementSibling; above && above.getAttribute('role') !== 'tablist'; above = above.previousElementSibling) (above as HTMLElement).style.display = 'none'
  })
  await shot(page, 'dmx')
})

/** Káble v ukážkovom case – rovnaké na pack liste aj na snímke s obsahom case. */
const signalCables = (caseId: string) =>
  ([['81', 'XLR 3 m', 20], ['82', 'XLR 5 m', 10], ['83', 'XLR 10 m', 12], ['84', 'XLR 20 m', 4], ['85', 'Speakon NL4 15 m', 6]] as const)
    .map(([end, name, quantity]) => piece(id(end), name, { case_id: caseId, quantity, kind: 'cable' }))

test('packing', async ({ page }) => {
  const [MICS, CABLES, BEAMS] = [id('c1'), id('c2'), id('c3')]
  const [MIC, BEAM, DESK, BOX, HAZE, FLUID] = [id('a1'), id('a3'), id('a4'), id('a5'), id('a6'), id('a7')]
  const cables = signalCables(CABLES)
  const line = (equipmentId: string, quantity: number, caseId: string | null = null) => ({ event_id: SHOW, company_id: COMPANY_ID, equipment_id: equipmentId, quantity, case_id: caseId })
  const check = (checkId: string, equipmentId: string | null, caseId: string | null) => ({ id: checkId, company_id: COMPANY_ID, event_id: SHOW, equipment_id: equipmentId, case_id: caseId, phase: 'out', checked_by_name: 'Alex Sample', checked_at: '2026-11-24T08:30:00Z' })
  await open(page, {
    events: [showEvent],
    cases: [box(MICS, 'Microphones and DI', { label_number: '4' }), box(CABLES, 'Signal cables', { label_number: '7' }), box(BEAMS, 'Beam 230 case', { label_number: '12' })],
    equipment: [
      piece(MIC, 'Sample microphone', { case_id: MICS, quantity: 8, kind: 'audio' }),
      ...cables,
      piece(BEAM, 'Beam 230', { case_id: BEAMS, quantity: 4, kind: 'light' }),
      piece(DESK, 'X32 Rack', { kind: 'audio' }),
      piece(BOX, 'Stagebox S16', { kind: 'audio' }),
      piece(HAZE, 'Haze machine', { kind: 'light', quantity: 2 }),
      piece(FLUID, 'Haze fluid 5 l', { kind: 'consumable', quantity: 3 }),
    ],
    event_equipment: [line(MIC, 8, MICS), ...cables.map((cable) => line(cable.id, cable.quantity, CABLES)), line(BEAM, 4, BEAMS), line(DESK, 1), line(BOX, 1), line(HAZE, 2), line(FLUID, 2)],
    event_pack_checks: [check('k1', null, MICS), check('k2', null, CABLES), check('k3', DESK, null), check('k4', BOX, null)],
  })
  await page.goto(`/events/${SHOW}/pack`)
  await expect(page.getByText('Microphones and DI #4').first()).toBeVisible()
  await shot(page, 'pack')
})

// ---------------------------------------------------------------------------
// Sklad: pôdorys, regál spredu a hliník.

const [RACK_A, RACK_B, AUDIO, LIGHTS] = [id('51'), id('52'), id('61'), id('62')]
const bay = { widthCm: 267, levels: [{ heightCm: 150, pallets: 3 }, { heightCm: 120 }, { heightCm: 110 }] }
const spot = (spotId: string, name: string, kind: string, x: number, y: number, length: number, width: number, extra: object = {}) => ({
  id: spotId, company_id: COMPANY_ID, name, kind, x, y, length, width, levels: 1, level_height_cm: null, note: '', bays: [], material: null, ...extra,
})
const spots = [
  spot(id('53'), 'Office', 'room', 0, 680, 450, 320),
  spot(RACK_A, 'Rack A', 'rack', 110, 90, 561, 110, { levels: 3, bays: [bay, bay] }),
  spot(RACK_B, 'Rack B', 'rack', 110, 330, 561, 110, { levels: 3, bays: [bay, bay] }),
  spot(id('54'), 'Pallet 1', 'pallet', 820, 100, 120, 80, { material: 'wood' }),
  spot(id('55'), 'Pallet 2', 'pallet', 970, 100, 120, 80, { material: 'plastic' }),
  spot(id('56'), 'Truss and cases', 'zone', 790, 370, 370, 240),
  spot(id('57'), 'Door', 'door', 500, 990, 200, 10),
  spot(id('58'), 'Window', 'window', 1190, 180, 10, 200),
  spot(id('59'), 'Column', 'column', 660, 640, 35, 35),
]
const size = { company_id: COMPANY_ID, length_cm: 1200, width_cm: 1000, rack_types: [], pallet_types: null, plan_colors: {} }

const stored = (caseId: string, name: string, level: number, bayNumber: number, front: number, extra: object = {}) =>
  box(caseId, name, { spot_id: RACK_A, spot_level: level, spot_bay: bayNumber, length_cm: front, width_cm: 60, depth_cm: 55, ...extra })
const warehouseCases = [
  stored(AUDIO, 'Audio cables', 1, 1, 80, { spot_pallet: 1 }),
  stored(LIGHTS, 'Light cables', 1, 1, 80, { spot_pallet: 2 }),
  stored(id('63'), 'Microphones and DI', 1, 1, 60, { spot_pallet: 3 }),
  stored(id('64'), 'Power distros', 1, 2, 80, { spot_pallet: 1 }),
  stored(id('65'), 'Amp rack', 1, 2, 60, { spot_pallet: 2, depth_cm: 80 }),
  stored(id('66'), 'Beam 230 case 1', 2, 1, 110),
  stored(id('67'), 'Beam 230 case 2', 2, 1, 110),
  stored(id('68'), 'Stage boxes', 2, 2, 80),
  stored(id('69'), 'LED bars', 3, 2, 120, { depth_cm: 40 }),
]

test('warehouse plan', async ({ page }) => {
  await open(page, { warehouses: [size], warehouse_spots: spots, cases: warehouseCases })
  await page.goto('/warehouse')
  await expect(page.getByRole('heading', { name: 'Warehouse', exact: true })).toBeVisible()
  await expect(page.getByText('Truss and cases').first()).toBeVisible()
  await shot(page, 'plan')
})

test('rack from the front', async ({ page }) => {
  await open(page, { warehouses: [size], warehouse_spots: spots, cases: warehouseCases })
  await page.goto(`/warehouse?spot=${RACK_A}&view=front`)
  await expect(page.getByText('Audio cables').first()).toBeVisible()
  await shot(page, 'rack')
})

test('truss storage', async ({ page }) => {
  const [F1, F2, F3, CORNER, BASE] = [id('71'), id('72'), id('73'), id('74'), id('75')]
  const truss = (itemId: string, name: string, quantity: number, attributes: object) => piece(itemId, name, { kind: 'truss', quantity, attributes })
  const stack = (col: number, row: number, ...pieces: string[]) => ({ col, row, pieces })
  await open(page, {
    warehouses: [{ ...size, truss_layout: { cellCm: 35, cols: 8, rows: 4, stacks: [stack(0, 0, F3, F3), stack(1, 0, F3, F3), stack(2, 0, F2, F2), stack(3, 0, F2), stack(0, 1, F1, F1, F1), stack(5, 2, BASE, CORNER, CORNER)] } }],
    warehouse_spots: spots,
    equipment: [
      truss(BASE, 'Base plate 600 × 600', 4, { trussType: 'accessory' }),
      truss(F1, 'F34 1 m', 6, { trussType: 'point4', trussShape: 'straight', lengthM: 1 }),
      truss(F2, 'F34 2 m', 8, { trussType: 'point4', trussShape: 'straight', lengthM: 2 }),
      truss(F3, 'F34 3 m', 8, { trussType: 'point4', trussShape: 'straight', lengthM: 3 }),
      truss(CORNER, '2-way corner 90°', 4, { trussType: 'point4', trussShape: 'corner' }),
    ],
  })
  await page.goto('/warehouse/truss')
  await expect(page.getByRole('heading', { name: 'Truss in the warehouse' })).toBeVisible()
  await expect(page.getByText('F34 3 m').first()).toBeVisible()
  await shot(page, 'truss')
})

// ---------------------------------------------------------------------------
// Cases: rozloženie v šuplíkoch a obsah case.

test('case layout', async ({ page }) => {
  const CASE = id('c7')
  const [PAR, MIC, DI, XLR] = ['b9', 'ba', 'bb', 'bc'].map(id)
  await open(page, {
    cases: [box(CASE, 'Microphones and DI', {
      label_number: '4', label_category: 'Audio', weight_kg: 18, width_cm: 60, length_cm: 40, depth_cm: 35,
      layout: {
        sections: [
          { name: 'Drawer 1 – microphones', rows: 2, cols: 4, cells: Array.from({ length: 8 }, (_, index) => ({ items: [{ equipmentId: MIC, unit: index + 1, count: 1 }], note: '' })) },
          { name: 'Drawer 2', rows: 1, cols: 2, cells: [{ items: [{ equipmentId: DI, unit: null, count: 4 }], note: 'left' }, { items: [{ equipmentId: XLR, unit: null, count: 8 }], note: 'right' }] },
          { name: 'Lid', rows: 1, cols: 1, cells: [{ items: [{ equipmentId: PAR, unit: null, count: 2 }], note: 'stands' }] },
        ],
      },
    })],
    equipment: [
      piece(MIC, 'Sample microphone', { case_id: CASE, quantity: 8, track_units: true, unit_ids: [1, 2, 3, 4, 5, 6, 7, 8], kind: 'audio' }),
      piece(DI, 'Sample DI box', { case_id: CASE, quantity: 4, kind: 'audio' }),
      piece(XLR, 'XLR 10 m', { case_id: CASE, quantity: 8, kind: 'cable' }),
      piece(PAR, 'Microphone stand', { case_id: CASE, quantity: 2 }),
    ],
  })
  await page.goto(`/cases/${CASE}`)
  await expect(page.getByRole('heading', { name: 'Case layout' })).toBeVisible()
  await shot(page, 'case-layout')
})

test('case contents', async ({ page }) => {
  const CASE = id('c8')
  await open(page, {
    cases: [box(CASE, 'Signal cables', { label_number: '7', label_category: 'Audio', weight_kg: 24, width_cm: 40, length_cm: 60, depth_cm: 40 })],
    equipment: signalCables(CASE),
  })
  await page.goto(`/cases/${CASE}`)
  await expect(page.getByRole('heading', { name: 'Signal cables #7' })).toBeVisible()
  await expect(page.getByText('XLR 3 m').first()).toBeVisible()
  await page.getByRole('button', { name: 'Loans and events (0)' }).click()
  await shot(page, 'sheet-cables')
})

// ---------------------------------------------------------------------------
// Ostatné: pódium, siete, faktúry, hodnotenie, úlohy a kalendár.

test('Nivtec stage', async ({ page }) => {
  await open(page, {})
  await page.goto('/stage')
  await expect(page.getByRole('heading', { name: 'Stage', exact: true })).toBeVisible()
  await page.getByLabel('Show deck order and legs').check()
  await shot(page, 'stage')
})

test('IP table', async ({ page }) => {
  const FOH = id('91')
  const device = (end: string, name: string, ip: string, mac = '') => piece(id(end), name, { kind: 'it', ip_address: ip, mac_address: mac })
  await open(page, {
    wifi_networks: [{ id: FOH, company_id: COMPANY_ID, ssid: 'Sample-FOH', security: 'WPA2', hidden: false, router_model: 'Sample router', dhcp: true, equipment_id: null, place: 'Front of house', note: '', scope: 'company' }],
    'rpc:network_addresses': [{ wifi: [{ id: FOH, subnet: '192.168.1.0/24', routerIp: '192.168.1.1', managementIp: '', dhcpStart: '192.168.1.100', dhcpEnd: '192.168.1.199' }] }],
    equipment: [
      device('92', 'X32 Rack', '192.168.1.10'),
      device('93', 'Stagebox S16', '192.168.1.11'),
      device('94', 'Lighting desk', '192.168.1.20'),
      device('95', 'Art-Net node', '192.168.1.21'),
      device('96', 'Notebook (FOH)', '192.168.1.50', 'A4:83:E7:00:00:02'),
      device('97', 'Tablet for mixing', '192.168.1.51', 'A4:83:E7:00:00:03'),
    ],
  })
  await page.goto('/networks?tab=ip')
  await expect(page.getByText('192.168.1.10').first()).toBeVisible()
  await shot(page, 'ip')
})

test('invoices', async ({ page }) => {
  const invoice = (end: string, number: string, kind: 'advance' | 'final', client: string, total: number, due: string, paidOn: string | null = null) => ({
    id: id(end), company_id: COMPANY_ID, number, kind, event_id: null, offer_id: null,
    issuer: { name: 'Sample Company', address: '', ico: '', dic: '', icDph: '', contact: '', vatPayer: true, iban: '', registerNote: '' },
    client: { name: client, address: '', ico: '', dic: '', icDph: '' },
    lines: [], issued_on: '2026-11-02', delivered_on: '2026-11-02', due_on: due, total_net: total / 1.23, total_vat: total - total / 1.23, total, note: '', paid_on: paidOn, cancelled_at: null, created_at: '2026-11-02T10:00:00Z',
  })
  await open(page, {
    invoices: [
      invoice('f6', '20260014', 'final', 'Sample Client Ltd', 738, '2026-11-30'),
      invoice('f5', '20260013', 'advance', 'Sample Town Council', 615, '2026-12-04'),
      invoice('f4', '20260012', 'final', 'Sample Agency', 1230, '2026-11-20'),
      invoice('f3', '20260011', 'final', 'Sample Town Council', 2214, '2026-11-16', '2026-11-12'),
      invoice('f2', '20260010', 'advance', 'Sample Client Ltd', 369, '2026-11-09', '2026-11-06'),
      invoice('f1', '20260009', 'final', 'Sample Band', 492, '2026-11-05', '2026-11-05'),
    ],
  })
  await page.goto('/invoices')
  await page.getByRole('button', { name: 'All', exact: true }).click()
  await expect(page.getByText('Sample Band')).toBeVisible()
  await shot(page, 'invoice')
})

test('client rating', async ({ page }) => {
  const base = { event: 'Sample Wedding', startsOn: '2026-11-15', endsOn: '2026-11-15', companyName: 'Sample Company', comment: '', links: { google: 'https://example.com/google', facebook: 'https://example.com/facebook', web: '' } }
  await page.addInitScript(() => localStorage.setItem('rigtrack:lang', 'en'))
  await fakeBackend(page, { 'rpc:get_event_rating': [{ ...base, stars: null, ratedAt: null }] })
  await page.goto('/h/00000000-0000-4000-8000-0000000000ab')
  await expect(page.getByRole('heading', { name: 'How did we do?' })).toBeVisible()
  await page.getByRole('button', { name: '5 of 5' }).click()
  await page.getByLabel('What did you like, or what could be better? (optional)').fill('Everything ran smoothly and the sound was great. Thank you!')
  await page.getByLabel('Full name *').fill('Jane Sample')
  await page.getByLabel('Company (optional)').fill('Sample Agency')
  await page.getByLabel('E-mail or phone *').fill('jane@example.com')
  await shot(page, 'rating', { x: 110, y: 40, width: 1060, height: 680 })
})

test('tasks', async ({ page }) => {
  const task = (end: string, title: string, priority: string, status: string, category: string, dueOn: string | null = null, link = '') => ({
    id: id(end), company_id: COMPANY_ID, title, note: '', assignee_id: USER_ID, assignee_ids: [USER_ID], priority, due_on: dueOn, status, created_by: USER_ID, category, event_id: null, created_at: '2026-11-20T10:00:00Z', link,
  })
  await open(page, {
    tasks: [
      task('11', 'Replace the lamp in Beam 230 #3', 'high', 'open', 'Service', '2026-11-28'),
      task('12', 'Tidy up the cable rack', 'low', 'open', 'Warehouse'),
      task('13', 'Add weight – DSP amplifier', 'none', 'open', 'To fill in', null, '/equipment'),
      task('14', 'Order spare fuses', 'normal', 'in_progress', 'Purchase', '2026-12-03'),
      task('15', 'Send the stage plot to the venue', 'high', 'in_progress', 'Shows', '2026-11-26'),
      task('16', 'Book the van for Saturday', 'normal', 'done', 'Transport', '2026-11-21'),
      task('17', 'Label the new XLR cables', 'low', 'done', 'Warehouse'),
    ],
  })
  await page.goto('/todos')
  await page.getByRole('button', { name: 'Kanban' }).click()
  await expect(page.getByText('Order spare fuses')).toBeVisible()
  await shot(page, 'kanban')
})

test('calendar', async ({ page }) => {
  const [SAM, JANE, MARK] = [id('31'), id('32'), id('33')]
  const person = (staffId: string, name: string, position: string, birth: string | null = null) => ({
    id: staffId, company_id: COMPANY_ID, member_id: null, name, position, phone: '', email: '', photo_path: '', skills: '', note: '', active: true, birth_date: birth, name_day: '', licences: [], onboarded: true, sync_profile: false,
  })
  const away = (end: string, staffId: string, startsOn: string, endsOn: string) => ({ id: id(end), company_id: COMPANY_ID, staff_id: staffId, starts_on: startsOn, ends_on: endsOn, note: '' })
  const loan = (end: string, borrower: string, startsOn: string, endsOn: string) => ({
    id: id(end), company_id: COMPANY_ID, borrower, contact: '', borrower_ico: '', borrower_address: '', billed_days: null, price: null, deposit: null, starts_on: startsOn, ends_on: endsOn, status: 'reserved', note: '', issued_at: null, returned_at: null, issued_by_name: '', returned_by_name: '',
  })
  const task = (end: string, title: string, dueOn: string) => ({ id: id(end), company_id: COMPANY_ID, title, note: '', assignee_id: null, assignee_ids: [], priority: 'normal', due_on: dueOn, status: 'open', created_by: USER_ID, category: '', event_id: null, created_at: '2026-11-01T00:00:00Z', link: '' })
  await open(page, {
    events: [
      show(id('41'), 'Company party', '2026-11-06'),
      show(id('42'), 'Sample DJ night', '2026-12-02', { kind: 'dj', ends_on: '2026-12-03' }),
      show(id('43'), 'Winter Festival', '2026-12-06'),
      show(id('44'), 'Sample Wedding', '2026-11-14'),
      show(id('45'), 'Product launch', '2026-11-19'),
    ],
    loans: [loan('21', 'Sample Band', '2026-11-29', '2026-12-01')],
    tasks: [task('22', 'Replace the lamp', '2026-11-27'), task('23', 'Order spare fuses', '2026-12-03')],
    staff: [person(SAM, 'Sam Sound', 'Sound engineer'), person(JANE, 'Jane Lights', 'Lighting technician', '1996-11-12'), person(MARK, 'Mark Stagehand', 'Stagehand')],
    staff_unavailability: [away('34', SAM, '2026-11-27', '2026-11-27'), away('35', JANE, '2026-11-25', '2026-11-25'), away('36', MARK, '2026-12-05', '2026-12-06')],
  })
  await page.addInitScript(() => localStorage.setItem('rigtrack.calendar.view', 'grid'))
  // O niečo väčšie okno s rovnakým pomerom strán, aby sa zmestil celý mesiac.
  await page.setViewportSize({ width: 1440, height: 922 })
  await page.goto('/calendar')
  await expect(page.getByText('Company party').first()).toBeVisible()
  // Voľné dni a odber kalendára do telefónu (nad prepínačom) skryť, aby bola mriežka mesiaca vidieť celá.
  await page.getByRole('group', { name: 'View' }).evaluate((element) => {
    for (let above = element.previousElementSibling; above && above.tagName !== 'HEADER'; above = above.previousElementSibling) (above as HTMLElement).style.display = 'none'
  })
  await shot(page, 'calendar')
})
