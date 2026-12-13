import { expect, test } from '@playwright/test'
import { COMPANY_ID, fakeBackend, signIn } from './fakeBackend'

// MAC adresy: zo zoznamu routera (arp -a) k technike podľa IP a zo štítku odfoteného kamerou (čítanie textu v prehliadači).
const PULT = '00000000-0000-4000-8000-0000000000a1'
const AP = '00000000-0000-4000-8000-0000000000a2'
const equipmentRow = (patch: Record<string, unknown>) => ({
  company_id: COMPANY_ID, kind: 'audio', category_id: null, location_id: null, case_id: null, label_role: null, quantity: 1, track_units: false, unit_ids: [],
  rental_price: null, min_quantity: null, manufacturer: '', model: '', serial_number: '', inventory_number: '', mac_address: '', ip_address: '',
  service_interval_months: null, last_service_on: null, hours_interval_months: null, operating_hours: null, hours_read_on: null, photo_path: '', status: 'available', note: '',
  updated_at: '2026-11-01T00:00:00Z', owner_staff_id: null, purchased_on: null, unit_purchases: {}, links: [], clone_of: '', capture_match: '', capture_note: '', unit_info: {},
  attributes: {},
  ...patch,
})
const equipment = [equipmentRow({ id: PULT, name: 'Ukážkový pult' }), equipmentRow({ id: AP, name: 'Ukážkový access point', inventory_number: 'UK-0042' })]
const addresses = [{ equipment_id: PULT, ip: '192.168.1.20', mac: '' }]

test('MAC zo zoznamu routera sa uloží k technike podľa IP', async ({ page }) => {
  await signIn(page)
  await fakeBackend(page, { equipment, equipment_addresses: addresses })
  await page.goto('/networks?tab=mac')
  await page.getByRole('button', { name: 'MAC zo zoznamu routera' }).click()
  await page.getByLabel('Zoznam z routera').fill(`Interface: 192.168.1.10 --- 0x7
  Internet Address      Physical Address      Type
  192.168.1.20          00-1a-2b-3c-4d-5e     dynamic
  192.168.1.255         ff-ff-ff-ff-ff-ff     static`)
  await expect(page.getByLabel('Technika pre 00:1A:2B:3C:4D:5E')).toHaveValue(PULT)
  await expect(page.getByText('podľa IP', { exact: true })).toBeVisible()
  await expect(page.getByText('FF:FF:FF:FF:FF:FF')).toHaveCount(0)
  const saved = page.waitForRequest((req) => req.url().includes('/equipment_addresses') && req.method() === 'POST')
  await page.getByRole('button', { name: 'Uložiť MAC k technike (1)' }).click()
  expect((await saved).postDataJSON()).toMatchObject({ equipment_id: PULT, company_id: COMPANY_ID, ip: '192.168.1.20', mac: '00:1A:2B:3C:4D:5E' })
  await expect(page.getByText('Uložené MAC adresy: 1.')).toBeVisible()
})

