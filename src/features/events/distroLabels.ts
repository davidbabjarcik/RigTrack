// Rozpisky rozvodu elektriny k miestu eventu (štítok na rozvádzač / Socapex / Harting): ktoré svetlo ide do ktorého okruhu,
// na ktorej fáze, koľko ampér a koľko percent okruhu aj fázy to je. Rozdelí sa automaticky – od najväčšieho
// odberu na fázu, ktorá je zatiaľ najmenej zaťažená, okruh sa plní najviac do 80 % (trvalá záťaž).
import { CONTINUOUS_LOAD, type Load } from './powerPlan'
import { tf } from '@/lib/i18n'

export const DISTRO_KINDS = ['socapex', 'harting', 'antonik', 'outlets', 'cee16', 'cee32', 'cee63'] as const
export type DistroKind = (typeof DISTRO_KINDS)[number]

type KindInfo = { label: string; short: string; circuitAmps: number; perLabel: number; threePhaseOutlet: boolean }
export const DISTRO_INFO: Record<DistroKind, KindInfo> = {
  socapex: { label: 'Socapex 19p – 6 okruhov po 16 A (230 V)', short: 'SOX', circuitAmps: 16, perLabel: 6, threePhaseOutlet: false },
  harting: { label: 'Harting 16-pin – 6 okruhov po 16 A (230 V)', short: 'Harting', circuitAmps: 16, perLabel: 6, threePhaseOutlet: false },
  antonik: { label: 'Antoník – malý rozvádzač (CEE → zásuvky 230 V 16 A)', short: 'Antoník', circuitAmps: 16, perLabel: 6, threePhaseOutlet: false },
  outlets: { label: '230 V zásuvky 16 A (Schuko / powerCON)', short: 'Rozbočka', circuitAmps: 16, perLabel: 6, threePhaseOutlet: false },
  cee16: { label: '400 V CEE 16 A (3 fázy)', short: 'CEE 16', circuitAmps: 16, perLabel: 3, threePhaseOutlet: true },
  cee32: { label: '400 V CEE 32 A (3 fázy)', short: 'CEE 32', circuitAmps: 32, perLabel: 3, threePhaseOutlet: true },
  cee63: { label: '400 V CEE 63 A (3 fázy)', short: 'CEE 63', circuitAmps: 63, perLabel: 3, threePhaseOutlet: true },
}

/** Antoník: prívod (A na fázu) a počet 230 V zásuviek. */
export const ANTONIK_FEEDS = [16, 32, 63] as const
export const ANTONIK_OUTLETS = [3, 6, 9, 12] as const
export type DistroOptions = { feedAmps?: number; outlets?: number }

/** Popis rozvodu na štítok (pri antoníku s prívodom a počtom zásuviek). */
export function distroDescription(kind: DistroKind, options: DistroOptions = {}) {
  if (kind !== 'antonik') return DISTRO_INFO[kind].label
  return tf('Antoník – prívod CEE {0} A → {1}× 230 V 16 A', options.feedAmps ?? 16, options.outlets ?? 6)
}

const VOLTS = 230
const amps = (watts: number) => watts / VOLTS
const round1 = (value: number) => Math.round(value * 10) / 10

export type Phase = 1 | 2 | 3
export type LabelCircuit = { n: number; phase: Phase; capacityA: number; loadA: number; percent: number; items: { name: string; count: number }[] }
export type LabelPhase = { phase: Phase; capacityA: number; loadA: number; percent: number }
/** `totalW` = celý odber štítku, `maxPhase` = najviac zaťažená fáza (to rozhoduje o prívode). */
export type DistroLabel = { number: number; title: string; kind: DistroKind; circuits: LabelCircuit[]; phases: LabelPhase[]; totalW: number; maxPhase: LabelPhase }
export type DistroResult = { labels: DistroLabel[]; tooBig: string[]; dimmed: string[] }

/**
 * Rozpiska pre jedno miesto. Svetlá na externom dimmeri sa sem nerátajú (idú cez dimmer). Kus väčší než
 * 80 % jedného okruhu sa vráti v `tooBig` (napr. 5 kW svetlo na 16 A okruh – treba silnejší prívod).
 */
