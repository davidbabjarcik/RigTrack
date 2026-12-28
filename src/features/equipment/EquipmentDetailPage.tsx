import { EquipmentPrintStatus } from '@/features/print/EquipmentPrintStatus'
import { PaybackLine } from './PaybackLine'
import { LicensesSection } from '@/features/licenses/LicensesPage'
import { FirmwareSummary } from '@/features/firmware/FirmwareSummary'
import { EquipmentFaultNotice } from '@/features/requests/EventFaults'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Copy, Pencil, QrCode, SlidersHorizontal, Trash2, Wrench } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useCapsules } from '@/features/capsules/api'
import { caseTitle } from '@/features/cases/model'
import { EquipmentMaintenance } from '@/features/maintenance/EquipmentMaintenance'
import { GroupDmx } from './GroupDmx'
import { describePorts } from './dmxNode'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { Button, LinkButton } from '@/components/ui/button'
import { useCases } from '@/features/cases/useCases'
import { useCompany } from '@/features/companies/company-context'
import { PurchaseHistory } from '@/features/orders/PurchaseHistory'
import { EquipmentServiceHistory } from '@/features/service/EquipmentServiceHistory'
import { formatUnits, piecesInService, unitsInService } from '@/features/service/model'
import { useServiceRecords } from '@/features/service/useServiceRecords'
import { UnitsOverview } from '@/features/usage/UnitsOverview'
import { UsageHistory } from '@/features/usage/UsageHistory'
import { formatDate, formatMoney, todayIso } from '@/lib/format'
import { can } from '@/lib/permissions'
import { deleteEquipment, equipmentKeys, fetchEquipment, fetchEquipmentList } from './api'
import { EquipmentPhoto } from './EquipmentPhoto'
import { ItemHistory } from './ItemHistory'
import { OwnerLink } from '@/features/staff/OwnerLink'
import { useOwnerNote } from '@/features/staff/useOwnerNote'
import { AmpPresetsInfo } from './AmpPresetsInfo'
import { ResponsibleFor } from '@/features/responsibilities/ResponsibleFor'
import { EquipmentLinks } from './PurchaseLinksFields'
import { capsuleLabel, transmitterLabel, wirelessTransmitters, CAPTURE_MATCH_LABELS, hoursSinceLamp, describeAttributes, describeUnitIds, groupSplitEquipment, isSimpleKind, KIND_LABELS, needsRestock, serviceState, unitIdsOf } from './model'
import { LightDmxSection } from './DmxChannelTable'
import { needsDmx } from './dmxChannels'
import { OperatingHours } from './OperatingHours'
import { QuantityStepper } from './QuantityStepper'
import { StatusBadge } from './StatusBadge'
import { useEquipmentLookups } from './useEquipmentLookups'
import { equipmentValue } from './value'
import { ItemCodes } from '@/features/scan/ItemCodes'
import { tx, tf, useT } from '@/lib/i18n'
import { ampsText, compatibleAmps, findCatalogEntry, thomannUrl, useCatalog } from './catalog'

