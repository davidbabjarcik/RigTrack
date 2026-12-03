import { DoorOpen, History, Pin, Rotate3d, Truck } from 'lucide-react'
import { CollapsibleSection } from '@/components/layout/CollapsibleSection'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCases } from '@/features/cases/useCases'
import { Button } from '@/components/ui/button'
import { formatNumber } from '@/features/equipment/model'
import type { CompanyEvent } from '@/features/events/model'
import { useVehicles } from '@/features/vehicles/useVehicles'
import { VIEW_NAMES } from './isometric'
import { LoadDiagram } from './LoadDiagram'
import { LOAD_FILLS } from './fills'
import { LoadDiagram3D } from './LoadDiagram3D'
import { LoadDiagramSide } from './LoadDiagramSide'
import { ObstacleLegend } from './ObstacleLegend'
import { describePlace, loadingOrder, planLoading, type Unplaced } from './model'
import { LoadingChoices } from './LoadingChoices'
import { EMPTY_PREFS, spotLabel, fetchLoadPrefs, loadingKeys, saveLoadPrefs, withExcluded, type LoadPrefs } from './prefs'
import { byCapacity, cargoSpaceOf, contentWeights, looseParcels, parcelOf, placementLink } from './sources'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { packKeys, setPackCheck, usePackChecks, type PackPhase } from '@/features/pack/api'
import { packCheckFor, packItem } from './packChecks'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { DevNotice } from '@/components/feedback/DevNotice'
import { tx, tf } from '@/lib/i18n'
import { errorDetail } from '@/lib/supabase/errors'
import { DocSharesSection } from '@/features/shares/DocSharesSection'
import { fetchLoadingVersionCount, loadingSnapshot, loadingVersionKeys, saveLoadingVersion } from './share'

const REASONS: Record<Unplaced['reason'], string> = {
  'too-big': 'nezmestí sa do žiadneho vozidla',
  'too-heavy': 'je ťažší než nosnosť ktoréhokoľvek vozidla',
  'no-vehicle': 'už naň neostalo miesto ani nosnosť – treba ďalšie vozidlo',
  'pinned-full': 'nezmestí sa do zvoleného vozidla',
}


const PHASES: { id: PackPhase; label: string; done: string; count: string; by: string }[] = [
  { id: 'out', label: 'Cesta na event', done: 'Naložené: {0}', count: 'Naložené {0} z {1}', by: 'Naložil(a) {0}' },
  { id: 'back', label: 'Návrat', done: 'Vrátené: {0}', count: 'Vrátené {0} z {1}', by: 'Vrátil(a) {0}' },
]

type Props = { companyId: string; event: CompanyEvent; canEdit: boolean }

/**
 * Návrh nakladania na event: koľko vozidiel treba a kam ktorý case uložiť.
 * Počíta sa z cases pridaných na event ako celok a prepočíta sa pri každej zmene. Ukladajú sa len voľby
 * (čo k dverám, čo ku kabíne, čo do ktorého vozidla) – pre celý tím, meniť ich môže kto upravuje eventy.
 */
