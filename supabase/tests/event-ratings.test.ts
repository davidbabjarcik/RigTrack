import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb } from './helpers'

let t: Awaited<ReturnType<typeof createTestDb>>
let a: string
let event: string

beforeAll(async () => {
  t = await createTestDb()
  for (const name of ['boss', 'viewer', 'technik', 'outsider']) await t.signUp(name, `${name}@example.com`)
  a = (await t.as('boss', `select public.create_company('A') as id`))[0].id
  await t.as('outsider', `select public.create_company('B')`)
  await t.rows(`insert into public.company_members (company_id, user_id, role) values ($1, $2, 'viewer'), ($1, $3, 'technik')`, [a, t.users.viewer, t.users.technik])
  event = (await t.as('boss', `insert into public.events (company_id, name, starts_on, ends_on) values ($1, 'Ukážková svadba', current_date - 2, current_date - 1) returning id`, [a]))[0].id
})

const rate = (token: string, stars: number, comment: string, name = 'Jana Ukážková', company = '', contact = 'jana@example.com') =>
  t.as(null, 'select public.rate_event($1, $2, $3, $4, $5, $6)', [token, stars, comment, name, company, contact])
const tokenOf = async () => (await t.rows('select token from public.event_ratings where event_id = $1', [event]))[0].token as string
const publicData = async (token: string) => (await t.as(null, 'select public.get_event_rating($1) as data', [token]))[0]?.data ?? null

