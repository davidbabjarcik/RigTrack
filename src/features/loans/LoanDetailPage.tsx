import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CollapsibleSection } from '@/components/layout/CollapsibleSection'
import { ArrowLeft, Camera, FileText, Package, PackageCheck, PackageOpen, Pencil, Receipt, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { AddToCalendarButtons, AddToContactsButton } from '@/components/share/ShareButtons'
import { loanCalendarItem } from '@/features/calendar/export'
import { splitContact } from '@/lib/vcard'
import { Button, LinkButton } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { useCases } from '@/features/cases/useCases'
import { useCompany } from '@/features/companies/company-context'
import { damageClient, damageDraft } from '@/features/invoices/damage'
import { usePartners } from '@/features/partners/api'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { PhotoThumb } from '@/features/equipment/PhotoThumb'
import { formatPct } from '@/features/rental/discounts'
import { UnitPicker } from '@/features/equipment/UnitPicker'
import { usePhotoThumbs } from '@/features/equipment/usePhotoThumbs'
import { formatDate, formatDateTime, formatMoney, todayIso } from '@/lib/format'
import { can } from '@/lib/permissions'
import { attachDamagePhotos } from '@/features/attachments/api'
import { deleteLoan, issueLoan, returnLoan } from './api'
import { LoanStatusBadge } from './LoanStatusBadge'
import { describeContent, describeDamage, formatUnits, groupByCase, linePerDay, loanPricing, type LoanDamage } from './model'
import { useLoans } from './useLoans'
import { LoanSignatures } from './LoanSignatures'
import { useAuth } from '@/features/auth/auth-context'
import { memberName, useMembers } from '@/features/companies/useMembers'
import { tx, tf } from '@/lib/i18n'

export function LoanDetailPage() {
  const { id = '' } = useParams()
  const company = useCompany().active!
  const companyId = company.companyId
  const canEdit = can(company, 'loans.edit')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [returning, setReturning] = useState(false)
  const [damage, setDamage] = useState<Record<string, Omit<LoanDamage, 'equipmentId'>>>({})
  // Fotky poškodenia (k servisnému záznamu, ktorý sa pri vrátení otvorí).
  const [photos, setPhotos] = useState<Record<string, File[]>>({})
  const [photoFailed, setPhotoFailed] = useState(0)

  const loans = useLoans(companyId)
  const userId = useAuth().session?.user.id
  const members = useMembers(companyId)
  const cases = useCases(companyId)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const partners = usePartners(companyId)
  const loan = loans.data?.find((candidate) => candidate.id === id)
  const itemOf = (equipmentId: string) => equipment.data?.find((item) => item.id === equipmentId)
  const thumbs = usePhotoThumbs(
    companyId,
    (loan?.items ?? []).map((item) => itemOf(item.equipmentId)?.photoPath ?? ''),
  )

  // Vydanie aj vrátenie menia stav techniky, preto celý strom firmy.
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['company', companyId] })
  const issue = useMutation({ mutationFn: () => issueLoan(id), onSettled: refresh })
  const giveBack = useMutation({
    mutationFn: async () => {
      const damaged = Object.entries(damage)
        .filter(([, entry]) => entry.quantity > 0)
        .map(([equipmentId, entry]) => ({ equipmentId, ...entry }))
      await returnLoan(id, damaged)
      const withPhotos = damaged.map((entry) => ({ equipmentId: entry.equipmentId, files: photos[entry.equipmentId] ?? [] })).filter((entry) => entry.files.length > 0)
      setPhotoFailed(withPhotos.length > 0 ? await attachDamagePhotos(companyId, withPhotos) : 0)
    },
    onSuccess: () => {
      setReturning(false)
      setPhotos({})
    },
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: () => deleteLoan(companyId, id),
    onSuccess: async () => {
      await refresh()
      navigate('/loans', { replace: true })
    },
  })

  const back = (
    <Link to="/loans" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden />{tx('Výpožičky')}</Link>
  )

  if (loans.isPending) return <LoadingBlock />
  if (loans.isError) return <ErrorBlock message={tx('Výpožičku sa nepodarilo načítať.')} onRetry={() => void loans.refetch()} />
  if (!loan) {
    return (
      <>
        {back}
        <ErrorBlock message={tx('Táto výpožička neexistuje alebo k nej nemáte prístup.')} />
      </>
    )
  }

  const today = todayIso()
  const grouped = groupByCase(loan.items)
  const pricing = loanPricing(loan)
  const busy = issue.isPending || giveBack.isPending || remove.isPending
  const setDamageOf = (equipmentId: string, entry: Omit<LoanDamage, 'equipmentId'>) =>
    setDamage((current) => ({ ...current, [equipmentId]: entry }))
  // Faktúra za nevrátené veci: predvyplní celú výpožičku, vrátené sa vo formulári odstránia. Nákupnú cenu vidí len ten, kto spravuje techniku.
  const unreturnedInvoice = () =>
    damageDraft({
      client: damageClient(loan.borrower, partners.data ?? [], { ico: loan.borrowerIco, address: loan.borrowerAddress }),
      items: loan.items.map((item) => {
        const piece = itemOf(item.equipmentId)
        const units = item.unitNumbers.length ? ` (${formatUnits(item.unitNumbers)})` : ''
        return { name: `${piece?.name ?? 'Technika'}${units}`, quantity: item.quantity, price: can(company, 'equipment.edit') ? (piece?.attributes.purchasePrice ?? 0) : 0 }
      }),
      reference: `Výpožička ${formatDate(loan.startsOn)} – ${formatDate(loan.endsOn)}.`,
      today,
    })

  return (
    <>
      {back}
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{loan.borrower}</h1>
          <p className="mt-1 text-muted-foreground">
            {formatDate(loan.startsOn)} – {formatDate(loan.endsOn)}
            {loan.contact && ` · ${loan.contact}`}
          </p>
          <div className="mt-2">
            <LoanStatusBadge loan={loan} today={today} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <AddToCalendarButtons item={loanCalendarItem(loan)} />
            <AddToContactsButton contact={{ name: loan.borrower, ...splitContact(loan.contact), address: loan.borrowerAddress, note: loan.borrowerIco && tf('IČO {0}', loan.borrowerIco) }} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton to={`/loans/${loan.id}/sheet`} variant="outline">
            <FileText className="size-4" aria-hidden />{tx('Listina (PDF)')}</LinkButton>
          {can(company, 'offers.edit') && loan.status !== 'reserved' && (
            <LinkButton to="/invoices/new" state={{ damage: unreturnedInvoice() }} variant="outline">
              <Receipt className="size-4" aria-hidden />{tx('Faktúra za nevrátené veci')}</LinkButton>
          )}
          {canEdit && loan.status === 'reserved' && (
            <LinkButton to={`/loans/${loan.id}/edit`} variant="outline">
              <Pencil className="size-4" aria-hidden />{tx('Upraviť')}</LinkButton>
          )}
          {canEdit && loan.status === 'reserved' && (
            <Button disabled={busy} onClick={() => issue.mutate()}>
              <PackageOpen className="size-4" aria-hidden />
              {issue.isPending ? tx('Vydávam…') : tx('Vydať techniku')}
            </Button>
          )}
          {canEdit && loan.status === 'issued' && !returning && (
            <Button disabled={busy} onClick={() => setReturning(true)}>
              <PackageCheck className="size-4" aria-hidden />{tx('Prijať späť')}</Button>
          )}
          {can(company, 'loans.delete') && loan.status !== 'issued' && (
            <Button
              variant="destructive"
              size="sm"
              disabled={busy}
              onClick={() => {
                if (window.confirm(tf('Naozaj odstrániť výpožičku pre „{0}“?', loan.borrower))) remove.mutate()
              }}
            >
              <Trash2 className="size-4" aria-hidden />{tx('Odstrániť')}</Button>
          )}
        </div>
      </header>

      {photoFailed > 0 && <p role="alert" className="mb-4 text-sm text-destructive">{tf('Výpožička je vrátená, ale {0} fotiek sa nepodarilo uložiť k servisu. Pridajte ich v Servise.', photoFailed)}</p>}
      {(issue.isError || giveBack.isError || remove.isError) && (
        <p role="alert" className="mb-4 text-sm text-destructive">{tx('Zmena sa nepodarila. Obnovte stránku a skúste to znova.')}</p>
      )}

      {returning && (
        <section aria-labelledby="return-heading" className="mb-6 rounded-xl border border-accent/40 bg-accent/10 p-4">
          <h2 id="return-heading" className="font-medium">{tx('Vrátenie techniky')}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{tx('Označte, čo sa vrátilo poškodené. Poškodeným kusom sa otvorí servisný záznam, ostatné sa vrátia medzi dostupnú techniku.')}</p>
          <ul className="mt-3 flex flex-col gap-4">
            {loan.items.map((item) => {
              const name = itemOf(item.equipmentId)?.name ?? tx('Technika')
              const entry = damage[item.equipmentId]
              return (
                <li key={item.equipmentId}>
                  {item.unitNumbers.length > 0 ? (
                    <UnitPicker
                      label={tf('{0} — poškodené kusy', name)}
                      tone="destructive"
                      units={item.unitNumbers}
                      chosen={entry?.units ?? []}
                      onChange={(units) => setDamageOf(item.equipmentId, { units, quantity: units.length })}
                    />
                  ) : item.quantity > 1 ? (
                    <Field
                      label={tf('{0} — poškodených kusov (z {1})', name, item.quantity)}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={item.quantity}
                      step={1}
                      className="sm:w-72"
                      value={entry?.quantity ?? 0}
                      onChange={(e) =>
                        setDamageOf(item.equipmentId, {
                          units: [],
                          quantity: Math.min(Math.max(Math.trunc(Number(e.target.value)) || 0, 0), item.quantity),
                        })
                      }
                    />
                  ) : (
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        className="size-5 accent-(--destructive)"
                        checked={(entry?.quantity ?? 0) > 0}
                        onChange={(e) => setDamageOf(item.equipmentId, { units: [], quantity: e.target.checked ? 1 : 0 })}
                      />
                      <span>{name}{' '}{tx('— poškodené')}</span>
                    </label>
                  )}
                  {(entry?.quantity ?? 0) > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border bg-surface px-3 text-sm font-medium hover:bg-muted">
                        <Camera className="size-4" aria-hidden />
                        {tx('Odfotiť poškodenie')}
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          multiple
                          className="sr-only"
                          onChange={(event) => {
                            const files = [...(event.target.files ?? [])].filter((file) => file.type.startsWith('image/') && file.size <= 20 * 1024 * 1024)
                            setPhotos((current) => ({ ...current, [item.equipmentId]: [...(current[item.equipmentId] ?? []), ...files].slice(0, 10) }))
                            event.target.value = ''
                          }}
                        />
                      </label>
                      {(photos[item.equipmentId]?.length ?? 0) > 0 && (
                        <span className="text-sm text-muted-foreground">
                          {tf('{0} fotiek – pridajú sa k servisnému záznamu', photos[item.equipmentId].length)}{' '}
                          <button type="button" className="text-accent hover:underline" onClick={() => setPhotos((current) => ({ ...current, [item.equipmentId]: [] }))}>{tx('Zrušiť fotky')}</button>
                        </span>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          <div className="mt-4 flex gap-2">
            <Button disabled={busy} onClick={() => giveBack.mutate()}>
              {giveBack.isPending ? 'Zapisujem…' : tx('Potvrdiť vrátenie')}
            </Button>
            <Button variant="ghost" onClick={() => setReturning(false)}>{tx('Zrušiť')}</Button>
          </div>
        </section>
      )}

      <CollapsibleSection id="loan.content" title={<>{tx('Technika (')}{grouped.cases.length + grouped.single.length})</>}>
        <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
          {grouped.cases.map(({ caseId, content }) => (
            <li key={caseId} className="flex items-center gap-3 px-4 py-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Package className="size-5" aria-hidden />
              </span>
              <Link to={`/cases/${caseId}`} className="min-w-0 flex-1 hover:underline">
                <span className="block truncate font-medium">{cases.data?.find((item) => item.id === caseId)?.name ?? 'Case'}</span>
                <span className="block text-xs text-muted-foreground">
                  {describeContent(content, (equipmentId) => itemOf(equipmentId)?.name ?? tx('Technika'))}
                </span>
              </Link>
              {content.some((item) => item.damaged) && (
                <span className="shrink-0 text-sm text-destructive">
                  {content
                    .filter((item) => item.damaged)
                    .map((item) => `${itemOf(item.equipmentId)?.name ?? tx('Technika')}: ${describeDamage(item)}`)
                    .join(', ')}
                </span>
              )}
              <span className="shrink-0 font-medium">{tx('celý case')}</span>
            </li>
          ))}
          {grouped.single.map((item) => {
            const piece = itemOf(item.equipmentId)
            return (
              <li key={item.equipmentId} className="flex items-center gap-3 px-4 py-3">
                <PhotoThumb url={thumbs[piece?.photoPath ?? '']} />
                <Link to={`/equipment/${item.equipmentId}`} className="min-w-0 flex-1 hover:underline">
                  <span className="block truncate font-medium">{piece?.name ?? tx('Technika')}</span>
                  {(piece?.inventoryNumber || item.unitNumbers.length > 0) && (
                    <span className="block truncate text-sm text-muted-foreground">
                      {[item.unitNumbers.length > 0 && tf('kusy {0}', formatUnits(item.unitNumbers)), piece?.inventoryNumber && tf('inv. č. {0}', piece.inventoryNumber)]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  )}
                </Link>
                {item.damaged && <span className="shrink-0 text-sm text-destructive">{describeDamage(item)}</span>}
                <span className="shrink-0 text-right font-medium">
                  {item.quantity}{' '}{tx('ks')}{item.unitPrice !== null && (
                    <span className="block text-sm font-normal text-muted-foreground tabular-nums">{formatMoney(linePerDay(item), 'EUR')}{tx('/deň')}</span>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      </CollapsibleSection>

      <dl className="mb-6 divide-y overflow-hidden rounded-xl border bg-surface">
        {([
          [tx('IČO'), loan.borrowerIco],
          ['Adresa', loan.borrowerAddress],
          [
            'Cena',
            pricing.priced &&
              `${formatMoney(pricing.total, 'EUR')} (${pricing.days} ${pricing.days === 1 ? tx('deň') : pricing.days < 5 ? tx('dni') : tx('dní')}${
                loan.price !== null ? tx(', dohodnutá') : pricing.discount > 0 ? tf(', zľava {0}', formatPct(pricing.discountPct)) : ''
              })`,
          ],
          ['Kaucia', loan.deposit !== null && formatMoney(loan.deposit, 'EUR')],
          [tx('Vydané'), loan.issuedAt && formatDateTime(loan.issuedAt)],
          [tx('Vrátené'), loan.returnedAt && formatDateTime(loan.returnedAt)],
        ] as [string, string | false | null][])
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-right font-medium break-words">{value}</dd>
            </div>
          ))}
      </dl>

      {loan.note && <p className="rounded-xl border bg-surface p-4 whitespace-pre-wrap">{loan.note}</p>}

      <LoanSignatures companyId={companyId} loan={loan} myName={(userId && memberName(members.data, userId)) || ''} canEdit={canEdit} />
    </>
  )
}
