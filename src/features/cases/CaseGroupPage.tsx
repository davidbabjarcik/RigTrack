import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Camera, ChevronRight, ClipboardCheck, Copy, FileText, Pencil, QrCode, Tag } from 'lucide-react'
import { useRef, useState } from 'react'
import { usePastedImage } from '@/lib/usePastedImage'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { Button, LinkButton } from '@/components/ui/button'
import { useCompany } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { PhotoThumb } from '@/features/equipment/PhotoThumb'
import { usePhotoThumbs } from '@/features/equipment/usePhotoThumbs'
import { useCheckLevels } from '@/features/checks/levels'
import { formatDate } from '@/lib/format'
import { can } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { addCaseCheck, caseKeys, duplicateCase, setCaseGroupPhoto } from './api'
import { caseNumber, formatDimensions, groupCases, kindLabel, kindWord, needsCheck, type Case } from './model'
import { SetAccessories } from './SetAccessories'
import { useCases } from './useCases'
import { tx, tf } from '@/lib/i18n'

const ROLE_ORDER: Record<string, number> = { main: 0, secondary: 1, '': 2 }

/**
 * Prehľad sady rovnakých cases (napr. 8× Beam 7R Case): čo je v ktorom, kontrola, úprava všetkých naraz,
 * QR štítky všetkých, ďalší kus sady a „skontrolované“ pre všetky naraz.
 */
