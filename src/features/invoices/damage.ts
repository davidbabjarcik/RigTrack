// Faktúra za nevrátené veci (14.12): návrh z výpožičky alebo z vrátenia po evente. Je to náhrada škody, preto bez DPH.
// Nič sa nevystaví samo – návrh sa otvorí vo formulári, kde sa dá upraviť.

import { EMPTY_ISSUER } from '@/features/offers/model'
import type { Partner } from '@/features/partners/api'
import { dueAfter, EMPTY_CLIENT, type InvoiceClient, type InvoiceDraft } from './model'

export const DAMAGE_NOTE = 'Náhrada škody za nevrátené veci – nie je predmetom DPH.'

/** Jedna nevrátená vec; cena 0 = treba doplniť vo formulári. */
export type MissingItem = { name: string; quantity: number; price: number }

/** Odberateľ podľa mena; ak je medzi firmami a kontaktmi, doplní sa IČO, DIČ a adresa. */
export function damageClient(name: string, partners: Partner[], known: Partial<InvoiceClient> = {}): InvoiceClient {
  const wanted = name.trim().toLowerCase()
  const partner = wanted ? partners.find((item) => [item.name, item.legalName].some((value) => value && value.trim().toLowerCase() === wanted)) : undefined
  return {
    ...EMPTY_CLIENT,
    name: partner?.legalName || name.trim(),
    address: known.address || partner?.address || '',
    ico: known.ico || partner?.ico || '',
    dic: partner?.dic ?? '',
    icDph: partner?.icDph ?? '',
  }
}

export function damageDraft({ client, items, eventId = null, reference, today }: { client: InvoiceClient; items: MissingItem[]; eventId?: string | null; reference: string; today: string }): InvoiceDraft {
  return {
    kind: 'final',
    eventId,
    offerId: null,
    issuer: EMPTY_ISSUER,
    client,
    lines: items.map((item) => ({ label: `Nevrátené: ${item.name}`.slice(0, 300), quantity: item.quantity, unit: 'ks', unitPrice: item.price, vatRate: 0 })),
    issuedOn: today,
    deliveredOn: today,
    dueOn: dueAfter(today, 14),
    note: `${DAMAGE_NOTE} ${reference}`.trim().slice(0, 1000),
  }
}
