import { getSupabase } from '@/lib/supabase/client'
import { isMissingTable } from '@/lib/supabase/errors'
import { readSetup, type ConsoleSetup } from './x32Routing'

export const consoleSetupKeys = { ofEvent: (companyId: string, eventId: string) => ['company', companyId, 'events', eventId, 'console-setup'] as const }

/** Zostava pultu eventu; null = zatiaľ žiadna. `available: false` = chýba migrácia 0212. */
export async function fetchConsoleSetup(companyId: string, eventId: string): Promise<{ setup: ConsoleSetup | null; available: boolean }> {
  const { data, error } = await getSupabase().from('event_console_setups').select('setup').eq('company_id', companyId).eq('event_id', eventId).maybeSingle()
  if (isMissingTable(error, 'event_console_setups')) return { setup: null, available: false }
  if (error) throw error
  return { setup: data ? readSetup((data as { setup: unknown }).setup) : null, available: true }
}

/** Uloží zostavu (kto a kedy zapíše server). */
export async function saveConsoleSetup(companyId: string, eventId: string, setup: ConsoleSetup) {
  const updated = await getSupabase().from('event_console_setups').update({ setup }).eq('company_id', companyId).eq('event_id', eventId).select('event_id')
  if (updated.error) throw updated.error
  if ((updated.data ?? []).length > 0) return
  const { error } = await getSupabase().from('event_console_setups').insert({ event_id: eventId, company_id: companyId, setup })
  if (error) throw error
}