describe('hodnotenie od klienta', () => {
  it('odkazy na recenzie nastaví admin, von idú len bezpečné https', async () => {
    await t.as('boss', `update public.companies set review_links = '{"google":"https://g.page/r/ukazka/review","facebook":"javascript:alert(1)","web":"http://ukazka.sk"}' where id = $1`, [a])
    expect(await t.as('viewer', `update public.companies set review_links = '{}' where id = $1 returning id`, [a])).toEqual([])
  })

  it('odkaz vytvorí, kto upravuje eventy; klient ohodnotí s menom a kontaktom', async () => {
    await expect(t.as('viewer', 'select public.create_event_rating($1)', [event])).rejects.toThrow(/oprávnenie/)
    await expect(t.as('outsider', 'select public.create_event_rating($1)', [event])).rejects.toThrow(/oprávnenie/)
    const token = (await t.as('boss', 'select public.create_event_rating($1) as token', [event]))[0].token
    expect((await t.as('boss', 'select public.create_event_rating($1) as token', [event]))[0].token).toBe(token)

    const data = (await t.as(null, 'select public.get_event_rating($1) as data', [token]))[0].data
    expect(data).toMatchObject({ event: 'Ukážková svadba', companyName: 'A', stars: null, links: { google: '', facebook: '', web: '' } })  // bez hodnotenia sa odkazy neposielajú

    await expect(rate(token, 6, '')).rejects.toThrow(/hviezdičiek/)
    await expect(rate(token, 5, '', '  ')).rejects.toThrow(/meno/)
    for (const contact of ['', 'zavolajte', 'jana@', '0900']) await expect(rate(token, 5, '', 'Jana Ukážková', '', contact)).rejects.toThrow(/e-mail alebo telefónne číslo/)
    expect(await t.rows('select rated_at from public.event_ratings')).toEqual([{ rated_at: null }])
    await rate(token, 5, ' Super zvuk ', ' Jana   Ukážková ', 'Ukážková agentúra')
    expect(await t.as('viewer', 'select stars, comment, author_name, author_company, edited_at from public.event_ratings')).toEqual([
      { stars: 5, comment: 'Super zvuk', author_name: 'Jana Ukážková', author_company: 'Ukážková agentúra', edited_at: null },
    ])
    expect(await t.as('outsider', 'select stars from public.event_ratings')).toEqual([])
    expect(await t.rows(`select title, body from public.notifications where title like 'Hodnotenie%'`)).toEqual([
      { title: 'Hodnotenie ★★★★★: Ukážková svadba', body: 'Jana Ukážková, Ukážková agentúra: Super zvuk' },
      { title: 'Hodnotenie ★★★★★: Ukážková svadba', body: 'Jana Ukážková, Ukážková agentúra: Super zvuk' },
    ])
  })

  it('tajný odkaz a kontakt klienta dostane len ten, kto upravuje eventy', async () => {
    for (const who of ['boss', 'viewer']) {
      for (const column of ['token', 'author_contact', '*']) await expect(t.as(who, `select ${column} from public.event_ratings`)).rejects.toThrow(/permission/)
    }
    const secret = async (who: string) => (await t.as(who, 'select public.event_rating_private($1) as data', [event]))[0]?.data ?? null
    expect(await secret('boss')).toEqual({ token: await tokenOf(), contact: 'jana@example.com' })
    expect(await secret('viewer')).toBeNull()
    expect(await secret('outsider')).toBeNull()
    await expect(t.as(null, 'select public.event_rating_private($1)', [event])).rejects.toThrow(/permission/)
    // Záloha si zistí, čo smie čítať, a tajné stĺpce vynechá.
    const [{ columns }] = await t.as('boss', `select public.readable_columns('event_ratings') as columns`)
    expect(columns).toContain('author_name')
    expect(columns).not.toContain('token')
    expect(columns).not.toContain('author_contact')
  })

  it('klient hodnotenie do 30 dní upraví cez ten istý odkaz', async () => {
    const token = await tokenOf()
    expect(await publicData(token)).toMatchObject({ stars: 5, canEdit: true, name: 'Jana Ukážková', company: 'Ukážková agentúra', contact: 'jana@example.com' })
    const row = () => t.rows('select stars, comment, author_name, author_company, author_contact, edited_at is not null as edited from public.event_ratings')

    // Bez zmeny sa neoznačí ako upravené.
    await rate(token, 5, 'Super zvuk', 'Jana Ukážková', 'Ukážková agentúra')
    expect(await row()).toMatchObject([{ stars: 5, edited: false }])
    await rate(token, 4, 'Dobrý zvuk', 'Jana Ukážková', '', '+421 900 123 456')
    // Stránka zo staršej verzie meno a kontakt neposiela – ostanú.
    await t.as(null, `select public.rate_event($1, 3, 'Zvuk')`, [token])
    expect(await row()).toEqual([{ stars: 3, comment: 'Zvuk', author_name: 'Jana Ukážková', author_company: '', author_contact: '+421 900 123 456', edited: true }])
    // Druhá úprava hneď po prvej už neupozorní; kontakt v upozornení nie je.
    expect(await t.rows(`select distinct title, body from public.notifications where title like 'Upravené%'`)).toEqual([{ title: 'Upravené hodnotenie ★★★★☆: Ukážková svadba', body: 'Jana Ukážková: Dobrý zvuk' }])

    await t.rows(`update public.event_ratings set rated_at = now() - interval '31 days'`)
    await expect(rate(token, 1, '')).rejects.toThrow(/30 dní/)
    expect(await publicData(token)).toMatchObject({ stars: 3, canEdit: false, name: '', company: '', contact: '' })
  })

  it('tabuľku nikto nemení priamo', async () => {
    await expect(t.as('boss', 'update public.event_ratings set stars = 1')).rejects.toThrow(/permission/)
    await expect(t.as('boss', 'delete from public.event_ratings')).rejects.toThrow(/permission/)
    await expect(t.as('boss', `insert into public.event_ratings (company_id, event_id) values ($1, $2)`, [a, event])).rejects.toThrow(/permission/)
  })

  it('logo firmy na stránke hodnotenia: len aktuálne logo firmy, ktorá hodnotenie používa', async () => {
    const b = (await t.as('outsider', `select id from public.companies where name = 'B'`))[0].id
    await t.rows(`update public.companies set logo_path = $2 where id = $1`, [a, `${a}/logo.png`])
    await t.rows(`update public.companies set logo_path = $2 where id = $1`, [b, `${b}/logo.png`])
    const token = (await t.as('boss', 'select public.create_event_rating($1) as token', [event]))[0].token
    const [{ data }] = await t.as(null, 'select public.get_event_rating($1) as data', [token])
    expect(data.logoPath).toBe(`${a}/logo.png`)
    const logo = async (path: string) => (await t.as(null, 'select public.is_rating_logo($1) as ok', [path]))[0].ok
    expect(await logo(`${a}/logo.png`)).toBe(true)
    // Iný súbor tej istej firmy ani logo firmy bez hodnotení nie.
    expect(await logo(`${a}/ine.png`)).toBe(false)
    expect(await logo(`${b}/logo.png`)).toBe(false)
    expect(await logo('')).toBe(false)
  })

  it('zmaže len admin; starý odkaz prestane platiť a zmazanie je v histórii bez mena klienta', async () => {
    const token = await tokenOf()
    for (const who of ['viewer', 'technik', 'outsider']) await expect(t.as(who, 'select public.delete_event_rating($1)', [event])).rejects.toThrow(/len admin/)
    await expect(t.as(null, 'select public.delete_event_rating($1)', [event])).rejects.toThrow(/permission/)
    expect(await publicData(token)).not.toBeNull()

    await t.as('boss', 'select public.delete_event_rating($1)', [event])
    expect(await publicData(token)).toBeNull()
    await expect(rate(token, 5, '')).rejects.toThrow(/nenašlo/)
    await expect(t.as('boss', 'select public.delete_event_rating($1)', [event])).rejects.toThrow(/nenašlo/)
    expect(await t.rows(`select action, entity_id, label from public.audit_log where entity = 'event_ratings'`)).toEqual([{ action: 'delete', entity_id: event, label: 'Ukážková svadba (3/5)' }])
    // Nový odkaz je iný a prázdny.
    const fresh = (await t.as('boss', 'select public.create_event_rating($1) as token', [event]))[0].token
    expect(fresh).not.toBe(token)
    expect(await publicData(fresh)).toMatchObject({ stars: null, ratedAt: null, canEdit: false, contact: '' })
  })

  it('komu sa odkazy ukážu: predvolene každému, po nastavení len pri 4–5 hviezdičkách', async () => {
    const other = (await t.as('boss', `insert into public.events (company_id, name, starts_on, ends_on) values ($1, 'Ukážkový koncert', current_date - 2, current_date - 1) returning id`, [a]))[0].id
    const token = (await t.as('boss', 'select public.create_event_rating($1) as token', [other]))[0].token
    await rate(token, 3, 'Zvuk')
    expect(await publicData(token)).toMatchObject({ stars: 3, links: { google: 'https://g.page/r/ukazka/review', facebook: '', web: '' } })

    await t.as('boss', 'update public.companies set review_links_min_stars = 4 where id = $1', [a])
    expect(await publicData(token)).toMatchObject({ stars: 3, links: { google: '', facebook: '', web: '' } })
    await rate(token, 4, 'Dobre')
    expect(await publicData(token)).toMatchObject({ stars: 4, links: { google: 'https://g.page/r/ukazka/review' } })

    // Nastaviť to môže len admin a len hodnoty 1–5.
    expect(await t.as('technik', 'update public.companies set review_links_min_stars = 1 where id = $1 returning id', [a])).toEqual([])
    await expect(t.as('boss', 'update public.companies set review_links_min_stars = 9 where id = $1', [a])).rejects.toThrow(/check/)
    await t.as('boss', 'update public.companies set review_links_min_stars = 1 where id = $1', [a])
  })
  it('meno a kontakt klienta sa po 24 mesiacoch vymažú aj z upozornení; hviezdičky a text ostanú', async () => {
    const oldEvent = (await t.as('boss', `insert into public.events (company_id, name, starts_on, ends_on) values ($1, 'Ukážkový ples', current_date - 900, current_date - 899) returning id`, [a]))[0].id
    const newEvent = (await t.as('boss', `insert into public.events (company_id, name, starts_on, ends_on) values ($1, 'Ukážkový koncert', current_date - 2, current_date - 1) returning id`, [a]))[0].id
    const oldToken = (await t.as('boss', 'select public.create_event_rating($1) as token', [oldEvent]))[0].token
    const newToken = (await t.as('boss', 'select public.create_event_rating($1) as token', [newEvent]))[0].token
    await rate(oldToken, 4, 'Dobrá zábava', 'Jana Ukážková', 'Firma s.r.o.', 'jana@example.com')
    await rate(newToken, 2, 'Zvuk slabší', 'Peter Ukážka', '', '+421 900 123 456')

    // Posunieme hodnotenie a upozornenia o 25 mesiacov do minulosti (ako keby boli staré).
    await t.rows(`update public.event_ratings set rated_at = now() - interval '25 months' where token = $1`, [oldToken])
    await t.rows(`update public.notifications set created_at = now() - interval '25 months' where title like '%Ukážkový ples%'`)
    expect((await t.rows(`select count(*)::int as n from public.notifications where title like '%Ukážkový ples%'`))[0].n).toBeGreaterThan(0)

    expect(await t.rows('select public.clear_old_rating_contacts() as n')).toEqual([{ n: 1 }])
    expect(await t.rows('select stars, comment, author_name, author_company, author_contact from public.event_ratings where token = $1', [oldToken]))
      .toEqual([{ stars: 4, comment: 'Dobrá zábava', author_name: '', author_company: '', author_contact: '' }])
    expect(await t.rows('select author_name, author_contact from public.event_ratings where token = $1', [newToken]))
      .toEqual([{ author_name: 'Peter Ukážka', author_contact: '+421 900 123 456' }])
    expect(await t.rows(`select count(*)::int as n from public.notifications where title like '%Ukážkový ples%'`)).toEqual([{ n: 0 }])
    expect((await t.rows(`select count(*)::int as n from public.notifications where title like '%Ukážkový koncert%'`))[0].n).toBeGreaterThan(0)

    // Funkciu nemôže zavolať ani prihlásený člen, ani anonym.
    await expect(t.as('boss', 'select public.clear_old_rating_contacts()')).rejects.toThrow(/permission denied/)
    await expect(t.as(null, 'select public.clear_old_rating_contacts()')).rejects.toThrow(/permission denied/)
  })
})

