// @vitest-environment node
// Test Edge funkcie notify-new-event bez Deno: databáza je v pamäti, e-mailová služba je nahradená.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

type Row = Record<string, unknown>
const db = vi.hoisted(() => ({ tables: {} as Record<string, Row[]> }))

vi.mock('jsr:@supabase/supabase-js@2', () => {
  // Len to, čo funkcia používa: select/update s filtrami eq, in, is; maybeSingle; await na zoznam.
  function query(table: string, patch?: Row) {
    const filters: ((row: Row) => boolean)[] = []
    const rows = () => (db.tables[table] ?? []).filter((row) => filters.every((match) => match(row)))
    const run = () => {
      const found = rows()
      if (patch) found.forEach((row) => Object.assign(row, patch))
      return { data: found.map((row) => ({ ...row })), error: null }
    }
    const builder = {
      select: () => builder,
      eq: (column: string, value: unknown) => (filters.push((row) => row[column] === value), builder),
      is: (column: string, value: unknown) => (filters.push((row) => (row[column] ?? null) === value), builder),
      in: (column: string, values: unknown[]) => (filters.push((row) => values.includes(row[column])), builder),
      maybeSingle: async () => ({ data: run().data[0] ?? null, error: null }),
      then: (resolve: (value: unknown) => unknown, reject?: (reason: unknown) => unknown) => Promise.resolve(run()).then(resolve, reject),
    }
    return builder
  }
  return {
    createClient: () => ({
      auth: { getUser: async (token: string) => ({ data: { user: token.startsWith('jwt-') ? { id: token.slice(4), email: `${token.slice(4)}@example.com` } : null } }) },
      from: (table: string) => ({ select: () => query(table), update: (patch: Row) => query(table, patch) }),
    }),
  }
})

type Handler = (request: Request) => Promise<Response>
let handler: Handler
const env: Record<string, string> = {
  RESEND_API_KEY: 're_test',
  BUG_REPORT_FROM: 'RigTrack <test@example.com>',
  APP_URL: 'https://app.example.com/',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service',
}
const mail = vi.fn<(url: string, init: { body: string }) => Promise<Response>>()

beforeAll(async () => {
  ;(globalThis as unknown as { Deno: unknown }).Deno = {
    env: { get: (name: string) => env[name] },
    serve: (fn: Handler) => {
      handler = fn
    },
  }
  vi.stubGlobal('fetch', mail)
  await import('../functions/notify-new-event/index.ts')
})

beforeEach(() => {
  mail.mockReset().mockImplementation(async () => new Response('{}', { status: 200 }))
  db.tables = {
    events: [{ id: 'e1', company_id: 'c1', name: 'Ukážkový ples', venue: 'Sála', client: '', starts_on: '2026-12-31', ends_on: '2027-01-01', created_by: 'editor', created_at: new Date().toISOString(), emailed_at: null }],
    company_members: [
      { company_id: 'c1', user_id: 'boss', role: 'admin' },
      { company_id: 'c1', user_id: 'editor', role: 'technik' },
      { company_id: 'c1', user_id: 'viewer', role: 'viewer' },
    ],
    notification_prefs: [{ company_id: 'c1', user_id: 'boss', email_new_event: true }],
    profiles: [
      { id: 'boss', email: 'boss@example.com', full_name: 'Šéf' },
      { id: 'editor', email: 'editor@example.com', full_name: 'Editor' },
    ],
    companies: [{ id: 'c1', name: 'Ukážková firma' }],
  }
})

const call = async (user: string | null, eventId = 'e1') => {
  const response = await handler(
    new Request('https://example.supabase.co/functions/v1/notify-new-event', {
      method: 'POST',
      headers: { Authorization: user ? `Bearer jwt-${user}` : 'Bearer zle', 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId }),
    }),
  )
  return { status: response.status, body: (await response.json()) as Record<string, unknown> }
}

describe('notify-new-event edge function', () => {
  it('pošle e-mail adminom, ktorí si ho zapli, a len raz aj pri dvoch súbežných volaniach', async () => {
    const [first, second] = await Promise.all([call('editor'), call('editor')])
    expect([first.body.sent, second.body.sent].sort()).toEqual([false, true])
    expect(mail).toHaveBeenCalledTimes(1)
    const sent = JSON.parse(mail.mock.calls[0]![1].body) as { to: string[]; text: string }
    expect(sent.to).toEqual(['boss@example.com'])
    expect(sent.text).toContain('https://app.example.com/events/e1')
    expect(db.tables.events![0]!.emailed_at).not.toBeNull()
    expect((await call('editor')).body).toEqual({ sent: false, reason: 'already notified' })
  })

  it('nedovolí ohlásiť cudzí ani starý event', async () => {
    expect((await call('viewer')).body).toEqual({ sent: false, reason: 'not a new event' })
    db.tables.events![0]!.created_at = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
    expect((await call('editor')).body).toEqual({ sent: false, reason: 'not a new event' })
    expect(mail).not.toHaveBeenCalled()
  })

  it('odmietne neprihláseného aj človeka mimo firmy', async () => {
    expect((await call(null)).status).toBe(401)
    expect((await call('cudzi')).status).toBe(403)
    expect(mail).not.toHaveBeenCalled()
  })

  it('pri zlyhaní odoslania event uvoľní na ďalší pokus a neprezradí odpoveď služby', async () => {
    mail.mockImplementation(async () => new Response('domain not verified', { status: 403 }))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failed = await call('editor')
    expect(failed.status).toBe(502)
    expect(JSON.stringify(failed.body)).not.toContain('domain')
    expect(db.tables.events![0]!.emailed_at).toBeNull()
    log.mockRestore()
  })
})
