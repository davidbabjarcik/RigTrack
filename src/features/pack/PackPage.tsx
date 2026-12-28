import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, CloudOff, ScanLine } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { useCases } from '@/features/cases/useCases'
import { useCompany } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { hiredKeys, setHiredMark, useHiredGear } from '@/features/events/hired'
import { useEvents } from '@/features/events/useEvents'
import { LiveScanner } from '@/features/scan/LiveScanner'
import { useScanTarget } from '@/features/scan/codesApi'
import { PackRackCables } from '@/features/racks/PackRackCables'
import { formatDate } from '@/lib/format'
import { can } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { addPackUnit, fetchPackChecks, packKeys, packUnitKeys, setPackCheck, usePackChecks, usePackUnits, type PackPhase } from './api'
import { caseTitle } from '@/features/cases/model'
import { enqueue, enqueueUnit, isNetworkError, mergeChecks, readQueue, readSnapshot, readUnitQueue, writeQueue, writeSnapshot, writeUnitQueue, type PendingTick, type PendingUnit } from './offline'
import { checkOf, hiredChecks, hiredRows, packProgress, packRows, type PackRow } from './model'
import { tx, tf } from '@/lib/i18n'

const PHASE_LABELS: Record<PackPhase, string> = { out: 'Nakladanie', back: 'Návrat' }

