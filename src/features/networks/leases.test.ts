import { describe, expect, it } from 'vitest'
import { findMacs } from '@/features/devices/macLabel'
import { detectPlatform, guessDevice } from '@/features/devices/macGuide'
import type { MemberDevice } from '@/features/devices/model'
import type { Equipment } from '@/features/equipment/model'
import { matchLeases, parseLeases } from './leases'

describe('findMacs', () => {
  it('reads separated, dotted and labelled bare addresses', () => {
    expect(findMacs('S/N 2104AB991  MAC: 00-1a-2b-3c-4d-5e')).toEqual(['00:1A:2B:3C:4D:5E'])
    expect(findMacs('001a.2b3c.4d5e')).toEqual(['00:1A:2B:3C:4D:5E'])
    expect(findMacs('MAC 001A2B3C4D5F')).toEqual(['00:1A:2B:3C:4D:5F'])
    expect(findMacs('ETH 00:1A:2B:3C:4D:60\nWLAN 00:1A:2B:3C:4D:61')).toEqual(['00:1A:2B:3C:4D:60', '00:1A:2B:3C:4D:61'])
  })

  it('fixes letters read instead of digits and skips serials, broadcast and multicast', () => {
    expect(findMacs('MAC: O0:1A:2B:3C:4D:5E')).toEqual(['00:1A:2B:3C:4D:5E'])
    expect(findMacs('SN 001A2B3C4D5E')).toEqual([])
    expect(findMacs('001A2B3C4D5E', { bare: true })).toEqual(['00:1A:2B:3C:4D:5E'])
    expect(findMacs('ff-ff-ff-ff-ff-ff 01-00-5e-00-00-fb 00:00:00:00:00:00')).toEqual([])
  })
})

describe('parseLeases', () => {
  it('reads arp -a output', () => {
    const text = `Interface: 192.168.1.10 --- 0x7
  Internet Address      Physical Address      Type
  192.168.1.1           a0-b1-c2-d3-e4-f0     dynamic
  192.168.1.20          00-1a-2b-3c-4d-5e     dynamic
  192.168.1.255         ff-ff-ff-ff-ff-ff     static`
    expect(parseLeases(text)).toEqual([
      { mac: 'A0:B1:C2:D3:E4:F0', ip: '192.168.1.1', host: '' },
      { mac: '00:1A:2B:3C:4D:5E', ip: '192.168.1.20', host: '' },
    ])
  })

  it('reads a CSV export with host names', () => {
    const text = 'Hostname;IP Address;MAC Address;Lease\n"Ukážka-Pult";192.168.1.30;00:1A:2B:3C:4D:70;23:59:00\nINV-0042 stagebox;192.168.1.31;00:1A:2B:3C:4D:71;1h'
    expect(parseLeases(text)).toEqual([
      { mac: '00:1A:2B:3C:4D:70', ip: '192.168.1.30', host: 'Ukážka-Pult' },
      { mac: '00:1A:2B:3C:4D:71', ip: '192.168.1.31', host: 'INV-0042 stagebox' },
    ])
  })
})

describe('matchLeases', () => {
  const item = (id: string, values: Partial<Equipment>) => ({ id, name: id, inventoryNumber: '', ipAddress: '', macAddress: '', status: 'available', ...values }) as Equipment
  it('matches by existing MAC, fixed IP and inventory number; skips personal devices', () => {
    const equipment = [
      item('pult', { ipAddress: '192.168.1.30' }),
      item('stagebox', { inventoryNumber: 'INV-0042' }),
      item('ap', { macAddress: '00:1A:2B:3C:4D:72' }),
    ]
    const leases = [
      { mac: '00:1A:2B:3C:4D:70', ip: '192.168.1.30', host: '' },
      { mac: '00:1A:2B:3C:4D:71', ip: '192.168.1.31', host: 'inv-0042 stagebox' },
      { mac: '00:1A:2B:3C:4D:72', ip: '', host: '' },
      { mac: '00:1A:2B:3C:4D:73', ip: '192.168.1.30', host: '' },
    ]
    const devices: MemberDevice[] = [{ id: 'd', userId: 'u', kind: 'phone', name: 'iPhone', mac: '00:1A:2B:3C:4D:73', ethernetMac: '', note: '', networks: [] }]
    const result = matchLeases(leases, equipment, devices)
    expect(result.map((row) => [row.equipmentId, row.by, row.person])).toEqual([
      ['pult', 'ip', null],
      ['stagebox', 'name', null],
      ['ap', 'mac', null],
      [null, null, 'iPhone'],
    ])
  })
})

describe('device guess', () => {
  it('recognises the system from the browser', () => {
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe('ios')
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios')
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe('mac')
    expect(guessDevice('Mozilla/5.0 (Linux; Android 15; Pixel) Mobile Safari')).toEqual({ kind: 'phone', name: 'Android' })
    expect(guessDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toEqual({ kind: 'laptop', name: 'Notebook (Windows)' })
  })
})
