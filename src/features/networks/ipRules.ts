import { isGone, type Equipment, type EquipmentKind } from '@/features/equipment/model'
import { ipValue, parseSubnet, type WifiNetwork } from './model'

/**
 * Pravidlo prideľovania: technika daného druhu (a voliteľne so slovom v názve, modeli či výrobcovi) dostane adresu
 * z poradia `from`–`to` v sieti (pri /24 je to posledné číslo adresy, napr. 10–19 → .10 až .19).
 */
export type IpRule = { label: string; kind: EquipmentKind | 'any'; match: string; from: number; to: number }

/** Keď firma pre sieť nič nenastavila. Poradie je dôležité – platí prvé pravidlo, ktoré sedí. */
export const DEFAULT_IP_RULES: IpRule[] = [
  { label: 'Zvukové pulty', kind: 'audio', match: 'pult|console|mix|desk', from: 10, to: 19 },
  { label: 'Bezdrôtové systémy', kind: 'audio', match: 'rx|receiver|prijímač|iem|in-ear|wireless|bezdrôt', from: 50, to: 69 },
  { label: 'Zvuk (stageboxy, procesory, zosilňovače)', kind: 'audio', match: '', from: 20, to: 49 },
  { label: 'DJ technika', kind: 'dj', match: '', from: 70, to: 89 },
  { label: 'Svetlo', kind: 'light', match: '', from: 100, to: 199 },
  { label: 'Video a LED', kind: 'video', match: '', from: 200, to: 229 },
  { label: 'IT', kind: 'it', match: '', from: 230, to: 249 },
  { label: 'Ostatné', kind: 'any', match: '', from: 90, to: 99 },
]

const fold = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Platné pravidlo (čísla v poradí, zmysluplný rozsah); neplatné sa pri prideľovaní ignorujú. */
export function validRule(rule: IpRule) {
  return Number.isInteger(rule.from) && Number.isInteger(rule.to) && rule.from >= 1 && rule.to >= rule.from && rule.to <= 65534
}

/** Ktoré pravidlo platí pre techniku: prvé s rovnakým druhom (alebo „akýkoľvek“) a slovom, ak je zadané. */
export function ruleFor(item: Pick<Equipment, 'kind' | 'name' | 'model' | 'manufacturer'>, rules: IpRule[]) {
  const text = fold(`${item.name} ${item.manufacturer} ${item.model}`)
  return rules.find((rule) => {
    if (!validRule(rule) || (rule.kind !== 'any' && rule.kind !== item.kind)) return false
    const words = fold(rule.match).split('|').map((word) => word.trim()).filter(Boolean)
    return words.length === 0 || words.some((word) => text.includes(word))
  })
}

const toIp = (value: number) => [24, 16, 8, 0].map((shift) => Math.floor(value / 2 ** shift) % 256).join('.')

/** `dhcp` = technika berie adresu z DHCP (nastavené na zariadení), pevná IP sa jej nedáva. */
export type IpProposal = { equipmentId: string; ip: string | null; rule: IpRule | null; dhcp?: boolean }

/**
 * Návrh adries pre vybranú techniku: z rozsahu jej pravidla prvá adresa, ktorú nemá nikto iný, nie je to router,
 * nepatrí do rozsahu DHCP a je v sieti. Nič existujúce sa nemení – technika s IP alebo s DHCP sa preskočí.
 */
export function proposeIps(
  network: Pick<WifiNetwork, 'subnet' | 'routerIp' | 'dhcp' | 'dhcpStart' | 'dhcpEnd'>,
  rules: IpRule[],
  items: Equipment[],
  used: string[],
): IpProposal[] {
  const range = parseSubnet(network.subnet || network.routerIp)
  if (!range || range.bits < 16 || range.bits > 30) return items.map((item) => ({ equipmentId: item.id, ip: null, rule: null }))
  const size = 2 ** (32 - range.bits)
  const start = Math.floor(range.value / size) * size
  const taken = new Set(used.filter(Boolean).map(ipValue))
  if (network.routerIp) taken.add(ipValue(network.routerIp))
  const dhcpFrom = network.dhcp && network.dhcpStart ? ipValue(network.dhcpStart) : Number.POSITIVE_INFINITY
  const dhcpTo = network.dhcp && network.dhcpEnd ? ipValue(network.dhcpEnd) : Number.NEGATIVE_INFINITY
  return items
    .filter((item) => !isGone(item.status))
    .map((item) => {
      const rule = ruleFor(item, rules) ?? null
      if (item.ipAddress) return { equipmentId: item.id, ip: item.ipAddress, rule }
      if (item.attributes?.ipDhcp) return { equipmentId: item.id, ip: null, rule, dhcp: true }
      if (!rule) return { equipmentId: item.id, ip: null, rule }
      for (let offset = rule.from; offset <= Math.min(rule.to, size - 2); offset++) {
        const value = start + offset
        if (taken.has(value) || (value >= dhcpFrom && value <= dhcpTo)) continue
        taken.add(value)
        return { equipmentId: item.id, ip: toIp(value), rule }
      }
      return { equipmentId: item.id, ip: null, rule }
    })
}

/** Pravidlá z databázy (jsonb) – čo nesedí s tvarom, sa zahodí. */
export function parseIpRules(value: unknown): IpRule[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((rule): rule is IpRule => typeof rule === 'object' && rule !== null && typeof (rule as IpRule).from === 'number' && typeof (rule as IpRule).to === 'number')
    .map((rule) => ({ label: String(rule.label ?? '').slice(0, 60), kind: (rule.kind ?? 'any') as IpRule['kind'], match: String(rule.match ?? '').slice(0, 120), from: rule.from, to: rule.to }))
}

/**
 * Pravidlá, ktorých rozsah zasahuje do adries, ktoré rozdáva DHCP – tie adresy sa pri prideľovaní preskočia,
 * takže rozsah môže byť nečakane plný (napr. svetlá .100–.199 pri DHCP .100–.199).
 */
export function dhcpOverlaps(network: Pick<WifiNetwork, 'subnet' | 'routerIp' | 'dhcp' | 'dhcpStart' | 'dhcpEnd'>, rules: IpRule[]) {
  const range = parseSubnet(network.subnet || network.routerIp)
  if (!range || !network.dhcp || !network.dhcpStart || !network.dhcpEnd) return []
  const size = 2 ** (32 - range.bits)
  const start = Math.floor(range.value / size) * size
  const from = ipValue(network.dhcpStart) - start
  const to = ipValue(network.dhcpEnd) - start
  return rules.filter((rule) => validRule(rule) && rule.from <= to && rule.to >= from)
}
