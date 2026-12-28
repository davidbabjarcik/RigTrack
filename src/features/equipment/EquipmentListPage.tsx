import { LicensesSection } from '@/features/licenses/LicensesPage'
import { useQuery } from '@tanstack/react-query'
import { Barcode, CalendarRange, ChevronDown, ChevronRight, Cpu, ListChecks, Plus, Presentation, Search, TriangleAlert } from 'lucide-react'
import { openEventFaults, useServiceRequests } from '@/features/requests/api'
import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { ScanButton } from '@/features/scan/ScanButton'
import { LinkButton } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { useCases } from '@/features/cases/useCases'
import { caseTitle } from '@/features/cases/model'
import { useCompany } from '@/features/companies/company-context'
import { formatUnits, piecesInService, unitsInService } from '@/features/service/model'
import { useServiceRecords } from '@/features/service/useServiceRecords'
import { todayIso } from '@/lib/format'
import { can } from '@/lib/permissions'
import { useLinkedFilter } from '@/lib/useLinkedFilter'
import { equipmentKeys, fetchEquipmentList } from './api'
import {
  advancedFilterCount,
  describeAttributes,
  EQUIPMENT_LINK_KEYS,
  equipmentFilterFromLink,
  equipmentGroupLabel,
  formatNumber,
  isGone,
  NO_EQUIPMENT_FILTER,
  makersText,
  EQUIPMENT_STATUSES,
  cableBaseName,
  filterEquipment,
  groupSplitEquipment,
  hoursState,
  needsRestock,
  NO_CASE,
  LICENSES,
  serviceState,
  STATUS_LABELS,
  type Equipment,
  type EquipmentFilter,
} from './model'
import { useLinkedEquipment } from '@/features/links/api'
import { filterLinkedEquipment } from '@/features/links/filter'
import { LinkedEquipmentList } from '@/features/links/LinkedEquipmentList'
import { useCheckLevels } from '@/features/checks/levels'
import { AdvancedFilter } from './AdvancedFilter'
import { BulkEditBar } from './BulkEditBar'
import { colorOf, COLOR_CLASSES } from './categoryColors'
import { PhotoThumb } from './PhotoThumb'
import { StatusBadge } from './StatusBadge'
import { useStaff } from '@/features/staff/useStaff'
import { useEquipmentLookups } from './useEquipmentLookups'
import { usePhotoThumbs } from './usePhotoThumbs'
import { useKindColors } from './kindColors'
import { useUserPrefs } from '@/features/settings/userPrefs'
import { tx, tf } from '@/lib/i18n'

const FILTER_KEY = 'rigtrack.equipment.filter'
// ?it=licenses v adrese ostáva – je to stála adresa podkategórie Programy a licencie.
const CONSUMED_KEYS = EQUIPMENT_LINK_KEYS.filter((key) => key !== 'it')

/** Filter ostane aj po návrate z detailu (len v tejto karte prehliadača). */
function savedFilter(): EquipmentFilter {
  try {
    const saved = sessionStorage.getItem(FILTER_KEY)
    return saved ? { ...NO_EQUIPMENT_FILTER, ...(JSON.parse(saved) as EquipmentFilter) } : NO_EQUIPMENT_FILTER
  } catch {
    return NO_EQUIPMENT_FILTER
  }
}

