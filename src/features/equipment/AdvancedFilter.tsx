import { SlidersHorizontal, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/field'
import {
  advancedFilterCount,
  AUDIO_TYPE_LABELS,
  IT_TYPE_LABELS,
  IT_TYPES,
  LICENSES,
  AUDIO_TYPES,
  CAPTURE_MATCH_LABELS,
  CAPTURE_MATCHES,
  COMPANY_OWNER,
  connectorOf,
  EQUIPMENT_KINDS,
  EQUIPMENT_SORTS,
  KIND_LABELS,
  NO_CABLES,
  NO_CASE,
  purchaseDates,
  SORT_LABELS,
  STATUS_LABELS,
  type Equipment,
  type EquipmentFilter,
} from './model'
import { tx, tf } from '@/lib/i18n'

type Props = {
  filter: EquipmentFilter
  onChange: (patch: Partial<EquipmentFilter>) => void
  items: Equipment[]
  owners: { staffId: string; name: string }[]
  /** Prepojené firmy, ktoré nám zdieľajú techniku. */
  linkedCompanies?: { id: string; name: string }[]
  /** Základné filtre (stav, kategória, umiestnenie, case) – zobrazia sa na začiatku panela. */
  children?: ReactNode
  /** Názvy k zvoleným základným filtrom (pre štítky pri zavretom paneli). */
  names: { category: (id: string) => string; location: (id: string) => string; box: (id: string) => string }
}

/** Veľký filter techniky: druh, typ, vlastník, výrobca, upozornenia, Capture, rok nákupu, sieť, odkazy a triedenie. */
export function AdvancedFilter({ filter, onChange, items, owners, linkedCompanies = [], children, names }: Props) {
  const count = advancedFilterCount(filter)
  // Panel ostáva zavretý, aby výsledky nezačínali až o dve obrazovky nižšie; čo je zapnuté, ukazujú štítky.
  const [open, setOpen] = useState(false)
  const manufacturers = [...new Set(items.map((item) => item.manufacturer.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'sk'))
  const years = [...new Set(items.flatMap((item) => purchaseDates(item).map((date) => date.slice(0, 4))))].sort().reverse()
  const ownerIds = new Set(items.map((item) => item.ownerStaffId).filter(Boolean))
  const ownerOptions = owners.filter((owner) => ownerIds.has(owner.staffId))
  const hasLights = items.some((item) => item.kind === 'light')
  const connectors = [...new Set(items.filter((item) => item.kind === 'cable').map(connectorOf))].sort((a, b) => a.localeCompare(b, 'sk'))

  const attention = { service: 'Servis po termíne / do 30 dní', restock: 'Treba dokúpiť', hours: 'Odčítať prevádzkové hodiny' }
  const chips = (
    [
      filter.company && [filter.company === 'all' ? tx('Naša aj prepojených firiem') : `${tx('Len')} ${linkedCompanies.find((company) => company.id === filter.company)?.name ?? ''}`, { company: '' }],
      filter.status && [tx(STATUS_LABELS[filter.status]), { status: '' }],
      filter.kind && [tx(filter.kind === NO_CABLES ? 'Technika bez káblov' : KIND_LABELS[filter.kind]), { kind: '', itType: '', connector: '' }],
      filter.connector && [tx(filter.connector), { connector: '' }],
      filter.itType && [tx(filter.itType === LICENSES ? 'Programy a licencie' : IT_TYPE_LABELS[filter.itType]), { itType: '' }],
      filter.categoryId && [names.category(filter.categoryId), { categoryId: '' }],
      filter.locationId && [names.location(filter.locationId), { locationId: '' }],
      filter.caseId && [filter.caseId === NO_CASE ? tx('Mimo cases') : names.box(filter.caseId), { caseId: '' }],
      filter.audioType && [tx(AUDIO_TYPE_LABELS[filter.audioType]), { audioType: '' }],
      filter.owner && [filter.owner === COMPANY_OWNER ? tx('Firemná technika') : (owners.find((owner) => owner.staffId === filter.owner)?.name ?? tx('Vlastník')), { owner: '' }],
      filter.manufacturer && [filter.manufacturer, { manufacturer: '' }],
      filter.attention && [tx(attention[filter.attention]), { attention: '' }],
      filter.capture && [`Capture: ${tx(filter.capture === 'unset' ? 'Nezistené' : CAPTURE_MATCH_LABELS[filter.capture])}`, { capture: '' }],
      filter.purchasedYear && [`${tx('Rok nákupu')}: ${filter.purchasedYear}`, { purchasedYear: '' }],
      filter.withNetwork && [tx('Má IP / MAC adresu'), { withNetwork: false }],
      filter.withLinks && [tx('Má odkazy (návod, fixtúra)'), { withLinks: false }],
    ] as (false | '' | undefined | [string, Partial<EquipmentFilter>])[]
  ).filter((chip): chip is [string, Partial<EquipmentFilter>] => Boolean(chip))

  const clearAll = (
    <button
      type="button"
      className="px-2 py-1 text-left text-sm text-accent hover:underline"
      onClick={() => onChange({ company: '', status: '', categoryId: '', locationId: '', caseId: '', kind: '', connector: '', audioType: '', itType: '', owner: '', manufacturer: '', attention: '', capture: '', purchasedYear: '', withNetwork: false, withLinks: false })}
    >{tx('Zrušiť filtre')}</button>
  )

  return (
    <div className="sm:col-span-2 lg:col-span-4">
      {/* Na mobile vedľa seba rovnako veľké. */}
      <div className="grid grid-cols-2 items-end gap-2 sm:flex sm:flex-wrap">
        <SelectField label={tx('Triediť')} hideLabel className="sm:w-56" value={filter.sort ?? 'name'} onChange={(e) => onChange({ sort: e.target.value as EquipmentFilter['sort'] })}>
          {EQUIPMENT_SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {tx(SORT_LABELS[sort])}
            </option>
          ))}
        </SelectField>
        <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
          <SlidersHorizontal className="size-4" aria-hidden />{tx('Viac filtrov')}{count > 0 && ` (${count})`}
        </Button>
        {open && count > 0 && <div className="col-span-2">{clearAll}</div>}
      </div>
      {!open && chips.length > 0 && (
        <ul className="mt-2 flex flex-wrap items-center gap-2" aria-label={tx('Zapnuté filtre')}>
          {chips.map(([label, clear]) => (
            <li key={Object.keys(clear)[0]}>
              <button type="button" className="inline-flex items-center gap-1 rounded-full border bg-surface px-3 py-1 text-sm hover:bg-muted" aria-label={tf('Zrušiť filter: {0}', label)} onClick={() => onChange(clear)}>
                {label}
                <X className="size-3.5 text-muted-foreground" aria-hidden />
              </button>
            </li>
          ))}
          <li>{clearAll}</li>
        </ul>
      )}
      {open && (
        <div className="mt-3 grid gap-3 rounded-xl border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
          {linkedCompanies.length > 0 && (
            <SelectField label={tx('Firma')} value={filter.company ?? ''} onChange={(e) => onChange({ company: e.target.value })}>
              <option value="">{tx('Len naša technika')}</option>
              <option value="all">{tx('Naša aj prepojených firiem')}</option>
              {linkedCompanies.map((company) => (
                <option key={company.id} value={company.id}>{tx('Len')}{' '}{company.name}
                </option>
              ))}
            </SelectField>
          )}
          {children}
          <SelectField label={tx('Druh')} value={filter.kind ?? ''} onChange={(e) => onChange({ kind: e.target.value as EquipmentFilter['kind'], itType: '', connector: '' })}>
            <option value="">{tx('Všetky druhy')}</option>
            <option value={NO_CABLES}>{tx('Technika bez káblov')}</option>
            {EQUIPMENT_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {tx(KIND_LABELS[kind])}
              </option>
            ))}
          </SelectField>
          {filter.kind === 'cable' && (
            <SelectField label={tx('Konektor')} value={filter.connector ?? ''} onChange={(e) => onChange({ connector: e.target.value })}>
              <option value="">{tx('Všetky konektory')}</option>
              {connectors.map((connector) => (
                <option key={connector} value={connector}>
                  {tx(connector)}
                </option>
              ))}
            </SelectField>
          )}
          {filter.kind === 'it' && (
            <SelectField label={tx('Typ IT')} value={filter.itType ?? ''} onChange={(e) => onChange({ itType: e.target.value as EquipmentFilter['itType'] })}>
              <option value="">{tx('Všetky typy')}</option>
              {IT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {tx(IT_TYPE_LABELS[type])}
                </option>
              ))}
              <option value={LICENSES}>{tx('Programy a licencie')}</option>
            </SelectField>
          )}
          <SelectField label={tx('Typ zvuku')} value={filter.audioType ?? ''} onChange={(e) => onChange({ audioType: e.target.value as EquipmentFilter['audioType'] })}>
            <option value="">{tx('Všetky typy')}</option>
            {AUDIO_TYPES.map((type) => (
              <option key={type} value={type}>
                {tx(AUDIO_TYPE_LABELS[type])}
              </option>
            ))}
          </SelectField>
          <SelectField label={tx('Vlastník')} value={filter.owner ?? ''} onChange={(e) => onChange({ owner: e.target.value })}>
            <option value="">{tx('Všetci')}</option>
            <option value={COMPANY_OWNER}>{tx('Firemná technika')}</option>
            {ownerOptions.map((owner) => (
              <option key={owner.staffId} value={owner.staffId}>
                {owner.name}
              </option>
            ))}
          </SelectField>
          <SelectField label={tx('Výrobca')} value={filter.manufacturer ?? ''} onChange={(e) => onChange({ manufacturer: e.target.value })}>
            <option value="">{tx('Všetci výrobcovia')}</option>
            {manufacturers.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </SelectField>
          <SelectField label={tx('Upozornenie')} value={filter.attention ?? ''} onChange={(e) => onChange({ attention: e.target.value as EquipmentFilter['attention'] })}>
            <option value="">{tx('Bez ohľadu')}</option>
            <option value="service">{tx('Servis po termíne / do 30 dní')}</option>
            <option value="restock">{tx('Treba dokúpiť')}</option>
            <option value="hours">{tx('Odčítať prevádzkové hodiny')}</option>
          </SelectField>
          {hasLights && (
            <SelectField label={tx('Svetlá – sedí s Capture')} value={filter.capture ?? ''} onChange={(e) => onChange({ capture: e.target.value as EquipmentFilter['capture'] })}>
              <option value="">{tx('Bez ohľadu')}</option>
              {CAPTURE_MATCHES.map((match) => (
                <option key={match} value={match}>
                  {tx(CAPTURE_MATCH_LABELS[match])}
                </option>
              ))}
              <option value="unset">{tx('Nezistené')}</option>
            </SelectField>
          )}
          <SelectField label={tx('Rok nákupu')} value={filter.purchasedYear ?? ''} onChange={(e) => onChange({ purchasedYear: e.target.value })}>
            <option value="">{tx('Všetky roky')}</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </SelectField>
          <div className="flex flex-col justify-end gap-2 pb-1">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-4" checked={Boolean(filter.withNetwork)} onChange={(e) => onChange({ withNetwork: e.target.checked })} />{tx('Má IP / MAC adresu')}</label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-4" checked={Boolean(filter.withLinks)} onChange={(e) => onChange({ withLinks: e.target.checked })} />{tx('Má odkazy (návod, fixtúra)')}</label>
          </div>
        </div>
      )}
    </div>
  )
}