test('MAC zo štítku: fotka sa prečíta v prehliadači a ponúkne obe adresy', async ({ page }) => {
  await signIn(page)
  const requests = await fakeBackend(page, { equipment, equipment_addresses: addresses })
  const external: string[] = []
  page.on('request', (req) => {
    const host = new URL(req.url()).hostname
    if (!['localhost', '127.0.0.1'].includes(host) && !req.url().startsWith('data:') && !req.url().startsWith('blob:')) external.push(req.url())
  })
  await page.goto(`/equipment/${AP}/edit`)
  // Fotka štítku vyrobená v prehliadači (ako by ju odfotil mobil).
  const label = await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 900
    canvas.height = 260
    const context = canvas.getContext('2d')!
    context.fillStyle = '#f4f4f0'
    context.fillRect(0, 0, 900, 260)
    context.fillStyle = '#111'
    context.font = 'bold 34px Arial'
    context.fillText('Model: UKAZKA AP-200', 40, 70)
    context.font = '30px Arial'
    context.fillText('MAC: 00:1A:2B:3C:4D:60', 40, 140)
    context.fillText('LAN MAC 001A2B3C4D61', 40, 210)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  const network = page.getByLabel('Zariadenie je v sieti (má IP alebo MAC adresu)')
  if (!(await network.isChecked())) await network.check()
  await page.locator('label', { hasText: 'MAC zo štítku' }).locator('input[type=file]').setInputFiles({ name: 'stitok.png', mimeType: 'image/png', buffer: Buffer.from(label, 'base64') })
  await expect(page.getByText('Na fotke som našiel:')).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Použiť 00:1A:2B:3C:4D:61' }).click()
  await expect(page.getByLabel('MAC adresa')).toHaveValue('00:1A:2B:3C:4D:61')
  // Fotka nikam neodišla: nič do úložiska ani k technike a nič mimo appky (čítanie textu má appka u seba).
  expect(requests.filter((line) => /storage|attachments|equipment/.test(line) && !/^(GET|HEAD|OPTIONS) /.test(line))).toEqual([])
  expect(external).toEqual([])
})

test('prideliť IP podľa predvolených pravidiel siete', async ({ page }) => {
  await signIn(page)
  const NET = '00000000-0000-4000-8000-0000000000a9'
  const wifi = { id: NET, company_id: COMPANY_ID, ssid: 'Ukážková sieť', security: 'WPA', hidden: false, router_model: '', dhcp: true, equipment_id: null, place: '', note: '', scope: 'company', ip_rules: [] }
  const address = { id: NET, subnet: '192.168.1.0/24', routerIp: '192.168.1.1', managementIp: '', dhcpStart: '192.168.1.100', dhcpEnd: '192.168.1.150' }
  await fakeBackend(page, {
    equipment: [...equipment, equipmentRow({ id: '00000000-0000-4000-8000-0000000000a3', name: 'Ukážkový wash', kind: 'light' })],
    equipment_addresses: [{ equipment_id: PULT, ip: '192.168.1.10', mac: '' }, { equipment_id: AP, ip: '', mac: '00:1A:2B:3C:4D:72' }],
    wifi_networks: [wifi],
    'rpc:network_addresses': [{ wifi: [address] }],
  })
  await page.goto('/networks?tab=ip')
  await page.getByRole('button', { name: 'Prideliť IP' }).click()
  // Access point má MAC, ale nie IP – je v návrhu (druh zvuk bez slova pult → rozsah 20–49); wash pridaný ručne → svetlo za DHCP.
  await expect(page.getByRole('cell', { name: '192.168.1.20' })).toBeVisible()
  await page.getByLabel('Pridať techniku').selectOption({ label: 'Ukážkový wash' })
  await expect(page.getByRole('cell', { name: '192.168.1.151' })).toBeVisible()
  // Wash má na zariadení DHCP – pevnú IP nedostane, len sa označí.
  await page.getByLabel('Ukážkový wash má na zariadení DHCP').check()
  await expect(page.getByRole('cell', { name: 'pridelí router' })).toBeVisible()
  await expect(page.getByRole('cell', { name: '192.168.1.151' })).toHaveCount(0)
  const saved = page.waitForRequest((req) => req.url().includes('/equipment_addresses') && req.method() === 'POST')
  const dhcp = page.waitForRequest((req) => req.url().includes('/equipment?') && req.method() === 'PATCH')
  await page.getByRole('button', { name: 'Uložiť (2)' }).click()
  expect((await saved).postDataJSON()).toMatchObject({ equipment_id: AP, ip: '192.168.1.20', mac: '00:1A:2B:3C:4D:72' })
  expect((await dhcp).postDataJSON()).toEqual({ attributes: { ipDhcp: true } })
  // Náhradný server vracia na úpravu prázdny výsledok, preto tu stačí overiť, čo sa odoslalo.
})