export function EquipmentListPage() {
  const company = useCompany().active!
  const canWrite = can(company, 'equipment.edit')
  // Čo na akciách nešlo a čaká na kontrolu na sklade.
  const faults = openEventFaults(useServiceRequests(company.companyId).data ?? []).length
  // Odkaz môže filter nastaviť: ?kind=cable (prehľad), ?case=none (cases), ?q= (Moje zodpovednosti)…
  const { filter, setFilter, params } = useLinkedFilter(equipmentFilterFromLink, savedFilter, CONSUMED_KEYS)
  useEffect(() => {
    try {
      sessionStorage.setItem(FILTER_KEY, JSON.stringify(filter))
    } catch {
      // Bez úložiska sa filter len nezapamätá.
    }
  }, [filter])
  const cases = useCases(company.companyId)
  const caseLabel = (caseId: string) => {
    const box = cases.data?.find((item) => item.id === caseId)
    return box ? caseTitle(box) : ''
  }
  const { categories, locations } = useEquipmentLookups(company.companyId)
  const list = useQuery({
    queryKey: equipmentKeys.list(company.companyId),
    queryFn: () => fetchEquipmentList(company.companyId),
  })

  const set = (patch: Partial<EquipmentFilter>) => setFilter((current) => ({ ...current, ...patch }))
  const licensesOnly = filter.kind === 'it' && filter.itType === LICENSES
  const showLicenses = !filter.status && ((filter.kind === 'it' && (!filter.itType || licensesOnly)) || (!filter.kind && filter.search.trim() !== ''))
  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name
  const staff = useStaff(company.companyId)
  const ownerName = (id: string | null | undefined) => (id ? staff.people.find((person) => person.staffId === id)?.name : undefined)
  const today = todayIso()
  const checkDays = useCheckLevels(company.companyId).days
  const serviceRecords = useServiceRecords(company.companyId).data ?? []
  const inService = piecesInService(serviceRecords)
  const unitsOut = unitsInService(serviceRecords)
  const all = list.data ?? []
  const kindColors = useKindColors(company.companyId).data ?? {}
  const linked = useLinkedEquipment(company.companyId).data ?? []
  const linkedCompanies = [...new Map(linked.map((item) => [item.companyId, { id: item.companyId, name: item.companyName }])).values()]
  const linkedVisible = filterLinkedEquipment(linked, filter)
  // Pri výbere jednej prepojenej firmy sa naša technika neukazuje.
  const ownHidden = Boolean(filter.company && filter.company !== 'all')
  const { prefs, update: updatePrefs } = useUserPrefs()
  // Triedenie: zvolené v tejto karte, inak posledné uložené k účtu.
  const sorted: EquipmentFilter = { ...filter, sort: filter.sort ?? (prefs.equipmentSort as EquipmentFilter['sort']) }
  const sortContext = { kindOrder: prefs.kindOrder, categoryName: (id: string | null) => categories.find((c) => c.id === id)?.name ?? '' }
  const byGroup = sorted.sort === 'category'
  const visible = ownHidden ? [] : filterEquipment(all, sorted, today, sortContext)
  const thumbs = usePhotoThumbs(
    company.companyId,
    all.map((item) => item.photoPath),
  )

  // Hromadná úprava: null = bežný zoznam, inak označené položky.
  const [selected, setSelected] = useState<Set<string> | null>(null)
  const mark = (ids: string[], on: boolean) =>
    setSelected((current) => {
      const next = new Set(current)
      for (const id of ids) {
        if (on) next.add(id)
        else next.delete(id)
      }
      return next
    })
  const chosen = selected ? visible.filter((item) => selected.has(item.id)).map((item) => item.id) : []

  // Rozdelená technika (časť v cases) je pod jedným riadkom; rozbalí sa na jednotlivé časti.
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set())
  const toggleGroup = (key: string) =>
    setOpenGroups((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const row = (item: Equipment, sub: boolean, byLength = false) => {
    const color = colorOf(item, categories, kindColors)
    const details = [
      !sub && [item.manufacturer, item.model].filter(Boolean).join(' '),
      ...(sub ? [] : describeAttributes(item, { makers: false })),
      !sub && categoryName(item.categoryId),
      ownerName(item.ownerStaffId) && tf('patrí: {0}', ownerName(item.ownerStaffId)),
      item.inventoryNumber && tf('inv. č. {0}', item.inventoryNumber),
      // Pri rozbalených častiach vždy aj 1 ks (napr. XLR 25 m · 1 ks).
      (sub || item.quantity !== 1) && tf('{0} ks', item.quantity),
      // Rozdelená technika: ktoré kusy a v ktorom case sú.
      item.trackUnits && item.unitIds.length > 0 && item.unitIds.length <= 12 && item.unitIds.map((unit) => `#${unit}`).join(', '),
      (!sub || byLength) && item.caseId && caseLabel(item.caseId) && tf('v {0}', caseLabel(item.caseId)),
      byLength && makersText(item.attributes),
      !item.caseId && item.attributes.inCover && (item.attributes.coverNote ? tf('obal: {0}', item.attributes.coverNote) : tx('v obale')),
    ].filter(Boolean)
    const service = serviceState(item, today).state
    const servicing = inService.get(item.id) ?? 0
    const className = `relative flex min-h-16 items-center gap-3 py-3 pr-4 hover:bg-muted ${sub ? 'pl-10' : 'pl-5'}`
    const content = (
      <>
          {/* Farba kategórie: prúžok úplne vľavo pred fotkou. */}
          {color && <span className={`absolute inset-y-0 left-0 w-1.5 ${COLOR_CLASSES[color]}`} aria-hidden />}
          {!sub && <PhotoThumb url={thumbs[item.photoPath]} />}
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-medium break-words sm:block sm:truncate">{sub && !byLength ? (item.caseId ? caseLabel(item.caseId) || tx('V case') : tx('Mimo case')) : item.name}</span>
            {details.length > 0 && <span className="block truncate text-sm text-muted-foreground">{details.join(' · ')}</span>}
            {servicing > 0 && item.status !== 'in_service' && (
              <span className="block text-sm text-sky-700 dark:text-sky-400">{tx('V servise')}{' '}{unitsOut.has(item.id) ? tf('kus {0}', formatUnits(unitsOut.get(item.id)!)) : tf('{0} z {1} ks', servicing, item.quantity)}
              </span>
            )}
            {needsRestock(item) && <span className="block text-sm text-destructive">{tx('Treba dokúpiť')}</span>}
            {['overdue', 'unknown'].includes(hoursState(item, today, checkDays).state) && (
              <span className="block text-sm text-accent">{tx('Odčítať prevádzkové hodiny')}</span>
            )}
            {service === 'overdue' && <span className="block text-sm text-destructive">{tx('Servis po termíne')}</span>}
            {/* Na mobile je stav pod textom (bez „Dostupná“), aby mal názov miesto. */}
            {item.status !== 'available' && <span className="mt-1 flex sm:hidden"><StatusBadge status={item.status} /></span>}
            {service === 'soon' && <span className="block text-sm text-accent">{tx('Servis do 30 dní')}</span>}
          </span>
          <span className="hidden sm:inline-flex"><StatusBadge status={item.status} /></span>
          {!selected && <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
      </>
    )
    return selected ? (
      <label className={`${className} cursor-pointer`}>
        <input type="checkbox" className="size-5 shrink-0" checked={selected.has(item.id)} onChange={(e) => mark([item.id], e.target.checked)} />
        {content}
      </label>
    ) : (
      <Link to={`/equipment/${item.id}`} className={className}>{content}</Link>
    )
  }

  // Pri filtri aj súčet kusov (a metrov káblov), aby sedel s číslom z prehľadu; vyradená sa doň neráta.
  const counted = visible.filter((item) => filter.status || !isGone(item.status))
  const filtering = filter.search !== '' || advancedFilterCount(filter) > 0
  const totals = filtering
    ? [
        tf('{0} ks', counted.reduce((sum, item) => sum + item.quantity, 0)),
        filter.kind === 'cable' && `${formatNumber(Math.round(counted.reduce((sum, item) => sum + (item.attributes.lengthM ?? 0) * item.quantity, 0)))} m`,
      ].filter(Boolean)
    : []
  const groups = groupSplitEquipment(visible, caseLabel)
  const renderGroup = (group: (typeof groups)[number]) => {
    if (group.items.length === 1) return <li key={group.key}>{row(group.items[0], false)}</li>
    const main = group.items[0]
    const total = group.items.reduce((sum, item) => sum + item.quantity, 0)
    const free = group.items.filter((item) => !item.caseId).reduce((sum, item) => sum + item.quantity, 0)
    const inCases = group.items.filter((item) => item.caseId)
    const expanded = openGroups.has(group.key)
    const cables = main.kind === 'cable'
    const color = colorOf(main, categories, kindColors)
    const lengths = [...new Set(group.items.map((item) => item.attributes.lengthM).filter((value): value is number => value !== undefined))]
    const details = [
      [main.manufacturer, main.model].filter(Boolean).join(' '),
      ...(cables ? [main.attributes.connector, lengths.length > 0 && `${lengths.map((value) => String(value).replace('.', ',')).join(', ')} m`] : describeAttributes(main, { makers: false })),
      categoryName(main.categoryId),
      tf('{0} ks', total),
      free > 0 && tf('{0} mimo case', free),
      inCases.length > 0 && `${inCases.reduce((sum, item) => sum + item.quantity, 0)} v ${inCases.length === 1 ? caseLabel(inCases[0].caseId!) || 'case' : `${inCases.length} cases`}`,
    ].filter(Boolean)
    const late = group.items.some((item) => ['overdue', 'unknown'].includes(hoursState(item, today, checkDays).state))
    const ids = group.items.map((item) => item.id)
    const marked = selected ? ids.filter((id) => selected.has(id)).length : 0
    const head = (
      <>
        <PhotoThumb url={thumbs[main.photoPath]} />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 font-medium break-words sm:block sm:truncate">{cables ? cableBaseName(main.name) : main.name}</span>
          <span className="block truncate text-sm text-muted-foreground">{details.join(' · ')}</span>
          {late && <span className="block text-sm text-accent">{tx('Odčítať prevádzkové hodiny')}</span>}
          {main.status !== 'available' && <span className="mt-1 flex sm:hidden"><StatusBadge status={main.status} /></span>}
        </span>
        <span className="hidden sm:inline-flex"><StatusBadge status={main.status} /></span>
      </>
    )
    const headClass = 'flex min-w-0 flex-1 items-center gap-3 py-3 pl-5'
    return (
      <li key={group.key}>
        {/* Klik na riadok otvorí prehľad všetkých častí; šípka vpravo rozbalí časti priamo v zozname. */}
        <div className="relative flex min-h-16 items-center hover:bg-muted">
          {color && <span className={`absolute inset-y-0 left-0 w-1.5 ${COLOR_CLASSES[color]}`} aria-hidden />}
          {selected ? (
            <label className={`${headClass} cursor-pointer`}>
              <input
                type="checkbox"
                className="size-5 shrink-0"
                checked={marked === ids.length}
                ref={(box) => {
                  if (box) box.indeterminate = marked > 0 && marked < ids.length
                }}
                onChange={(e) => mark(ids, e.target.checked)}
              />
              {head}
            </label>
          ) : (
            <Link to={`/equipment/group?ids=${ids.join(',')}`} className={headClass}>{head}</Link>
          )}
          <button
            type="button"
            aria-expanded={expanded}
            aria-label={expanded ? tx('Zbaliť časti') : tx('Rozbaliť časti')}
            onClick={() => toggleGroup(group.key)}
            className="flex h-16 w-12 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <ChevronDown className={`size-5 transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden />
          </button>
        </div>
        {expanded && (
          <ul className="divide-y border-t bg-muted/30">
            {group.items.map((item) => (
              <li key={item.id}>{row(item, true, cables)}</li>
            ))}
          </ul>
        )}
      </li>
    )
  }

  return (
    <>
      <PageHeader
        title={tx('Technika')}
        description={list.data ? [tf('{0} z {1} položiek', visible.length, all.length), ...totals].join(' · ') : undefined}
        action={
          <div className="flex flex-wrap gap-2">
            <ScanButton compact />
            {faults > 0 && (
              <LinkButton to="/equipment/faults" variant="outline">
                <TriangleAlert className="size-4 text-amber-600" aria-hidden />{tf('Na kontrolu po akciách ({0})', faults)}</LinkButton>
            )}
            <LinkButton to="/equipment/availability" variant="outline">
              <CalendarRange className="size-4" aria-hidden />{tx('Dostupnosť')}</LinkButton>
            <LinkButton to="/equipment/firmware" variant="outline">
              <Cpu className="size-4" aria-hidden />{tx('Firmvér')}</LinkButton>
            <LinkButton to="/equipment/poster" variant="outline">
              <Presentation className="size-4" aria-hidden />
              {/* Na mobile kratší nápis, aby sa tlačidlá zmestili do jedného riadka. */}
              <span className="sm:hidden" aria-hidden>{tx('Plagát')}</span>
              <span className="max-sm:sr-only">{tx('Plagát inventára')}</span></LinkButton>
            {canWrite && (
              <LinkButton to="/codes" variant="outline">
                <Barcode className="size-4" aria-hidden />{tx('Priradiť kódy')}</LinkButton>
            )}
            {canWrite && (
              <LinkButton to="/equipment/new">
                <Plus className="size-4" aria-hidden />{tx('Pridať')}</LinkButton>
            )}
          </div>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-4">
          <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" aria-hidden />
          <Field
            label={tx('Hľadať')}
            hideLabel
            type="search"
            placeholder={tx('Názov, výrobca, sériové alebo inventárne číslo')}
            className="[&_input]:pl-9"
            value={filter.search}
            onChange={(e) => set({ search: e.target.value })}
          />
        </div>
        <AdvancedFilter
          filter={sorted}
          onChange={(patch) => {
            set(patch)
            if (patch.sort && patch.sort !== prefs.equipmentSort) updatePrefs({ equipmentSort: patch.sort })
          }}
          items={all}
          owners={staff.people.filter((person) => person.staffId).map((person) => ({ staffId: person.staffId!, name: person.name }))}
          linkedCompanies={linkedCompanies}
          names={{ category: (id) => categoryName(id) ?? '', location: (id) => locations.find((location) => location.id === id)?.name ?? '', box: caseLabel }}
        >
          <SelectField label={tx('Stav')} value={filter.status} onChange={(e) => set({ status: e.target.value as EquipmentFilter['status'] })}>
            <option value="">{tx('Všetky stavy')}</option>
            {EQUIPMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {tx(STATUS_LABELS[status])}
              </option>
            ))}
          </SelectField>
          <SelectField label={tx('Kategória')} value={filter.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
            <option value="">{tx('Všetky kategórie')}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </SelectField>
          <SelectField label={tx('Umiestnenie')} value={filter.locationId} onChange={(e) => set({ locationId: e.target.value })}>
            <option value="">{tx('Všetky umiestnenia')}</option>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </SelectField>
          <SelectField label={tx('Case')} value={filter.caseId} onChange={(e) => set({ caseId: e.target.value })}>
            <option value="">{tx('Všetky cases')}</option>
            <option value={NO_CASE}>{tx('Mimo cases')}</option>
            {(cases.data ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </SelectField>
        </AdvancedFilter>
      </div>
      {/* Odkaz na podkategóriu IT Programy a licencie (inak sú v zozname až pri Druh IT). */}
      {licensesOnly ? (
        <button type="button" className="mb-3 inline-flex items-center gap-1 text-sm text-accent hover:underline" onClick={() => set({ kind: '', itType: '' })}>
          {tx('← Späť na techniku')}
        </button>
      ) : (
        !filter.status && (
          <button type="button" className="mb-3 mr-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline" onClick={() => set({ kind: 'it', itType: LICENSES })}>
          {tx('IT › Programy a licencie')}
        </button>
        )
      )}
      {canWrite && !selected && !licensesOnly && visible.length > 1 && (
        <button type="button" className="mb-3 mr-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline" onClick={() => setSelected(new Set())}>
          <ListChecks className="size-4" aria-hidden />{tx('Upraviť viac naraz')}
        </button>
      )}
      {/* Predaná technika sa v zozname neukazuje, ale je stále tu – jedným ťuknutím. */}
      {(() => {
        const sold = all.filter((item) => item.status === 'sold').length
        if (filter.status === 'sold') {
          return (
            <button type="button" className="mb-3 inline-flex items-center gap-1 text-sm text-accent hover:underline" onClick={() => set({ status: '' })}>
              {tx('← Späť na techniku, ktorú máme')}
            </button>
          )
        }
        return sold > 0 ? (
          <button type="button" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline" onClick={() => set({ status: 'sold' })}>
            {tf('Predaná technika ({0})', sold)}
          </button>
        ) : null
      })()}

      {list.isPending ? (
        <LoadingBlock />
      ) : list.isError ? (
        <ErrorBlock message={tx('Techniku sa nepodarilo načítať.')} onRetry={() => void list.refetch()} />
      ) : all.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-surface px-6 py-16 text-center">
          <p className="font-medium">{tx('Zatiaľ tu nie je žiadna technika')}</p>
          {canWrite && <p className="mt-1 text-sm text-muted-foreground">{tx('Začnite tlačidlom Pridať.')}</p>}
        </div>
      ) : ownHidden || licensesOnly ? null : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-surface px-6 py-12 text-center">
          <p className="font-medium">{tx('Filtru nič nezodpovedá')}</p>
          <button type="button" className="mt-2 text-sm text-accent hover:underline" onClick={() => setFilter(NO_EQUIPMENT_FILTER)}>{tx('Zrušiť filter')}</button>
        </div>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
          {groups.map((group, index) => (
            <Fragment key={group.key}>
              {/* Triedenie podľa kategórie / druhu: nadpis pri každej novej skupine. */}
              {byGroup && (index === 0 || equipmentGroupLabel(groups[index - 1].items[0], sortContext) !== equipmentGroupLabel(group.items[0], sortContext)) && (
                <li className="bg-muted/60 px-4 py-1.5 text-xs font-medium text-muted-foreground">{equipmentGroupLabel(group.items[0], sortContext)}</li>
              )}
              {renderGroup(group)}
            </Fragment>
          ))}
        </ul>
      )}
      {selected && (
        <BulkEditBar
          companyId={company.companyId}
          ids={chosen}
          shown={visible.length}
          categories={categories}
          locations={locations}
          onSelectAll={() => mark(visible.map((item) => item.id), true)}
          onClear={() => setSelected(new Set())}
          onClose={() => setSelected(null)}
        />
      )}
      <LinkedEquipmentList items={linkedVisible} />
      {/* Programy a licencie sú podkategória IT: pri filtri Druh IT (Typ: všetky alebo Programy a licencie) a pri hľadaní. */}
      {showLicenses && (
        <div id="licencie" className={licensesOnly ? 'scroll-mt-20' : 'mt-6 scroll-mt-20'}>
          <LicensesSection search={filter.search} startAdding={params.get('add') === 'license'} />
        </div>
      )}
    </>
  )
}
