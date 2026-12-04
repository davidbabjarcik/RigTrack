// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb } from './helpers'

// Migrácia 0215: firmvér techniky – verzie po kusoch, sledované modely a robot, ktorý verziu len navrhne.
let t: Awaited<ReturnType<typeof createTestDb>>
let a: string
let b: string
let gear: string
let otherGear: string
let model: string

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['boss', 'viewer', 'stranger']) await t.signUp(name, `${name}@example.com`)
  a = (await t.as('boss', `select public.create_company('A') as id`))[0].id
  b = (await t.as('stranger', `select public.create_company('B') as id`))[0].id
  await t.rows(`insert into public.company_members (company_id, user_id, role) values ($1, $2, 'viewer')`, [a, t.users.viewer])
  gear = (await t.as('boss', `insert into public.equipment (company_id, name, manufacturer, model, quantity) values ($1, 'Prijímač', 'Ukážka', 'RX', 3) returning id`, [a]))[0].id
  otherGear = (await t.as('stranger', `insert into public.equipment (company_id, name) values ($1, 'Cudzí') returning id`, [b]))[0].id
})

describe('equipment firmware (0215)', () => {
  it('editors write versions per unit, viewers only read', async () => {
    await t.as('boss', `insert into public.equipment_firmware (company_id, equipment_id, unit, version) values ($1, $2, 0, ' 2.8.0 '), ($1, $2, 2, '2.9.0')`, [a, gear])
    expect(await t.as('viewer', `select unit, version, updated_by from public.equipment_firmware order by unit`)).toEqual([
      { unit: 0, version: '2.8.0', updated_by: t.users.boss },
      { unit: 2, version: '2.9.0', updated_by: t.users.boss },
    ])
    await expect(t.as('viewer', `update public.equipment_firmware set version = '9' where equipment_id = $1 returning id`, [gear])).resolves.toEqual([])
    await expect(t.as('viewer', `insert into public.equipment_firmware (company_id, equipment_id, unit, version) values ($1, $2, 3, '1')`, [a, gear])).rejects.toThrow()
    expect(await t.as('stranger', `select id from public.equipment_firmware`)).toEqual([])
    // Cudzia technika ani presun do inej firmy.
    await expect(t.as('boss', `insert into public.equipment_firmware (company_id, equipment_id, unit, version) values ($1, $2, 0, '1')`, [a, otherGear])).rejects.toThrow()
    await expect(t.as('boss', `update public.equipment_firmware set equipment_id = $1 where equipment_id = $2`, [otherGear, gear])).rejects.toThrow()
  })

  it('tracked model: allowed pages only, robot columns stay server-side', async () => {
    model = (await t.as('boss', `insert into public.firmware_models (company_id, manufacturer, model, latest_version, url) values ($1, 'Ukážka', 'RX', '2.9.0', 'https://github.com/ukazka/rx') returning id`, [a]))[0].id
    await expect(t.as('boss', `insert into public.firmware_models (company_id, manufacturer, url) values ($1, 'Iný', 'https://example.org/')`, [a])).rejects.toThrow()
    await expect(t.as('boss', `insert into public.firmware_models (company_id, manufacturer, url) values ($1, 'Iný', 'http://github.com/')`, [a])).rejects.toThrow()
    await expect(t.as('boss', `update public.firmware_models set detected_version = '9.9' where id = $1`, [model])).rejects.toThrow()
    await expect(t.as('boss', `update public.firmware_models set check_status = 'ok' where id = $1`, [model])).rejects.toThrow()
    await expect(t.as('viewer', `update public.firmware_models set latest_version = '1' where id = $1 returning id`, [model])).resolves.toEqual([])
    expect(await t.as('stranger', `select id from public.firmware_models`)).toEqual([])
    await expect(t.as('boss', `select public.firmware_check_start()`)).rejects.toThrow()
    await expect(t.as('boss', `select public.firmware_check_collect()`)).rejects.toThrow()
    await expect(t.as('stranger', `select public.request_firmware_check($1)`, [model])).rejects.toThrow(/oprávnenie/)
  })

  it('robot proposes a newer version and notifies editors once; a person confirms it', async () => {
    await t.rows(`create schema if not exists net`)
    await t.rows(`create table if not exists net._http_response (id bigint, status_code integer, content text, timed_out boolean)`)
    await t.rows(`insert into net._http_response values (501, 200, $1, false)`, [
      `<html><script>var v = "Version 9.9.9"</script><body>${'x '.repeat(3000)}<h2>Firmware Version 2.10.1</h2><p>older v2.9.0</p></body></html>`,
    ])
    await t.rows(`update public.firmware_models set pending_request = 501, pending_since = now() where id = $1`, [model])
    await t.rows(`select public.firmware_check_collect()`)
    expect(await t.as('viewer', `select check_status, detected_version, pending_request from public.firmware_models`)).toEqual([
      { check_status: 'newer', detected_version: '2.10.1', pending_request: null },
    ])
    // Upozornenie len pre toho, kto upravuje techniku (nie pre viewer), a len raz.
    const notes = () => t.rows(`select user_id, url from public.notifications where title like 'Nový firmvér?%'`)
    expect(await notes()).toEqual([{ user_id: t.users.boss, url: '/equipment/firmware' }])
    await t.rows(`update public.firmware_models set pending_request = 501, pending_since = now() where id = $1`, [model])
    await t.rows(`select public.firmware_check_collect()`)
    expect(await notes()).toHaveLength(1)

    await t.as('boss', `update public.firmware_models set latest_version = '2.10.1' where id = $1`, [model])
    expect(await t.as('boss', `select latest_version, check_status, detected_version from public.firmware_models`)).toEqual([
      { latest_version: '2.10.1', check_status: 'ok', detected_version: null },
    ])
  })

  it('blocked page is not bypassed – monthly manual reminder', async () => {
    await t.rows(`insert into net._http_response values (502, 403, 'Forbidden', false)`)
    await t.rows(`update public.firmware_models set pending_request = 502, pending_since = now() where id = $1`, [model])
    await t.rows(`select public.firmware_check_collect()`)
    expect(await t.as('boss', `select check_status from public.firmware_models`)).toEqual([{ check_status: 'blocked' }])
    await t.rows(`select public.firmware_check_collect()`)
    expect(await t.rows(`select count(*)::int as n from public.notifications where title like 'Skontrolujte firmvér:%'`)).toEqual([{ n: 1 }])
  })

  it('new url resets the robot state', async () => {
    await t.as('boss', `update public.firmware_models set url = 'https://github.com/ukazka/rx2' where id = $1`, [model])
    expect(await t.as('boss', `select check_status, checked_at from public.firmware_models`)).toEqual([{ check_status: 'new', checked_at: null }])
  })
})
