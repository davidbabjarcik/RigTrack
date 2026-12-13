import { describe, expect, it } from 'vitest'
import type { Equipment } from '@/features/equipment/model'
import { DEFAULT_IP_RULES, parseIpRules, proposeIps, ruleFor } from './ipRules'

const item = (id: string, values: Partial<Equipment>) => ({ id, name: id, manufacturer: '', model: '', kind: 'general', ipAddress: '', macAddress: '', status: 'available', attributes: {}, ...values }) as Equipment
const network = { subnet: '192.168.1.0/24', routerIp: '192.168.1.1', dhcp: true, dhcpStart: '192.168.1.100', dhcpEnd: '192.168.1.150' }

describe('ruleFor', () => {
  it('uses the first matching rule by kind and words', () => {
    expect(ruleFor(item('Ukážkový pult', { kind: 'audio' }), DEFAULT_IP_RULES)?.from).toBe(10)
    expect(ruleFor(item('Prijímač', { kind: 'audio', model: 'RX-4' }), DEFAULT_IP_RULES)?.from).toBe(50)
    expect(ruleFor(item('Stagebox', { kind: 'audio' }), DEFAULT_IP_RULES)?.from).toBe(20)
    expect(ruleFor(item('Kávovar', { kind: 'appliance' }), DEFAULT_IP_RULES)?.from).toBe(90)
  })
})

describe('proposeIps', () => {
  it('takes the first free address of the range, skipping used, router and DHCP', () => {
    const items = [item('pult', { kind: 'audio', name: 'Pult A' }), item('pult2', { kind: 'audio', name: 'Pult B' }), item('wash', { kind: 'light' }), item('hotovo', { kind: 'light', ipAddress: '192.168.1.160' })]
    const result = proposeIps(network, DEFAULT_IP_RULES, items, ['192.168.1.10', '192.168.1.160'])
    expect(result.map((row) => row.ip)).toEqual(['192.168.1.11', '192.168.1.12', '192.168.1.151', '192.168.1.160'])
  })

  it('skips equipment that takes its address from DHCP', () => {
    const result = proposeIps(network, DEFAULT_IP_RULES, [item('wash', { kind: 'light', attributes: { ipDhcp: true } }), item('beam', { kind: 'light' })], [])
    expect(result.map((row) => [row.ip, row.dhcp ?? false])).toEqual([[null, true], ['192.168.1.151', false]])
  })

  it('reports a full range and works on other prefixes', () => {
    const rules = [{ label: 'Svetlo', kind: 'light' as const, match: '', from: 2, to: 3 }]
    const items = [item('a', { kind: 'light' }), item('b', { kind: 'light' }), item('c', { kind: 'light' })]
    expect(proposeIps({ ...network, dhcp: false, routerIp: '10.0.0.1', subnet: '10.0.0.0/16' }, rules, items, []).map((row) => row.ip)).toEqual(['10.0.0.2', '10.0.0.3', null])
    expect(proposeIps({ ...network, subnet: '' , routerIp: '' }, rules, items, []).every((row) => row.ip === null)).toBe(true)
  })

  it('drops malformed rules from the database', () => {
    expect(parseIpRules([{ label: 'x', kind: 'light', match: '', from: 1, to: 2 }, { from: 'a' }, null])).toHaveLength(1)
    expect(parseIpRules('nope')).toEqual([])
  })
})

describe('dhcpOverlaps', () => {
  it('lists rules that reach into the DHCP range', async () => {
    const { dhcpOverlaps } = await import('./ipRules')
    expect(dhcpOverlaps(network, DEFAULT_IP_RULES).map((rule) => rule.label)).toEqual(['Svetlo'])
    expect(dhcpOverlaps({ ...network, dhcp: false }, DEFAULT_IP_RULES)).toEqual([])
  })
})