export function EventLoadingSection({ companyId, event, canEdit }: Props) {
  const cases = useCases(companyId)
  const vehicles = useVehicles(companyId)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId) })
  const saved = useQuery({ queryKey: loadingKeys.prefs(companyId, event.id), queryFn: () => fetchLoadPrefs(companyId, event.id), retry: false })
  // Zmeny sa hneď prejavia v pláne a uložia sa pre celý tím (bez migrácie 0211 len v tomto okne).
  const [local, setLocal] = useState<LoadPrefs | null>(null)
  const prefs = local ?? saved.data?.prefs ?? EMPTY_PREFS
  const canSave = canEdit && saved.data?.available === true
  const save = useMutation({ mutationFn: (next: LoadPrefs) => saveLoadPrefs(companyId, event.id, next) })
  // Odškrtnutia pri nakladaní – tie isté ako v pack liste (fáza Nakladanie), vidí ich celý tím.
  const queryClient = useQueryClient()
  const checks = usePackChecks(companyId, event.id)
  // Cesta na event = fáza Nakladanie v pack liste, návrat = fáza Návrat.
  const [phase, setPhase] = useState<PackPhase>('out')
  const phaseInfo = PHASES.find((item) => item.id === phase)!
  const checkFor = (placementId: string, at: PackPhase = phase) => packCheckFor(checks.data ?? [], placementId, at)
  const tick = useMutation({
    mutationFn: ({ placementId, checked }: { placementId: string; checked: boolean }) => setPackCheck(companyId, event.id, packItem(placementId), phase, checked, checkFor(placementId)?.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: packKeys.ofEvent(companyId, event.id) }),
  })
  const change = (next: LoadPrefs) => {
    setLocal(next)
    if (canSave) save.mutate(next)
  }
  const [view, setView] = useState<'3d' | 'top' | 'side'>('3d')
  // Uložená verzia plánu = to, čo vidí príjemca zdieľaného odkazu (aj na tlač / PDF).
  const versions = useQuery({ queryKey: loadingVersionKeys.count(companyId, event.id), queryFn: () => fetchLoadingVersionCount(companyId, event.id), enabled: canEdit })
  const version = useMutation({
    mutationFn: (snapshot: Parameters<typeof saveLoadingVersion>[1]) => saveLoadingVersion(event.id, snapshot),
    onSuccess: () => versions.refetch(),
  })
  const [turns, setTurns] = useState(0)

  const caseIds = [...new Set(event.equipment.map((item) => item.caseId).filter((id): id is string => id !== null))]
  const loose = event.equipment.filter((item) => item.caseId === null).length
  if (caseIds.length === 0 && loose === 0) return null

  const eventCases = caseIds.map((id) => cases.data?.find((item) => item.id === id)).filter((item) => item !== undefined)
  // Case = prázdny case + technika v ňom; k tomu repro a iná technika mimo cases, ak má rozmery boxu.
  const items = equipment.data ?? []
  const contents = contentWeights(event.equipment, items)
  const caseParcels = eventCases.map((item) => parcelOf(item, contents.get(item.id) ?? 0)).filter((parcel) => parcel !== null)
  const loosePlan = looseParcels(event.equipment, items)
  const baseId = (id: string) => id.split('#')[0]
  const parcels = [...caseParcels, ...loosePlan.parcels].map((parcel) => ({ ...parcel, place: prefs.places[baseId(parcel.id)], vehicleId: prefs.vehicles[baseId(parcel.id)] }))
  // Na výber miesta a vozidla: každý case a každá technika mimo cases raz.
  const choices = [...new Map(parcels.map((parcel) => [baseId(parcel.id), parcel.name.replace(/ \(\d+\/\d+\)$/, '')])).entries()]
  const withoutSize = eventCases.filter((item) => parcelOf(item) === null)
  const withoutWeight = eventCases.filter((item) => parcelOf(item) !== null && item.weightKg === null && !contents.get(item.id))

  const active = (vehicles.data ?? []).filter((vehicle) => vehicle.status === 'active')
  const spaces = byCapacity(active.map(cargoSpaceOf).filter((space) => space !== null))
  const unmeasured = active.filter((vehicle) => cargoSpaceOf(vehicle) === null)
  const plan = planLoading(
    spaces.filter((space) => !prefs.excluded.includes(space.id)),
    parcels,
  )
  // Pri návrate: čo sa naložilo na event, ale ešte nie je odškrtnuté ako vrátené (kus raz, aj keď je rozdelený).
  const allPlaced = plan.loads.flatMap((item) => item.placements.map((placement) => ({ placement, vehicle: item.space.name })))
  const missingBack = [...new Map(allPlaced.map(({ placement }) => [baseId(placement.id), placement])).values()]
    .filter((placement) => checkFor(placement.id, 'out') && !checkFor(placement.id, 'back'))
    .map((placement) => ({ ...placement, name: placement.name.replace(/ \(\d+\/\d+\)$/, '') }))
  const load = (placementId: string) => allPlaced.find(({ placement }) => placement.id === placementId)?.vehicle ?? ''
  const vehicleWord = (count: number) => (count === 1 ? 'vozidlo' : count < 5 ? tx('vozidlá') : 'vozidiel')

  return (
    <CollapsibleSection id="event.loading" title={tx('Nakladanie')}>
      <DevNotice className="mb-3" />

      {cases.isPending || vehicles.isPending || equipment.isPending ? (
        <p className="rounded-xl border bg-surface p-4 text-sm text-muted-foreground">{tx('Počítam…')}</p>
      ) : cases.isError || vehicles.isError ? (
        <p className="rounded-xl border bg-surface p-4 text-sm text-destructive">{tx('Plán nakladania sa nepodarilo pripraviť.')}</p>
      ) : parcels.length === 0 && withoutSize.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-surface p-4 text-sm text-muted-foreground">{tx('Plán nakladania sa počíta z cases a z techniky s rozmermi boxu (napr. repro). Na evente zatiaľ nič také nie je.')}</p>
      ) : spaces.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-surface p-4 text-sm text-muted-foreground">{tx('Žiadne aktívne vozidlo nemá zapísané rozmery nákladného priestoru. Doplňte ich v úprave vozidla (')}<Link to="/vehicles" className="text-accent hover:underline">{tx('Vozidlá')}</Link>
          ).
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border bg-surface p-4">
            <p className="flex items-center gap-2 text-lg font-semibold">
              <Truck className="size-5 text-muted-foreground" aria-hidden />
              {plan.loads.length === 0
                ? tx('Nie je čo nakladať')
                : `${plan.unplaced.length > 0 ? tx('Nestačí: ') : tx('Treba ')}${plan.loads.length} ${vehicleWord(plan.loads.length)}`}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {tf('{0} z {1} cases', caseParcels.length, caseIds.length)}
              {loosePlan.parcels.length > 0 && tf(' a {0} ks techniky mimo cases', loosePlan.parcels.length)}
              {tf(' · spolu {0} kg · {1} m³', formatNumber(Math.round(parcels.reduce((sum, parcel) => sum + parcel.weightKg, 0))), formatNumber(Math.round(parcels.reduce((sum, parcel) => sum + (parcel.length * parcel.width * parcel.height) / 1e6, 0) * 100) / 100))}
            </p>
            <fieldset className="mt-3">
              <legend className="mb-1 text-sm font-medium">{tx('Vozidlá, s ktorými počítať')}</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {spaces.map((space) => (
                  <label key={space.id} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" className="size-4" disabled={!canEdit} checked={!prefs.excluded.includes(space.id)} onChange={() => change(withExcluded(prefs, space.id))} />
                    {space.name}
                  </label>
                ))}
              </div>
            </fieldset>
            {choices.length > 0 && <LoadingChoices choices={choices} spaces={spaces} prefs={prefs} canEdit={canEdit} onChange={change} />}
            {save.isError && (
              <p role="alert" className="mt-2 text-sm text-destructive">
                {tx('Voľby nakladania sa nepodarilo uložiť.')} {errorDetail(save.error)}
              </p>
            )}
            {canEdit && saved.data && !saved.data.available && <p className="mt-2 text-xs text-muted-foreground">{tx('Voľby sa zatiaľ neukladajú – správca musí spustiť aktualizáciu databázy.')}</p>}
          </div>

          {(plan.unplaced.length > 0 || withoutSize.length > 0) && (
            <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
              <p className="font-medium text-destructive">{tx('Do plánu sa nedostalo všetko')}</p>
              <ul className="mt-1 list-disc pl-5">
                {plan.unplaced.map(({ parcel, reason }) => (
                  <li key={parcel.id}>
                    {parcel.name} – {tx(REASONS[reason])}
                  </li>
                ))}
                {withoutSize.map((item) => (
                  <li key={item.id}>
                    <Link to={`/cases/${item.id}/edit`} className="underline">
                      {item.name}
                    </Link>{' '}{tx('– nemá zapísané rozmery')}</li>
                ))}
              </ul>
            </div>
          )}

          {plan.loads.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-2" role="group" aria-label={tx('Odškrtávanie')}>
                {PHASES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={phase === item.id}
                    onClick={() => setPhase(item.id)}
                    className={
                      phase === item.id
                        ? 'h-9 rounded-lg border bg-primary px-3 text-sm font-medium text-primary-foreground'
                        : 'h-9 rounded-lg border bg-surface px-3 text-sm font-medium hover:bg-muted'
                    }
                  >
                    {tx(item.label)}
                  </button>
                ))}
              </div>
              <span className="text-sm text-muted-foreground">
                {phase === 'out' ? tx('Odškrtávate, čo je naložené na cestu na event.') : tx('Odškrtávate, čo sa vrátilo z eventu.')}
              </span>
            </div>
          )}

          {phase === 'back' && missingBack.length > 0 && (
            <div role="alert" className="rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              <p className="font-medium">{tf('Na event sa naložilo, ale ešte sa nevrátilo ({0})', missingBack.length)}</p>
              <ul className="mt-1 list-disc pl-5">
                {missingBack.map((placement) => (
                  <li key={placement.id}>
                    {placement.name}
                    <span className="text-amber-800/80 dark:text-amber-200/80"> · {load(placement.id)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {plan.loads.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-2" role="group" aria-label={tx('Pohľad na náklad')}>
                {(
                  [
                    ['3d', '3D'],
                    ['top', 'Zhora'],
                    ['side', 'Z boku'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={view === id}
                    onClick={() => setView(id)}
                    className={
                      view === id
                        ? 'h-9 rounded-lg border bg-primary px-3 text-sm font-medium text-primary-foreground'
                        : 'h-9 rounded-lg border bg-surface px-3 text-sm font-medium hover:bg-muted'
                    }
                  >
                    {tx(label)}
                  </button>
                ))}
              </div>
              {view === '3d' && (
                <>
                  <Button variant="outline" size="sm" onClick={() => setTurns((turns + 1) % 4)}>
                    <Rotate3d className="size-4" aria-hidden />{tx('Otočiť')}</Button>
                  <span className="text-sm text-muted-foreground">{tx('Pohľad')}{' '}{tx(VIEW_NAMES[turns])}</span>
                </>
              )}
            </div>
          )}

          {plan.loads.map((load) => {
            const order = loadingOrder(load.placements)
            return (
              <div key={load.space.id} className="rounded-xl border bg-surface p-4">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <Link to={`/vehicles/${load.space.id}`} className="font-medium hover:underline">
                    {load.space.name}
                  </Link>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {formatNumber(load.weightKg)}
                    {load.space.payloadKg !== null && ` z ${load.space.payloadKg}`}{' '}{tx('kg · objem')}{' '}{Math.round(load.volumeShare * 100)} %
                  </span>
                </div>
                {load.space.payloadKg !== null && load.space.payloadKg > 0 && (
                  <div
                    className="mb-3 h-1.5 overflow-hidden rounded-full bg-muted"
                    role="meter"
                    aria-label={tx('Využitie nosnosti')}
                    aria-valuemin={0}
                    aria-valuemax={load.space.payloadKg}
                    aria-valuenow={load.weightKg}
                  >
                    <div
                      className={load.weightKg / load.space.payloadKg > 0.9 ? 'h-full bg-destructive' : 'h-full bg-accent'}
                      style={{ width: `${Math.min(100, (load.weightKg / load.space.payloadKg) * 100)}%` }}
                    />
                  </div>
                )}
                {view === '3d' ? (
                  <LoadDiagram3D space={load.space} placements={order} turns={turns} />
                ) : (
                  <>
                    <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                      <span>{tx('← dvere')}</span>
                      <span>{tx('kabína →')}</span>
                    </div>
                    {view === 'side' ? <LoadDiagramSide space={load.space} placements={order} /> : <LoadDiagram space={load.space} placements={order} />}
                  </>
                )}
                <ObstacleLegend obstacles={load.space.obstacles} />
                <p className="mt-3 text-xs text-muted-foreground">
                  {tf(phaseInfo.count, order.filter((placement) => checkFor(placement.id)).length, order.length)}
                </p>
                <ol className="mt-1 flex flex-col gap-1 text-sm">
                  {order.map((placement, index) => (
                    <li key={placement.id} className={checkFor(placement.id) ? 'flex gap-2 opacity-60' : 'flex gap-2'}>
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 shrink-0"
                        aria-label={tf(phaseInfo.done, placement.name)}
                        title={checkFor(placement.id) ? tf(phaseInfo.by, checkFor(placement.id)!.checkedByName) : undefined}
                        checked={Boolean(checkFor(placement.id))}
                        disabled={tick.isPending || !checks.isSuccess}
                        onChange={(event) => tick.mutate({ placementId: placement.id, checked: event.target.checked })}
                      />
                      <span
                        className="inline-flex size-5 shrink-0 items-center justify-center rounded text-[11px] font-semibold text-neutral-900 tabular-nums"
                        style={{ backgroundColor: LOAD_FILLS[index % LOAD_FILLS.length] }}
                      >
                        {index + 1}
                      </span>
                      <span className="min-w-0">
                        <Link to={placementLink(placement.id)} className="font-medium hover:underline">
                          {placement.name}
                        </Link>
                        <span className="text-muted-foreground">
                          {' '}
                          – {describePlace(placement, load.space)}
                          {placement.rotated && tx(', otočený o 90°')} · {formatNumber(placement.weightKg)}{' '}{tx('kg')}</span>
                        {prefs.places[baseId(placement.id)] && (
                          <span className="ml-1.5 inline-flex items-center gap-1 rounded bg-muted px-1.5 text-xs">
                            <DoorOpen className="size-3" aria-hidden />
                            {tx(spotLabel(prefs.places[baseId(placement.id)])!)}
                          </span>
                        )}
                        {prefs.vehicles[baseId(placement.id)] === load.space.id && (
                          <span className="ml-1.5 inline-flex items-center gap-1 rounded bg-muted px-1.5 text-xs">
                            <Pin className="size-3" aria-hidden />
                            {tx('pevné vozidlo')}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )
          })}

          {canEdit && plan.loads.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={version.isPending}
                onClick={() => version.mutate(loadingSnapshot(plan, prefs, (item) => tx(REASONS[item.reason])))}
              >
                <History className="size-4" aria-hidden />
                {tf('Uložiť verziu na zdieľanie ({0})', versions.data ?? 0)}
              </Button>
              {version.isSuccess && <span className="text-sm text-muted-foreground">{tf('Uložená verzia {0}.', version.data)}</span>}
              {version.isError && (
                <span role="alert" className="text-sm text-destructive">
                  {tx('Verziu sa nepodarilo uložiť.')} {errorDetail(version.error)}
                </span>
              )}
            </div>
          )}

          {tick.isError && (
            <p role="alert" className="text-sm text-destructive">
              {tx('Odškrtnúť môže len posádka eventu alebo kto upravuje eventy.')} {errorDetail(tick.error)}
            </p>
          )}
          <p className="text-sm text-muted-foreground">{tx('Nakladajte v uvedenom poradí, od kabíny dozadu. Návrh je výpočet z rozmerov, nie záruka: nepozná tvar kolies na cases, popruhy ani rozloženie váhy na nápravy.')}{withoutWeight.length > 0 && tf(' Bez zapísanej hmotnosti (rátajú sa ako 0 kg): {0}.', withoutWeight.map((item) => item.name).join(', '))}
            {loosePlan.withoutSize.length > 0 && tf(' Technika mimo cases bez rozmerov boxu sa do plánu neráta: {0}.', loosePlan.withoutSize.map((item) => item.name).join(', '))}
            {unmeasured.length > 0 && tf(' Vozidlá bez rozmerov: {0}.', unmeasured.map((vehicle) => vehicle.plate).join(', '))}
          </p>
        </div>
      )}
      {canEdit && (
        <div className="mt-4">
          <DocSharesSection
            companyId={companyId}
            docType="loading"
            docId={event.id}
            canEdit={canEdit}
            hint={tx('Plán nakladania pre šoféra alebo posádku – odkaz len na čítanie s poslednou uloženou verziou (nákres zhora a z boku, poradie). Príjemca si ho môže vytlačiť alebo uložiť ako PDF.')}
          />
        </div>
      )}
    </CollapsibleSection>
  )
}
