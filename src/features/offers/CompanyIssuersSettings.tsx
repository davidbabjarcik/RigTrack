import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Field, TextareaField } from '@/components/ui/field'
import { useCompanyProfile } from '@/features/companies/profile'
import { cn } from '@/lib/utils'
import { deleteIssuer, ISSUER_KIND_LABELS, offerKeys, saveIssuer, useIssuers, type Issuer, type IssuerKind } from './api'
import { EMPTY_ISSUER, joinContact, splitContact, type OfferIssuer } from './model'
import { tx, tf } from '@/lib/i18n'

const KINDS: { kind: Exclude<IssuerKind, 'other'>; hint: string; placeholder: string }[] = [
  { kind: 'sro', hint: 'Firma vystavuje ponuky a faktúry ako s.r.o.', placeholder: 'napr. Firma s.r.o.' },
  { kind: 'zivnost', hint: 'Firma vystavuje aj ako živnostník (SZČO).', placeholder: 'napr. Meno Priezvisko' },
]

/** Nastavenia → Firma: ako firma vystavuje ponuky – s.r.o., živnosť alebo oboje, každé so svojimi údajmi. */
export function CompanyIssuersSettings({ companyId }: { companyId: string }) {
  const issuers = useIssuers(companyId)
  if (issuers.isPending) return <p className="text-sm text-muted-foreground">{tx('Načítavam…')}</p>
  if (issuers.isError) return <p className="rounded-xl border bg-surface p-4 text-sm text-muted-foreground">{tx('Táto časť zatiaľ nie je dostupná – treba spustiť migrácie 0096 a 0097.')}</p>
  const others = issuers.data.filter((item) => item.kind === 'other')
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{tx('Zaškrtnite, ako firma vystavuje ponuky. V cenovej ponuke potom vyberiete len z toho, čo je tu zapnuté.')}</p>
      <div className="grid gap-3 lg:grid-cols-2">
        {KINDS.map((item) => (
          <IssuerCard key={item.kind} companyId={companyId} kind={item.kind} hint={tx(item.hint)} placeholder={item.placeholder} current={issuers.data.find((issuer) => issuer.kind === item.kind) ?? null} />
        ))}
      </div>
      {others.map((issuer) => (
        <IssuerCard key={issuer.id} companyId={companyId} kind="other" hint={tx('Iný vystavovateľ (zo starších ponúk).')} placeholder="" current={issuer} />
      ))}
    </div>
  )
}

