import { findMacs } from '@/features/devices/macLabel'
import type { MemberDevice } from '@/features/devices/model'
import { isGone, isValidIp, type Equipment } from '@/features/equipment/model'
import { macKey, type GuestDevice } from './model'

/** Zariadenie, ktoré router (alebo `arp -a`) vidí v sieti. */
export type Lease = { mac: string; ip: string; host: string }

// Slová zo stavových stĺpcov výpisov (arp, MikroTik, UniFi…), nie názvy zariadení.
const NOT_A_NAME =
  /^(dynamic|static|dynamick[ýy]|statick[ýy]|bound|waiting|offered|permanent|reachable|stale|delay|probe|incomplete|failed|ethernet|ether\d*|wlan\d*|lan|bridge|yes|no|true|false|active|online|offline|connected|wired|wireless|interface|rozhranie|typ|type|d|s)$/i
const IPV4 = /(?<![\d.])(\d{1,3}(?:\.\d{1,3}){3})(?![\d.])/g
const IS_IP = /^\d{1,3}(?:\.\d{1,3}){3}$/
const DATE_LIKE = /^\d{1,4}[-./]\d{1,2}[-./]\d{1,4}|^\d{1,2}:\d{2}|^\d+[smhd]$|^\d+$/i

/**
 * Zoznam pripojených zariadení z routera: export DHCP prenájmov (CSV), výpis `arp -a`, MikroTik `/ip dhcp-server lease print`
 * a podobne. Z každého riadku sa vezme MAC, prvá IP adresa a ako názov prvé slovo, ktoré nie je adresa, stav ani čas.
 */
export function parseLeases(text: string): Lease[] {
  const leases = new Map<string, Lease>()
  for (const line of text.split(/\r?\n/)) {
    const [mac] = findMacs(line)
    if (!mac || leases.has(mac)) continue
    const ip = [...line.matchAll(IPV4)].map((match) => match[1]).find((value) => isValidIp(value) && !value.startsWith('255.') && value !== '0.0.0.0') ?? ''
    // CSV a tabuľky majú oddeľovače; výpisy z konzoly aspoň dve medzery, inak jednu.
    const cells = /[,;\t|]/.test(line) ? line.split(/[,;\t|]/) : line.trim().split(/\s{2,}/).length > 1 ? line.trim().split(/\s{2,}/) : line.trim().split(/\s+/)
    const host =
      cells
        .map((cell) => cell.trim().replace(/^["']|["']$/g, '').trim())
        .find((cell) => cell && /\p{L}/u.test(cell) && !findMacs(cell, { bare: true }).length && !IS_IP.test(cell) && !NOT_A_NAME.test(cell) && !DATE_LIKE.test(cell) && cell.length <= 80) ?? ''
    leases.set(mac, { mac, ip, host })
  }
  return [...leases.values()]
}

const fold = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

export type LeaseMatch = Lease & {
  /** Technika, ku ktorej MAC patrí (podľa IP, názvu alebo už zapísanej MAC). */
  equipmentId: string | null
  by: 'mac' | 'ip' | 'name' | null
  /** Zariadenie člena alebo hosťa s touto MAC – také sa technike nepriraďuje. */
  person: string | null
}

/**
 * Spárovanie s technikou: rovnaká MAC (už zapísaná), rovnaká pevná IP, alebo názov v routeri obsahuje inventárne číslo
 * či sa zhoduje s názvom techniky. Každá technika najviac raz.
 */
export function matchLeases(leases: Lease[], equipment: Equipment[], devices: MemberDevice[] = [], guests: GuestDevice[] = []): LeaseMatch[] {
  const items = equipment.filter((item) => !isGone(item.status))
  const used = new Set<string>()
  const personal = new Map<string, string>()
  for (const device of devices) for (const mac of [device.mac, device.ethernetMac, ...device.networks.map((network) => network.mac)]) if (mac) personal.set(macKey(mac), device.name)
  for (const guest of guests) if (guest.mac) personal.set(macKey(guest.mac), guest.deviceName || guest.personName)
  const take = (item: Equipment | undefined) => {
    if (!item || used.has(item.id)) return null
    used.add(item.id)
    return item.id
  }
  const results = leases.map((lease): LeaseMatch => ({ ...lease, equipmentId: null, by: null, person: personal.get(macKey(lease.mac)) ?? null }))
  const passes: [LeaseMatch['by'], (lease: LeaseMatch) => Equipment | undefined][] = [
    ['mac', (lease) => items.find((item) => item.macAddress && macKey(item.macAddress) === macKey(lease.mac))],
    ['ip', (lease) => (lease.ip ? items.find((item) => item.ipAddress === lease.ip && !item.macAddress) : undefined)],
    [
      'name',
      (lease) => {
        const host = fold(lease.host)
        if (host.length < 3) return undefined
        return items.find((item) => !item.macAddress && ((fold(item.inventoryNumber).length >= 3 && host.includes(fold(item.inventoryNumber))) || fold(item.name) === host))
      },
    ],
  ]
  for (const [by, find] of passes) {
    for (const result of results) {
      if (result.equipmentId || result.person) continue
      const id = take(find(result))
      if (id) Object.assign(result, { equipmentId: id, by })
    }
  }
  return results
}