export function CaseGroupPage() {
  const company = useCompany().active!
  const companyId = company.companyId
  const canEdit = can(company, 'cases.edit')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [params] = useSearchParams()
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean)
  const cases = useCases(companyId)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const checkDays = useCheckLevels(companyId).days
  const [now] = useState(() => Date.now())
  const group = groupCases((cases.data ?? []).filter((item) => ids.includes(item.id)))[0]
  const members: Case[] = group?.items ?? []
  const first = members[0]
  const photoOf = (item: Case) => item.photoPath || (equipment.data ?? []).find((part) => part.caseId === item.id && part.photoPath)?.photoPath || ''
  const thumbs = usePhotoThumbs(companyId, first ? [photoOf(first)].filter(Boolean) : [])

  // Jedna fotka pre všetky cases sady: klik na fotku alebo Ctrl+V so skopírovaným obrázkom.
  const fileInput = useRef<HTMLInputElement>(null)
  const photo = useMutation({
    mutationFn: (file: File) => setCaseGroupPhoto(companyId, members.map((item) => item.id), file),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['company', companyId] }),
  })
  usePastedImage(canEdit && members.length > 0 && !photo.isPending, (file) => photo.mutate(file))

  const checkAll = useMutation({
    mutationFn: async () => {
      for (const item of members) await addCaseCheck(companyId, item.id, '')
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: caseKeys.list(companyId) }),
  })
  const duplicate = useMutation({
    mutationFn: () => duplicateCase(companyId, members[members.length - 1], cases.data ?? []),
    onSuccess: async (newId) => {
      await queryClient.invalidateQueries({ queryKey: caseKeys.list(companyId) })
      navigate(`/cases/group?ids=${[...ids, newId].join(',')}`, { replace: true })
    },
  })

  // Odkazy na tlač sa sem vrátia tlačidlom Späť.
  const backHere = encodeURIComponent(`/cases/group?ids=${ids.join(',')}`)
  const back = (
    <Link to="/cases" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden />{tx('Cases a racks')}</Link>
  )
  if (cases.isPending || equipment.isPending) return <LoadingBlock />
  if (cases.isError) return <ErrorBlock message={tx('Cases sa nepodarilo načítať.')} onRetry={() => void cases.refetch()} />
  if (!first) {
    return (
      <>
        {back}
        <ErrorBlock message={tx('Táto sada neexistuje alebo k nej nemáte prístup.')} />
      </>
    )
  }

  const contents = (caseId: string) => (equipment.data ?? []).filter((part) => part.caseId === caseId)
  const total = members.reduce((sum, item) => sum + contents(item.id).reduce((pieces, part) => pieces + part.quantity, 0), 0)
  const due = members.filter((item) => needsCheck(item, now, checkDays)).length
  const allIds = members.map((item) => item.id).join(',')

  return (
    <>
      {back}
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {canEdit ? (
            <button
              type="button"
              className="group relative shrink-0 rounded-lg"
              title={tx('Zmeniť fotku všetkým cases sady (alebo vložte obrázok cez Ctrl+V)')}
              aria-label={tx('Zmeniť fotku všetkým cases sady')}
              disabled={photo.isPending}
              onClick={() => fileInput.current?.click()}
            >
              <PhotoThumb url={thumbs[photoOf(first)]} />
              <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full border bg-surface text-muted-foreground group-hover:text-foreground">
                <Camera className="size-3.5" aria-hidden />
              </span>
            </button>
          ) : (
            <PhotoThumb url={thumbs[photoOf(first)]} />
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) photo.mutate(file)
            }}
          />
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight break-words">{group.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {[`${members.length}× ${tx(kindWord(first.kind))}`, first.kind === 'rack' && tx(kindLabel(first)), formatDimensions(first), tf('{0} ks techniky', total), due > 0 && tf('na kontrolu {0}', due)]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <LinkButton to={`/cases/${first.id}/edit?group=${allIds}`} variant="outline" size="sm">
              <Pencil className="size-4" aria-hidden />{tx('Upraviť všetky naraz')}</LinkButton>
          )}
          <LinkButton to={`/qr/cases?ids=${allIds}&back=${backHere}`} variant="outline" size="sm">
            <QrCode className="size-4" aria-hidden />{tx('QR štítky všetkých (')}{members.length})
          </LinkButton>
          {/* Obsahy a štítky všetkých cases sady naraz – jedno PDF / tlač, alebo do tlačovej fronty. */}
          <LinkButton to={`/print/batch?contents=${allIds}&back=${backHere}`} variant="outline" size="sm">
            <FileText className="size-4" aria-hidden />{tx('Obsahy všetkých (')}{members.length})
          </LinkButton>
          <LinkButton to={`/print/batch?labels=${allIds}&back=${backHere}`} variant="outline" size="sm">
            <Tag className="size-4" aria-hidden />{tx('Štítky všetkých (')}{members.length})
          </LinkButton>

          {canEdit && (
            <Button variant="outline" size="sm" disabled={checkAll.isPending} onClick={() => window.confirm(tf('Označiť všetkých {0} ako skontrolované teraz?', members.length)) && checkAll.mutate()}>
              <ClipboardCheck className="size-4" aria-hidden />
              {checkAll.isPending ? tx('Ukladám…') : tx('Skontrolované všetky')}
            </Button>
          )}
          <SetAccessories companyId={companyId} members={members} equipment={equipment.data ?? []} canEdit={canEdit} />
        </div>
      </header>
      {checkAll.isError && <p className="mb-4 text-sm text-destructive">{tx('Kontrolu sa nepodarilo uložiť pri všetkých.')}</p>}

      <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
        {members.map((item) => {
          const inside = contents(item.id)
          const late = needsCheck(item, now, checkDays)
          return (
            <li key={item.id}>
              <Link to={`/cases/${item.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-muted">
                <span className="w-14 shrink-0 text-lg font-semibold">#{caseNumber(item) || '?'}</span>
                <span className="min-w-0 flex-1">
                  {/* Hlavný prvok štítku tučne, vedľajší normálne, ostatné menšie a sivé. */}
                  <span className="block truncate">
                    {inside.length === 0 ? (
                      <span className="font-medium">{tx('prázdny')}</span>
                    ) : (
                      [...inside]
                        .sort((a, b) => ROLE_ORDER[a.labelRole ?? ''] - ROLE_ORDER[b.labelRole ?? ''])
                        .map((part, index) => (
                          <span key={part.id} className={part.labelRole === 'main' ? 'font-semibold' : part.labelRole === 'secondary' ? 'font-medium' : 'text-sm text-muted-foreground'}>
                            {index > 0 && ', '}
                            {part.name}
                            {part.trackUnits && part.unitIds.length > 0 ? ` ${part.unitIds.map((unit) => `#${unit}`).join(', ')}` : part.quantity > 1 ? ` ${part.quantity}×` : ''}
                          </span>
                        ))
                    )}
                  </span>
                  <span className={cn('block truncate text-sm', late ? 'text-accent' : 'text-muted-foreground')}>
                    {item.lastCheck ? tf('Kontrola {0} · {1}', formatDate(item.lastCheck.checkedAt.slice(0, 10)), item.lastCheck.checkedByName || tx('neznámy')) : tx('Zatiaľ nekontrolované')}
                    {late && tx(' · treba skontrolovať')}
                  </span>
                </span>
                {inside.length === 0 && <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">{tx('prázdny')}</span>}
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          )
        })}
        {/* Ďalší case do sady – sivý riadok pod posledným. */}
        {canEdit && (
          <li>
            <button
              type="button"
              disabled={duplicate.isPending}
              onClick={() => duplicate.mutate()}
              className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Copy className="size-4" aria-hidden />
              {duplicate.isPending ? tx('Pridávam…') : tf('Pridať ďalší do sady (#{0})', members.length + 1)}
            </button>
          </li>
        )}
      </ul>
    </>
  )
}