function IssuerCard({ companyId, kind, hint, placeholder, current }: { companyId: string; kind: IssuerKind; hint: string; placeholder: string; current: Issuer | null }) {
  const queryClient = useQueryClient()
  const profile = useCompanyProfile(companyId)
  const [editing, setEditing] = useState(false)
  const [fields, setFields] = useState<OfferIssuer>(current ?? EMPTY_ISSUER)
  // Kontakt sa ukladá ako jeden text; vo formulári sú telefón, e-mail a web zvlášť.
  const [contact, setContact] = useState(() => splitContact(current?.contact ?? ''))
  const edit = (issuer: OfferIssuer) => (setFields(issuer), setContact(splitContact(issuer.contact)), setEditing(true))
  const refresh = () => queryClient.invalidateQueries({ queryKey: offerKeys.issuers(companyId) })
  const save = useMutation({ mutationFn: () => saveIssuer(companyId, current?.id ?? null, { ...fields, contact: joinContact(contact) }, kind), onSuccess: () => setEditing(false), onSettled: refresh })
  const remove = useMutation({ mutationFn: () => deleteIssuer(companyId, current!.id), onSettled: refresh })
  const set = (patch: Partial<OfferIssuer>) => setFields({ ...fields, ...patch })
  const enabled = Boolean(current) || editing

  function toggle(on: boolean) {
    if (on) {
      // Prvé zapnutie s.r.o.: predvyplní sa z Údajov o firme.
      const firm = profile.data
      edit(
        current ??
          (kind === 'sro' && firm
            ? { ...EMPTY_ISSUER, name: firm.legalName, address: firm.address, ico: firm.ico, dic: firm.dic, icDph: firm.icDph, contact: joinContact({ phone: firm.phone, email: firm.email, web: firm.web }), vatPayer: Boolean(firm.icDph) }
            : { ...EMPTY_ISSUER, vatPayer: kind !== 'zivnost' }),
      )
    } else if (current) {
      if (window.confirm(tf('Vypnúť vystavovanie ako {0}? Staršie ponuky si údaje nechajú.', tx(ISSUER_KIND_LABELS[kind])))) remove.mutate()
    } else setEditing(false)
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    if (fields.name.trim()) save.mutate()
  }

  return (
    <div className={cn('flex flex-col gap-3 rounded-xl border bg-surface p-4', !enabled && 'opacity-80')}>
      <label className="flex items-start gap-2">
        <input type="checkbox" className="mt-1 size-4" checked={enabled} onChange={(e) => toggle(e.target.checked)} />
        <span>
          <span className="block font-medium">{tx(ISSUER_KIND_LABELS[kind])}</span>
          <span className="block text-xs text-muted-foreground">{hint}</span>
        </span>
      </label>
      {current && !editing && (
        <div className="flex items-start justify-between gap-2 text-sm">
          <p className="whitespace-pre-line text-muted-foreground">
            <span className="font-medium text-foreground">{current.name}</span>
            {[current.address, current.ico && tf('IČO {0}', current.ico), current.vatPayer ? tx('platiteľ DPH') : tx('neplatiteľ DPH')].filter(Boolean).map((line) => `\n${line}`)}
          </p>
          <Button variant="outline" size="sm" onClick={() => edit(current)}>{tx('Upraviť')}</Button>
        </div>
      )}
      {editing && (
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <Field label={tx('Názov / meno *')} className="sm:col-span-2" placeholder={placeholder} maxLength={160} value={fields.name} onChange={(e) => set({ name: e.target.value })} />
          <TextareaField label={tx('Adresa / sídlo')} className="sm:col-span-2" rows={2} maxLength={300} value={fields.address} onChange={(e) => set({ address: e.target.value })} />
          <Field label={tx('IČO')} maxLength={20} value={fields.ico} onChange={(e) => set({ ico: e.target.value })} />
          <Field label={tx('DIČ')} maxLength={20} value={fields.dic} onChange={(e) => set({ dic: e.target.value })} />
          <label className="flex items-center gap-2 self-end pb-3 text-sm">
            <input type="checkbox" className="size-4" checked={fields.vatPayer} onChange={(e) => set({ vatPayer: e.target.checked, ...(e.target.checked ? {} : { icDph: '' }) })} />{tx('Platiteľ DPH')}</label>
          {fields.vatPayer ? (
            <Field label={tx('IČ DPH')} placeholder={tx('napr. SK2020123456')} maxLength={20} value={fields.icDph} onChange={(e) => set({ icDph: e.target.value })} />
          ) : (
            <p className="self-end pb-3 text-sm text-muted-foreground">{tx('Neplatiteľ DPH nemá IČ DPH.')}</p>
          )}
          <Field label={tx('IBAN (na faktúry)')} placeholder="SK00 0000 0000 0000 0000 0000" maxLength={42} value={fields.iban ?? ''} onChange={(e) => set({ iban: e.target.value })} />
          <Field label={tx('Zápis v registri (na faktúry)')} placeholder={tx('napr. OR OS Bratislava I, odd. Sro, vl. č. 12345/B')} maxLength={200} value={fields.registerNote ?? ''} onChange={(e) => set({ registerNote: e.target.value })} />
          <div className="grid gap-3 sm:col-span-2 sm:grid-cols-3">
            {(['phone', 'email', 'web'] as const).map((key) => (
              <Field
                key={key}
                label={{ phone: tx('Telefón'), email: 'E-mail', web: 'Web' }[key]}
                type={{ phone: 'tel', email: 'email', web: 'url' }[key]}
                placeholder={{ phone: 'napr. +421 900 000 000', email: 'napr. info@firma.sk', web: 'napr. www.firma.sk' }[key]}
                maxLength={100}
                value={contact[key]}
                onChange={(e) => setContact({ ...contact, [key]: e.target.value })}
              />
            ))}
          </div>
          {save.isError && <p className="text-sm text-destructive sm:col-span-2">{tx('Nepodarilo sa uložiť.')}</p>}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" size="sm" disabled={!fields.name.trim() || save.isPending}>{tx('Uložiť')}</Button>
            <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>{tx('Zrušiť')}</Button>
          </div>
        </form>
      )}
    </div>
  )
}
