import type { Member } from '@/features/companies/api'
import { memberName, useMembers } from '@/features/companies/useMembers'
import { usePartners, type Partner } from '@/features/partners/api'
import { tx } from '@/lib/i18n'

/** Pre koho sa nakupovalo: meno a firma z kontaktov, ak je s ňou prepojené. */
export type Whom = { whom: string; partnerId: string | null }

export type Recipient = Whom & { hint: string }

/** Ponuka do políčka „Pre koho“: ľudia vo firme, firmy z kontaktov a ich ľudia. */
export function recipients(members: Member[], partners: Partner[]): Recipient[] {
  return [
    ...members.map((member) => ({ whom: memberName(members, member.userId), partnerId: null, hint: tx('člen firmy') })),
    ...partners.flatMap((partner) => [
      { whom: partner.name, partnerId: partner.id, hint: tx('kontakt') },
      ...partner.contacts.map((contact) => ({ whom: `${contact.name} (${partner.name})`, partnerId: partner.id, hint: contact.role })),
    ]),
  ].filter((recipient) => recipient.whom.trim() !== '')
}

/** Napísané meno prepojí s kontaktom, ak sa presne zhoduje s ponukou; inak ostane len menom. */
export function toWhom(text: string, known: Recipient[]): Whom {
  const wanted = text.trim().toLowerCase()
  const match = known.find((recipient) => recipient.partnerId && recipient.whom.trim().toLowerCase() === wanted)
  return { whom: text, partnerId: match?.partnerId ?? null }
}

/** Ponuka „Pre koho“ vo firme. Bez práva vidieť kontakty ostanú v ponuke len ľudia z firmy. */
export function useRecipients(companyId: string) {
  const members = useMembers(companyId)
  const partners = usePartners(companyId)
  return recipients(members.data ?? [], partners.data ?? [])
}