export function EquipmentDetailPage() {
  const { id = '' } = useParams()
  const company = useCompany().active!
  const capsules = useCapsules(company.companyId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { categories, locations } = useEquipmentLookups(company.companyId)
  const cases = useCases(company.companyId)
  const serviceRecords = useServiceRecords(company.companyId)
  const item = useQuery({
    queryKey: equipmentKeys.detail(company.companyId, id),
    queryFn: () => fetchEquipment(company.companyId, id),
  })
  const ownerNote = useOwnerNote(company.companyId, item.data?.ownerStaffId)
  // QR kusu (?unit=7): ak kus medzitým presunuli do inej časti (iný case), otvorí sa tá.
  const [params] = useSearchParams()
  const [dmxOpen, setDmxOpen] = useState(false)
  const catalog = useCatalog()
  const t = useT()
  const unit = Number(params.get('unit')) || null
  const list = useQuery({ queryKey: equipmentKeys.list(company.companyId), queryFn: () => fetchEquipmentList(company.companyId), enabled: unit !== null })

  const remove = useMutation({
    mutationFn: () => deleteEquipment(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: equipmentKeys.list(company.companyId) })
      navigate('/equipment', { replace: true })
    },
  })

  const back = (
    <Link to="/equipment" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" aria-hidden />{tx('Technika')}</Link>
  )

  if (item.isPending) return <LoadingBlock />
  if (item.isError) return <ErrorBlock message={tx('Techniku sa nepodarilo načítať.')} onRetry={() => void item.refetch()} />
  if (!item.data) {
    return (
      <>
        {back}
        <ErrorBlock message={tx('Táto technika neexistuje alebo k nej nemáte prístup.')} />
      </>
    )
  }

  const equipment = item.data
  const focusUnit = unit !== null && equipment.trackUnits && unitIdsOf(equipment).includes(unit) ? unit : null
  if (unit !== null && equipment.trackUnits && !unitIdsOf(equipment).includes(unit) && list.data) {
    const group = groupSplitEquipment(list.data).find((candidate) => candidate.items.some((part) => part.id === equipment.id))
    const holder = group?.items.find((part) => part.trackUnits && unitIdsOf(part).includes(unit))
    if (holder) return <Navigate to={`/equipment/${holder.id}?unit=${unit}`} replace />
  }
  const inCase = cases.data?.find((c) => c.id === equipment.caseId)
  const inService = piecesInService(serviceRecords.data ?? []).get(equipment.id) ?? 0
  const unitsOut = unitsInService(serviceRecords.data ?? []).get(equipment.id) ?? []
  const service = serviceState(equipment, todayIso())
  const serviceText: ReactNode =
    service.state === 'none' ? undefined : service.state === 'unknown' ? (
      tf('každých {0} mes. · servis ešte nie je zapísaný', equipment.serviceIntervalMonths)
    ) : (
      <span className={service.state === 'overdue' ? 'text-destructive' : service.state === 'soon' ? 'text-accent' : undefined}>
        {formatDate(service.dueOn)}
        {service.state === 'overdue' && tx(' · po termíne')}
        {service.state === 'soon' && tx(' · do 30 dní')}
      </span>
    )
  // Káble a spotrebný materiál sa neservisujú a nemajú sieť.
  const simple = isSimpleKind(equipment.kind, categories.find((c) => c.id === equipment.categoryId)?.name ?? '')
  // Nákupná cena a hodnota len pre tých, čo techniku spravujú.
  const value = can(company, 'equipment.edit') ? equipmentValue(equipment) : null
  // Zosilňovače, ktoré box poháňajú (z databáze techniky – napr. L-Acoustics len vlastné).
  const amps = compatibleAmps(findCatalogEntry(catalog.data ?? [], equipment.kind, equipment.manufacturer, equipment.model))
  const rows: [string, ReactNode][] = [
    ['Druh', [tx(KIND_LABELS[equipment.kind]), ...describeAttributes(equipment)].join(' · ')],
    [
      tx('Predaná'),
      equipment.status === 'sold'
        ? [
            equipment.attributes.soldOn && formatDate(equipment.attributes.soldOn),
            equipment.attributes.soldTo,
            // Suma predaja len pre toho, kto spravuje techniku (ako hodnota techniky).
            can(company, 'equipment.edit') && equipment.attributes.soldPrice !== undefined && formatMoney(equipment.attributes.soldPrice, 'EUR'),
          ]
            .filter(Boolean)
            .join(' · ') || tx('áno')
        : undefined,
    ],
    [tx('Vlastník'), equipment.ownerStaffId ? <OwnerLink key="owner" companyId={company.companyId} staffId={equipment.ownerStaffId} /> : undefined],
    [tx('Kategória'), categories.find((c) => c.id === equipment.categoryId)?.name],
    [tx('Prijímač'), equipment.attributes.wirelessRx],
    [tx('Vysielače'), wirelessTransmitters(equipment.attributes).map(transmitterLabel).join(', ') || undefined],
    [
      'Kapsule',
      equipment.attributes.capsuleIds?.length
        ? equipment.attributes.capsuleIds
            .map((id) => capsules.data?.find((capsule) => capsule.id === id))
            .filter((capsule) => capsule !== undefined)
            .map(capsuleLabel)
            .join(', ') || undefined
        : undefined,
    ],
    [tx('Príkon'), equipment.attributes.powerW !== undefined && `${equipment.attributes.powerW} W`],
    [
      tx('DMX módy'),
      equipment.attributes.dmxModes?.length ? (
        <a key="dmx-modes" href="#dmx-mody" className="hover:underline">
          {equipment.attributes.dmxModes.map((mode) => `${mode.name} ${mode.channels} ch`).join(', ')}
        </a>
      ) : undefined,
    ],
    [tx('Kópia čoho'), equipment.cloneOf],
    [
      tx('Sedí s Capture'),
      equipment.captureMatch && (
        <span key="capture" className={equipment.captureMatch === 'no' ? 'text-destructive' : equipment.captureMatch === 'partial' ? 'text-accent' : undefined}>
          {tx(CAPTURE_MATCH_LABELS[equipment.captureMatch])}
          {equipment.captureNote && <span className="block text-sm font-normal text-muted-foreground">{equipment.captureNote}</span>}
        </span>
      ),
    ],
    ['Umiestnenie', locations.find((l) => l.id === equipment.locationId)?.name],
    [
      'Case',
      inCase && (
        <Link to={`/cases/${inCase.id}`} className="text-accent hover:underline">
          {caseTitle(inCase)}
        </Link>
      ),
    ],
    [tx('Výstupy nodu'), equipment.attributes.nodePorts?.length ? describePorts(equipment.attributes.nodePorts) : undefined],
    ['Obal', !equipment.caseId && equipment.attributes.inCover ? equipment.attributes.coverNote || tx('vlastný obal') : undefined],
    focusUnit !== null ? [
      'Kus',
      <span key="unit">
        #{focusUnit}
        <span className="text-sm font-normal text-muted-foreground">{' '}{tx('· v tejto časti spolu')}{' '}{equipment.quantity}{' '}{tx('ks')}</span>
      </span>,
    ] : [
      tx('Počet kusov'),
      <span key="quantity" className="inline-flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
        {needsRestock(equipment) && <span className="text-sm font-normal text-destructive">{tx('treba dokúpiť')}</span>}
        <QuantityStepper
          companyId={company.companyId}
          equipmentId={equipment.id}
          quantity={equipment.quantity}
          canEdit={can(company, 'equipment.edit')}
        />
      </span>,
    ],
    [
      'V servise',
      inService > 0 ? [unitsOut.length > 0 && tf('kus {0}', formatUnits(unitsOut)), tf('{0} z {1} ks', inService, equipment.quantity)].filter(Boolean).join(' · ') : undefined,
    ],
    ['Evidencia', focusUnit !== null ? undefined : equipment.quantity > 1 ? (equipment.trackUnits ? tf('po kusoch ({0})', describeUnitIds(unitIdsOf(equipment))) : tx('len počet kusov')) : undefined],
    [tx('Cena prenájmu'), equipment.rentalPrice !== null ? tf('{0} za kus a deň', formatMoney(equipment.rentalPrice, 'EUR')) : undefined],
    [tx('Upozorniť pri počte'), equipment.minQuantity !== null ? tf('{0} ks a menej', equipment.minQuantity) : undefined],
    [tx('Výrobca'), equipment.manufacturer],
    ['Model', equipment.model],
    [tf('Zosilňovače (len {0})', equipment.manufacturer), amps.length > 0 ? ampsText(amps, t) : undefined],
    [tx('Sériové číslo'), equipment.serialNumber],
    [tx('Inventárne číslo'), equipment.inventoryNumber],
    [
      'Thomann',
      equipment.attributes.thomannCode && (
        <a href={thomannUrl(equipment.attributes.thomannCode)} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
          {equipment.attributes.thomannCode} ↗
        </a>
      ),
    ],
    ['MAC adresa', equipment.macAddress],
    ['IP adresa', equipment.ipAddress && (equipment.attributes.ipPrefix ? `${equipment.ipAddress}/${equipment.attributes.ipPrefix}` : equipment.ipAddress)],
    [
      equipment.attributes.lightSource === 'halogen' ? tx('Žiarovka menená') : tx('Výbojka menená'),
      equipment.attributes.lampChangedOn &&
        [formatDate(equipment.attributes.lampChangedOn), hoursSinceLamp(equipment) !== null && tf('odvtedy {0} h', hoursSinceLamp(equipment))].filter(Boolean).join(' · '),
    ],
    [tx('Kúpené'), equipment.purchasedOn && formatDate(equipment.purchasedOn)],
    [
      tx('Kúpené po kusoch'),
      (() => {
        // Kus: dátum nákupu a odkiaľ je kúpený („#1 14. 2. 2025 (Thomann)“).
        const purchases = equipment.unitPurchases ?? {}
        const info = equipment.unitInfo ?? {}
        const units = [...new Set([...Object.keys(purchases), ...Object.keys(info).filter((unit) => info[unit]?.from)])].sort((a, b) => Number(a) - Number(b))
        return (
          units.length > 0 &&
          units
            .map((unit) => [`#${unit}`, purchases[unit] && formatDate(purchases[unit]), info[unit]?.from && `(${info[unit].from})`].filter(Boolean).join(' '))
            .join(' · ')
        )
      })(),
    ],
    [
      tx('Nákupná cena'),
      value !== null &&
        tf('{0} za kus{1}', formatMoney(equipment.attributes.purchasePrice!, 'EUR'), equipment.quantity > 1 ? tf(' · spolu {0}', formatMoney(value, 'EUR')) : ''),
    ],
    // Návratnosť: odhad zárobku podľa cenníka oproti nákupnej cene (len pre toho, kto vidí ceny).
    [tx('Návratnosť'), value !== null && value > 0 && <PaybackLine key="payback" companyId={company.companyId} equipment={equipment} />],
    [tx('Posledný servis'), equipment.lastServiceOn && formatDate(equipment.lastServiceOn)],
    [tx('Ďalší servis'), serviceText],
    [tx('Naposledy upravené'), new Date(equipment.updatedAt).toLocaleString('sk-SK', { dateStyle: 'medium', timeStyle: 'short' })],
  ]

  return (
    <>
      {back}
      {focusUnit !== null && (
        <p role="status" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
          <span>{tx('Zobrazujete')}{' '}<strong>{tx('kus #')}{focusUnit}</strong>
            {equipment.quantity > 1 && tf(' – v tejto časti sú {0} ks ({1}), napr. spolu v jednom case', equipment.quantity, unitIdsOf(equipment).map((value) => `#${value}`).join(', '))}.
          </span>
          <Link to={`/equipment/${equipment.id}`} className="font-medium text-accent hover:underline">{tx('Zobraziť celú časť')}</Link>
        </p>
      )}
      <EquipmentFaultNotice company={company} equipmentId={equipment.id} />
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-words">
            {equipment.name}
            {unit !== null && unitIdsOf(equipment).includes(unit) && <span className="ml-2 text-accent">#{unit}</span>}
          </h1>
          <div className="mt-2">
            <StatusBadge status={equipment.status} />
          </div>
          <ResponsibleFor companyId={company.companyId} caseId={equipment.caseId} kinds={[equipment.kind]} className="mt-2" />
          <EquipmentPrintStatus companyId={company.companyId} equipmentId={equipment.id} />
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton to={`/service/requests/new?equipment=${equipment.id}`} variant="outline" size="sm">
            <Wrench className="size-4" aria-hidden />{tx('Nahlásiť poruchu')}</LinkButton>
          <LinkButton to={`/qr/equipment?ids=${equipment.id}`} variant="outline" size="sm">
            <QrCode className="size-4" aria-hidden />{tx('QR štítok')}</LinkButton>
          {can(company, 'equipment.edit') && (
            <LinkButton to={`/equipment/${equipment.id}/edit`} variant="outline" size="sm">
              <Pencil className="size-4" aria-hidden />{tx('Upraviť')}</LinkButton>
          )}
          {/* DMX adresy kusov (linka, adresa, mód) – len tu a pri „DMX všetkým“, nie vo formulári. */}
          {can(company, 'equipment.edit') && (equipment.kind === 'light' || Boolean(equipment.attributes.dmxModes?.length)) && !equipment.attributes.lightType?.startsWith('acc_') && (
            <Button variant="outline" size="sm" onClick={() => setDmxOpen(!dmxOpen)}>
              <SlidersHorizontal className="size-4" aria-hidden />{tx('DMX adresy')}</Button>
          )}
          {can(company, 'equipment.edit') && (
            <LinkButton to={`/equipment/new?copy=${equipment.id}`} variant="outline" size="sm">
              <Copy className="size-4" aria-hidden />{tx('Duplikovať')}</LinkButton>
          )}
          {can(company, 'equipment.delete') && (
            <Button
              variant="destructive"
              size="sm"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(tf('Presunúť „{0}“ do koša? Admin ju odtiaľ 30 dní vie obnoviť.', equipment.name) + ownerNote)) remove.mutate()
              }}
            >
              <Trash2 className="size-4" aria-hidden />{tx('Odstrániť')}</Button>
          )}
        </div>
      </header>
      {dmxOpen && (
        <div className="mb-6">
          <GroupDmx companyId={company.companyId} parts={[equipment]} caseName={(caseId) => { const box = cases.data?.find((c) => c.id === caseId); return box ? caseTitle(box) : '' }} open onOpen={() => {}} onClose={() => setDmxOpen(false)} />
        </div>
      )}

      {remove.isError && (
        <p role="alert" className="mb-4 text-sm text-destructive">{tx('Techniku sa nepodarilo odstrániť.')}</p>
      )}

      <EquipmentPhoto
        companyId={company.companyId}
        equipmentId={equipment.id}
        name={equipment.name}
        photoPath={equipment.photoPath}
        canEdit={can(company, 'equipment.edit')}
      />

      {/* Prázdne údaje sa neukazujú – kábel tak nemá MAC, IP ani servis, reprák DMX módy. */}
      <dl className="divide-y overflow-hidden rounded-xl border bg-surface">
        {rows
          .filter(([label, value]) => (value !== undefined && value !== null && value !== '' && value !== false) || label === 'Počet kusov' || label === 'Kus')
          .map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-right font-medium break-words">{value}</dd>
            </div>
          ))}
      </dl>

      <div className="mt-6 empty:hidden">
        <FirmwareSummary companyId={company.companyId} item={equipment} />
      </div>
      {/* Programy nainštalované na tomto počítači. */}
      <div className="mt-6 empty:hidden">
        <LicensesSection equipmentId={equipment.id} />
      </div>
      <div id="dmx-mody" className="mt-6 scroll-mt-20 empty:hidden">
        <LightDmxSection
          attributes={equipment.attributes}
          editTo={can(company, 'equipment.edit') && needsDmx(equipment) ? `/equipment/${equipment.id}/edit` : undefined}
        />
      </div>

      {(equipment.links?.length ?? 0) > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">{tx('Odkazy')}</h2>
          <div className="rounded-xl border bg-surface p-4">
            <EquipmentLinks links={equipment.links ?? []} />
          </div>
        </section>
      )}

      {equipment.trackUnits && equipment.quantity > 1 && <UnitsOverview companyId={company.companyId} equipment={equipment} showInvoices={can(company, 'orders.view')} only={focusUnit} />}

      <ItemCodes companyId={company.companyId} canEdit={can(company, 'equipment.edit')} target={{ equipment, unit: focusUnit }} />
      <AmpPresetsInfo companyId={company.companyId} equipment={equipment} />
      {!simple && <OperatingHours companyId={company.companyId} equipment={equipment} canEdit={can(company, 'equipment.edit')} only={focusUnit} />}
      <EquipmentMaintenance companyId={company.companyId} items={[equipment]} only={focusUnit} />

      {!simple && <EquipmentServiceHistory companyId={company.companyId} equipmentId={equipment.id} canEdit={can(company, 'service.edit')} />}

      <UsageHistory companyId={company.companyId} equipmentIds={[equipment.id]} />

      <ItemHistory companyId={company.companyId} equipmentId={equipment.id} withChanges={can(company, 'audit.view')} />

      {can(company, 'orders.view') && <PurchaseHistory companyId={company.companyId} equipmentId={equipment.id} />}

      {equipment.note && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">{tx('Poznámka')}</h2>
          <p className="rounded-xl border bg-surface p-4 whitespace-pre-wrap">{equipment.note}</p>
        </section>
      )}
    </>
  )
}