export function distroLabels(loads: Load[], kind: DistroKind, name: string, options: DistroOptions = {}): DistroResult {
  const base = DISTRO_INFO[kind]
  const antonik = kind === 'antonik'
  const info = antonik ? { ...base, perLabel: options.outlets ?? 6 } : base
  // Antoník: fáza je obmedzená prívodom (CEE 16 A = 16 A na fázu), nielen súčtom zásuviek.
  const feedLimit = antonik ? (options.feedAmps ?? 16) * CONTINUOUS_LOAD : Infinity
  const labelPhase = (label: number, phase: Phase) => circuits.filter((circuit) => circuit.label === label && circuit.phase === phase).reduce((sum, circuit) => sum + circuit.loadA, 0)
  const limit = info.circuitAmps * CONTINUOUS_LOAD
  const circuits: { phase: Phase; label: number; loads: Load[]; loadA: number }[] = []
  const phaseTotals = [0, 0, 0]
  const tooBig: string[] = []
  const dimmed = loads.filter((load) => load.dimmed).map((load) => load.name)
  // Nový štítok = ďalších `perLabel` okruhov s fázami L1, L2, L3, L1… (ako v Socapexe).
  const addLabel = () => {
    const label = circuits.length / info.perLabel
    for (let index = 0; index < info.perLabel; index++) circuits.push({ phase: ((index % 3) + 1) as Phase, label, loads: [], loadA: 0 })
  }
  for (const load of loads.filter((item) => !item.dimmed).sort((a, b) => b.watts - a.watts)) {
    const need = amps(load.watts)
    if (need > limit + 1e-9) {
      tooBig.push(load.name)
      continue
    }
    const pick = () =>
      circuits
        .map((circuit, index) => ({ circuit, index }))
        .filter(({ circuit }) => circuit.loadA + need <= limit + 1e-9 && labelPhase(circuit.label, circuit.phase) + need <= feedLimit + 1e-9)
        .sort((a, b) => phaseTotals[a.circuit.phase - 1] - phaseTotals[b.circuit.phase - 1] || a.circuit.loadA - b.circuit.loadA || a.index - b.index)[0]?.circuit
    let target = pick()
    if (!target) {
      addLabel()
      target = pick()!
    }
    target.loads.push(load)
    target.loadA += need
    phaseTotals[target.phase - 1] += need
  }

  const labels: DistroLabel[] = []
  for (let label = 0; label * info.perLabel < circuits.length; label++) {
    const own = circuits.slice(label * info.perLabel, (label + 1) * info.perLabel)
    const labelCircuits: LabelCircuit[] = own.map((circuit, index) => {
      const counts = new Map<string, number>()
      for (const load of circuit.loads) counts.set(load.name, (counts.get(load.name) ?? 0) + 1)
      return {
        n: index + 1,
        phase: circuit.phase,
        capacityA: info.circuitAmps,
        loadA: round1(circuit.loadA),
        percent: Math.round((circuit.loadA / info.circuitAmps) * 100),
        items: [...counts].map(([itemName, count]) => ({ name: itemName, count })),
      }
    })
    const phases: LabelPhase[] = ([1, 2, 3] as const).map((phase) => {
      const onPhase = own.filter((circuit) => circuit.phase === phase)
      // Socapex / zásuvky: fáza nesie všetky svoje okruhy (2 × 16 A = 32 A); CEE: ampéry zásuvky.
      const capacityA = info.threePhaseOutlet ? info.circuitAmps : antonik ? Math.min(options.feedAmps ?? 16, onPhase.length * info.circuitAmps) : onPhase.length * info.circuitAmps
      const loadA = onPhase.reduce((sum, circuit) => sum + circuit.loadA, 0)
      return { phase, capacityA, loadA: round1(loadA), percent: capacityA ? Math.round((loadA / capacityA) * 100) : 0 }
    })
    const unit = kind === 'socapex' ? `SOX ${label + 1}` : kind === 'harting' ? `Harting ${label + 1}` : kind === 'antonik' ? tf('Antoník {0}', label + 1) : kind === 'outlets' ? tf('Rozbočka {0}', label + 1) : `${info.short} A – ${label + 1}`
    const totalW = own.reduce((sum, circuit) => sum + circuit.loads.reduce((part, load) => part + load.watts, 0), 0)
    const maxPhase = phases.reduce((top, phase) => (phase.percent > top.percent ? phase : top), phases[0])
    labels.push({ number: label + 1, title: name.trim() ? `${name.trim()} · ${unit}` : unit, kind, circuits: labelCircuits, phases, totalW: Math.round(totalW), maxPhase })
  }
  return { labels, tooBig: [...new Set(tooBig)], dimmed: [...new Set(dimmed)] }
}