/** Pack list eventu na mobil: odškrtávanie techniky a cases pri nakladaní a pri návrate. */
export function PackPage() {
  const { id = '' } = useParams()
  const company = useCompany().active!
  const companyId = company.companyId
  const userId = useAuth().session?.user.id
  const queryClient = useQueryClient()
  const events = useEvents(companyId)
  const cases = useCases(companyId)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId), enabled: can(company, 'equipment.view') })
  const checks = usePackChecks(companyId, id)
  const hired = useHiredGear(companyId, id)
  const units = usePackUnits(companyId, id)
  // Naskenované kusy čakajúce na odoslanie (fronta v telefóne – funguje aj bez signálu).
  const [unitQueue, setUnitQueueState] = useState<PendingUnit[]>(() => readUnitQueue(id))
  const setUnitQueue = useCallback(
    (next: PendingUnit[]) => {
      writeUnitQueue(id, next)
      setUnitQueueState(next)
    },
    [id],
  )
  const unitsOf = (equipmentId: string, inPhase: PackPhase) =>
    new Set([
      ...(units.data ?? []).filter((item) => item.equipmentId === equipmentId && item.phase === inPhase).map((item) => item.unit),
      ...unitQueue.filter((item) => item.equipmentId === equipmentId && item.phase === inPhase).map((item) => item.unit),
    ])
  const [phase, setPhase] = useState<PackPhase>('out')
  const [scanning, setScanning] = useState(false)
  const scan = useScanTarget(companyId)
  // Odškrtnutia idú najprv do fronty v telefóne a odošlú sa hneď, alebo keď sa chytí sieť.
  const [queue, setQueueState] = useState<PendingTick[]>(() => readQueue(id))
  const [failed, setFailed] = useState(false)
  const flushing = useRef(false)
  const setQueue = useCallback(
    (next: PendingTick[]) => {
      writeQueue(id, next)
      setQueueState(next)
    },
    [id],
  )
  const flush = useCallback(async () => {
    if (flushing.current || !navigator.onLine) return
    let pending = readQueue(id)
    let pendingUnits = readUnitQueue(id)
    if (pending.length === 0 && pendingUnits.length === 0) return
    flushing.current = true
    try {
      for (const scanned of [...pendingUnits]) {
        try {
          await addPackUnit(companyId, id, scanned.equipmentId, scanned.unit, scanned.phase)
        } catch (error) {
          if (isNetworkError(error)) break
          setFailed(true)
        }
        pendingUnits = pendingUnits.filter((item) => item !== scanned)
        setUnitQueue(pendingUnits)
      }
      void queryClient.invalidateQueries({ queryKey: packUnitKeys.ofEvent(companyId, id) })
      const server = await fetchPackChecks(companyId, id)
      for (const tick of [...pending]) {
        const existing = server.find((check) => check.phase === tick.phase && (tick.caseId ? check.caseId === tick.caseId : check.equipmentId === tick.equipmentId))
        try {
          // Požičaná technika sa odškrtáva priamo pri svojom zázname.
          if (tick.hiredId) await setHiredMark(tick.hiredId, tick.phase, tick.checked)
          else if (tick.checked !== Boolean(existing)) await setPackCheck(companyId, id, { equipmentId: tick.equipmentId, caseId: tick.caseId }, tick.phase, tick.checked, existing?.id)
        } catch (error) {
          if (isNetworkError(error)) break
          setFailed(true)
        }
        pending = pending.filter((item) => item !== tick)
        setQueue(pending)
      }
    } catch {
      // Sieť ešte nie je – skúsi sa znova pri ďalšej zmene alebo keď sa chytí signál.
    } finally {
      flushing.current = false
      void queryClient.invalidateQueries({ queryKey: packKeys.ofEvent(companyId, id) })
      void queryClient.invalidateQueries({ queryKey: hiredKeys.ofEvent(companyId, id) })
    }
  }, [companyId, id, queryClient, setQueue, setUnitQueue])
  useEffect(() => {
    // Pri otvorení odoslať, čo ostalo vo fronte; potom vždy, keď sa chytí signál.
    const timer = window.setTimeout(() => void flush(), 0)
    window.addEventListener('online', flush)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('online', flush)
    }
  }, [flush])
  const tick = (row: PackRow, checked: boolean) => {
    setFailed(false)
    setQueue(enqueue(readQueue(id), { rowKey: row.key, equipmentId: row.equipmentId, caseId: row.caseId, hiredId: row.hiredId, phase, checked, at: new Date().toISOString() }))
    void flush()
  }

  // Posledný načítaný pack list sa pamätá – offline sa otvorí z telefónu.
  const event = events.data?.find((item) => item.id === id)
  // Kým sa požičaná technika nenačíta (bez signálu), berie sa z naposledy uloženého pack listu.
  const cached = hired.data ? null : readSnapshot(id)
  const borrowedRows = hired.data ? hiredRows(hired.data) : (cached?.rows.filter((row) => row.hiredId) ?? [])
  const borrowedChecks = hired.data ? hiredChecks(hired.data) : (cached?.checks.filter((check) => check.hiredId) ?? [])
  const liveRows = event ? [...packRows(event.equipment, equipment.data ?? [], cases.data ?? []), ...borrowedRows] : null
  const liveCanTick = event ? can(company, 'events.edit') || event.crew.some((person) => person.memberId === userId) : false
  useEffect(() => {
    if (event && liveRows && checks.data && hired.data)
      writeSnapshot(id, { eventName: event.name, startsOn: event.startsOn, rows: liveRows, checks: [...checks.data, ...borrowedChecks], canTick: liveCanTick, savedAt: new Date().toISOString() })
  })
  const snapshot = !event || checks.isError ? readSnapshot(id) : null

  if (!snapshot && (events.isPending || checks.isPending)) return <LoadingBlock />
  if (!snapshot && !event) return <ErrorBlock message={tx('Event sa nenašiel.')} />
  if (!snapshot && checks.isError) return <ErrorBlock message={tx('Pack list sa nepodarilo načítať. Táto časť databázy ešte nie je pripravená – kontaktujte vývojára aplikácie.')} />

  const eventName = event?.name ?? snapshot!.eventName
  const startsOn = event?.startsOn ?? snapshot!.startsOn
  const rows = liveRows ?? snapshot!.rows
  const all = mergeChecks([...(checks.data ?? snapshot?.checks.filter((check) => !check.hiredId) ?? []), ...borrowedChecks], queue)
  const canTick = event ? liveCanTick : snapshot!.canTick
  const progress = packProgress(rows, all, phase)
  const missingBack = rows.filter((row) => checkOf(row, all, 'out') && !checkOf(row, all, 'back'))

  return (
    <>
      <Link to={`/events/${id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        {eventName}
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">{tx('Pack list')}</h1>
      <p className="mb-4 text-sm text-muted-foreground">
        {eventName} · {formatDate(startsOn)}
      </p>
      {(queue.length > 0 || snapshot) && (
        <p role="status" className="mb-3 flex items-start gap-2 rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm">
          <CloudOff className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
          <span>
            {snapshot && tf('Bez spojenia – pack list z {0}. ', new Date(snapshot.savedAt).toLocaleString('sk-SK', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }))}
            {queue.length > 0 && tf('Čaká na odoslanie: {0}. Odošle sa samo, keď bude signál.', queue.length)}
          </span>
        </p>
      )}

      {canTick && rows.length > 0 && (
        <Button variant="outline" className="mb-3 w-full" onClick={() => setScanning(true)}>
          <ScanLine className="size-4" aria-hidden />{tx('Skenovať štítky (')}{tx(PHASE_LABELS[phase]).toLowerCase()})
        </Button>
      )}
      {scanning && (
        <LiveScanner
          title={`Pack list – ${tx(PHASE_LABELS[phase]).toLowerCase()}`}
          onClose={() => setScanning(false)}
          onResult={(text) => {
            const target = scan.resolve(text)
            if (!target) return scan.unknown
            const row = rows.find((candidate) => (target.kind === 'case' ? candidate.caseId : candidate.equipmentId) === target.id)
            const piece = target.kind === 'equipment' ? equipment.data?.find((item) => item.id === target.id) : undefined
            // Kus v case, ktorý je v pack liste ako celý case: stačí naskenovať case.
            if (!row && piece?.caseId && rows.some((candidate) => candidate.caseId === piece.caseId)) {
              const box = cases.data?.find((item) => item.id === piece.caseId)
              return tf('ℹ {0}{1} je v case {2} – naskenujte QR case.', piece.name, target.unit ? ` #${target.unit}` : '', box ? caseTitle(box) : '')
            }
            // QR jedného kusu (#7): zapíše sa kus; keď sú všetky kusy položky, položka sa odškrtne.
            if (row && target.unit && row.equipmentId) {
              const done = unitsOf(row.equipmentId, phase)
              if (done.has(target.unit)) return tf('✓ {0} #{1} už je naskenovaný ({2}/{3}).', row.name, target.unit, done.size, row.quantity)
              done.add(target.unit)
              setUnitQueue(enqueueUnit(readUnitQueue(id), { equipmentId: row.equipmentId, unit: target.unit, phase }))
              void flush()
              if (done.size >= row.quantity && !checkOf(row, all, phase)) {
                tick(row, true)
                return tf('✓ {0} #{1} – všetkých {2} ks, odškrtnuté', row.name, target.unit, row.quantity)
              }
              return `✓ ${row.name} #${target.unit} (${done.size}/${row.quantity})`
            }
            if (!row) {
              const name = target.kind === 'case' ? cases.data?.find((item) => item.id === target.id)?.name : equipment.data?.find((item) => item.id === target.id)?.name
              return tf('✗ {0} nie je v pack liste eventu.', name ?? 'Toto')
            }
            if (checkOf(row, all, phase)) return tf('✓ {0} už je odškrtnuté.', row.name)
            // Čip na jednom kuse z viacerých: celá položka sa ním neodškrtne, kusy treba spočítať.
            if (target.code && !target.unit && row.equipmentId && row.quantity > 1) return tf('{0}: naskenovaný 1 kus z {1}. Spočítajte ich a odškrtnite v zozname.', row.name, row.quantity)
            tick(row, true)
            // Vrátený case: obsah (napr. káblovku) treba ešte spočítať – svieti v Kontrolách, kým sa neskontroluje.
            if (phase === 'back' && row.caseId) return tf('✓ {0} vrátený – spočítajte a skontrolujte obsah', row.name)
            return `✓ ${row.name}`
          }}
        />
      )}

      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border bg-surface p-1" role="group" aria-label={tx('Fáza')}>
        {(['out', 'back'] as const).map((value) => {
          const { done, total } = packProgress(rows, all, value)
          return (
            <button
              key={value}
              type="button"
              aria-pressed={phase === value}
              onClick={() => setPhase(value)}
              className={cn('rounded-lg px-3 py-2 text-sm font-medium', phase === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted')}
            >
              {tx(PHASE_LABELS[value])} {done}/{total}
            </button>
          )
        })}
      </div>

      <div className="mb-4 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full w-full origin-left rounded-full bg-accent transition-transform" style={{ transform: `scaleX(${progress.total > 0 ? progress.done / progress.total : 0})` }} />
      </div>

      {phase === 'back' && missingBack.length > 0 && (
        <p role="status" className="mb-4 rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm">
          <span className="font-medium">{tx('Ešte sa nevrátilo (')}{missingBack.length}):</span> {missingBack.map((row) => row.name).join(', ')}
        </p>
      )}

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-surface p-8 text-center text-sm text-muted-foreground">{tx('Na evente zatiaľ nie je žiadna technika.')}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
          {rows.map((row) => {
            const check = checkOf(row, all, phase)
            return (
              <li key={row.key}>
                <button
                  type="button"
                  disabled={!canTick}
                  onClick={() => tick(row, !check)}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left enabled:hover:bg-muted"
                  aria-pressed={Boolean(check)}
                >
                  <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-md border-2', check ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-muted-foreground/40')}>
                    {check && <Check className="size-5" aria-hidden />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block font-medium break-words', check && 'text-muted-foreground line-through')}>
                      {row.quantity > 1 ? `${row.quantity}× ` : ''}
                      {row.name}
                    </span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {[
                        row.caseId && 'case',
                        row.detail,
                        row.equipmentId && !check && unitsOf(row.equipmentId, phase).size > 0 && tf('naskenované {0}/{1} ks', unitsOf(row.equipmentId, phase).size, row.quantity),
                        check && `${check.checkedByName || tx('neznámy')} ${new Date(check.checkedAt).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' })}`]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    {/* Obsah case ako na hárku: čo v ňom má byť a zvlášť príslušenstvo. */}
                    {row.contents && (
                      <span className="mt-0.5 block text-sm">
                        {row.contents.some((item) => !item.accessory) && (
                          <span className="block">{row.contents.filter((item) => !item.accessory).map((item) => tf('{0} {1} ks', item.name, item.quantity)).join(' · ')}</span>
                        )}
                        {row.contents.some((item) => item.accessory) && (
                          <span className="block text-muted-foreground">{tx('príslušenstvo:')}{' '}{row.contents.filter((item) => item.accessory).map((item) => tf('{0} {1} ks', item.name, item.quantity)).join(' · ')}
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {event && <PackRackCables companyId={companyId} eventId={id} enabled={can(company, 'racks.view')} />}
      {!canTick && <p className="mt-3 text-sm text-muted-foreground">{tx('Odškrtávať môže posádka eventu a kto upravuje eventy.')}</p>}
      {failed && <p className="mt-3 text-sm text-destructive">{tx('Niektorú zmenu databáza neprijala – skontrolujte odškrtnutia.')}</p>}
    </>
  )
}
