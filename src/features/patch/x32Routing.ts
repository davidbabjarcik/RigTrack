import type { PatchLine } from './model'
import type { OutputLine } from './outputs'
import { tf } from '@/lib/i18n'

// Zostava X32 / M32: model pultu a stageboxy na AES50 A/B. Z input listu (stagebox + vstup) vypočíta routing
// vstupov (/config/routing/IN, 4 bloky po 8) a zdroj každého kanála; z output listu (mix + zásuvka) zdroje
// výstupov (/outputs/main, /outputs/p16) a AES50 / lokálny routing výstupov. Formát overený na scénach z pultov.
//
// Čísla zdrojov výstupov: 1/2 = Main L/R, 3 = M/C, 4–19 = Mix bus 1–16, 20–25 = Matrix 1–6, 26–57 = kanál 1–32 (direct).

export type ConsoleModel = 'x32' | 'x32compact' | 'x32producer' | 'x32rack' | 'x32core' | 'm32' | 'm32r' | 'm32c'
export type BoxType = 'none' | 's16' | 'sd16' | 'dl16' | 's32' | 'dl32'
export type Port = 'L' | 'A' | 'B'

export const CONSOLES: Record<ConsoleModel, { label: string; inputs: number; outputs: number }> = {
  x32: { label: 'Behringer X32', inputs: 32, outputs: 16 },
  x32compact: { label: 'Behringer X32 Compact', inputs: 16, outputs: 8 },
  x32producer: { label: 'Behringer X32 Producer', inputs: 16, outputs: 8 },
  x32rack: { label: 'Behringer X32 Rack', inputs: 16, outputs: 8 },
  x32core: { label: 'Behringer X32 Core', inputs: 0, outputs: 0 },
  m32: { label: 'Midas M32 Live', inputs: 32, outputs: 16 },
  m32r: { label: 'Midas M32R Live', inputs: 16, outputs: 8 },
  m32c: { label: 'Midas M32C', inputs: 0, outputs: 0 },
}

export const BOXES: Record<BoxType, { label: string; inputs: number; outputs: number }> = {
  none: { label: 'Nič', inputs: 0, outputs: 0 },
  s16: { label: 'Behringer S16', inputs: 16, outputs: 8 },
  sd16: { label: 'Behringer SD16', inputs: 16, outputs: 8 },
  dl16: { label: 'Midas DL16', inputs: 16, outputs: 8 },
  s32: { label: 'Behringer S32', inputs: 32, outputs: 16 },
  dl32: { label: 'Midas DL32', inputs: 32, outputs: 16 },
}

export type ConsoleSetup = {
  model: ConsoleModel
  /** Stagebox na AES50 A/B: typ a meno, ako je v input liste v stĺpci Stagebox. */
  aes50a: { type: BoxType; name: string }
  aes50b: { type: BoxType; name: string }
  /** Osobné mixy P16 (Ultranet) – vtedy sa sloty P16 nepoužijú na stageboxy. */
  ultranet: boolean
  /** Zásuvka pre výstup z output listu: id výstupu → „L:3“ (pult), „A:5“, „B:1“ (stagebox). */
  outs: Record<string, string>
}

export const DEFAULT_SETUP: ConsoleSetup = { model: 'x32', aes50a: { type: 'none', name: '' }, aes50b: { type: 'none', name: '' }, ultranet: false, outs: {} }

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const NAME_MAX = 60

/** Zostava z databázy; čokoľvek v inom tvare sa nahradí predvolenou hodnotou. */
export function readSetup(value: unknown): ConsoleSetup {
  if (!isObject(value)) return DEFAULT_SETUP
  const box = (raw: unknown) => {
    const item = isObject(raw) ? raw : {}
    const type = typeof item.type === 'string' && item.type in BOXES ? (item.type as BoxType) : 'none'
    return { type, name: typeof item.name === 'string' ? item.name.slice(0, NAME_MAX) : '' }
  }
  const outs: Record<string, string> = {}
  if (isObject(value.outs)) {
    for (const [id, where] of Object.entries(value.outs)) if (id.length <= 40 && typeof where === 'string' && parseOut(where)) outs[id] = where
  }
  return {
    model: typeof value.model === 'string' && value.model in CONSOLES ? (value.model as ConsoleModel) : 'x32',
    aes50a: box(value.aes50a),
    aes50b: box(value.aes50b),
    ultranet: value.ultranet === true,
    outs,
  }
}

/** „A:5“ → { port: 'A', n: 5 }. */
export function parseOut(where: string): { port: Port; n: number } | null {
  const match = /^([LAB]):(\d{1,2})$/.exec(where)
  if (!match) return null
  const n = Number(match[2])
  return n >= 1 && n <= 32 ? { port: match[1] as Port, n } : null
}

const same = (a: string, b: string) => a.trim().toLocaleLowerCase('sk') === b.trim().toLocaleLowerCase('sk')

/** Na ktorom porte je stagebox z input listu: meno AES50 A / B, inak vstupy pultu. */
export function portOf(stagebox: string, setup: ConsoleSetup): Port {
  if (setup.aes50a.type !== 'none' && setup.aes50a.name.trim() && same(stagebox, setup.aes50a.name)) return 'A'
  if (setup.aes50b.type !== 'none' && setup.aes50b.name.trim() && same(stagebox, setup.aes50b.name)) return 'B'
  return 'L'
}

export function portInputs(port: Port, setup: ConsoleSetup) {
  if (port === 'A') return BOXES[setup.aes50a.type].inputs
  if (port === 'B') return BOXES[setup.aes50b.type].inputs
  return CONSOLES[setup.model].inputs
}

export function portOutputs(port: Port, setup: ConsoleSetup) {
  if (port === 'A') return BOXES[setup.aes50a.type].outputs
  if (port === 'B') return BOXES[setup.aes50b.type].outputs
  return CONSOLES[setup.model].outputs
}

const inBlock = (port: Port, block: number) => {
  const first = block * 8 + 1
  return `${port === 'L' ? 'AN' : port}${first}-${first + 7}`
}

export type InputRouting = {
  /** Prvé 4 bloky /config/routing/IN (piaty – AUX – ostane). */
  blocks: (string | null)[]
  /** Kanál → zdroj 1–32 (vstup po routingu). */
  sources: Map<number, number>
  warnings: string[]
}

/**
 * Routing vstupov: každý blok 8 vstupov stageboxu / pultu, ktorý input list používa, dostane jeden zo 4 blokov;
 * blok ostane radšej tam, kde je jeho prvý kanál (vtedy zdroj = číslo kanála). Kanály bez vstupu sa nemenia.
 */
export function inputRouting(lines: (Pick<PatchLine, 'channel'> & Partial<Pick<PatchLine, 'stagebox' | 'stageboxInput'>>)[], setup: ConsoleSetup): InputRouting {
  const warnings: string[] = []
  const wanted = [...lines].filter((line) => line.channel >= 1 && line.channel <= 32 && line.stageboxInput).sort((a, b) => a.channel - b.channel)
  const tooHigh: number[] = []
  const used = new Map<string, { port: Port; block: number; firstChannel: number }>()
  const physical = new Map<number, { key: string; offset: number }>()
  for (const line of wanted) {
    const port = portOf(line.stagebox ?? '', setup)
    const n = line.stageboxInput!
    if (n > portInputs(port, setup)) {
      tooHigh.push(line.channel)
      continue
    }
    const block = Math.floor((n - 1) / 8)
    const key = `${port}${block}`
    if (!used.has(key)) used.set(key, { port, block, firstChannel: line.channel })
    physical.set(line.channel, { key, offset: (n - 1) % 8 })
  }
  if (tooHigh.length > 0) warnings.push(tf('Vstup mimo rozsahu pultu alebo stageboxu (kanály {0})', tooHigh.join(', ')))

  const blocks: (string | null)[] = [null, null, null, null]
  const slotOf = new Map<string, number>()
  const order = [...used.entries()].sort((a, b) => a[1].firstChannel - b[1].firstChannel)
  // Najprv na „prirodzené“ miesto, potom na prvé voľné.
  for (const [key, item] of order) {
    const natural = Math.floor((item.firstChannel - 1) / 8)
    if (blocks[natural] === null) {
      blocks[natural] = inBlock(item.port, item.block)
      slotOf.set(key, natural)
    }
  }
  const skipped: number[] = []
  for (const [key, item] of order) {
    if (slotOf.has(key)) continue
    const free = blocks.indexOf(null)
    if (free < 0) {
      skipped.push(item.firstChannel)
      continue
    }
    blocks[free] = inBlock(item.port, item.block)
    slotOf.set(key, free)
  }
  if (skipped.length > 0) warnings.push('Vstupy sa nezmestia do 4 blokov po 8 – skúste stagebox vstupy zoskupiť')

  const sources = new Map<number, number>()
  for (const [channel, { key, offset }] of physical) {
    const slot = slotOf.get(key)
    if (slot !== undefined) sources.set(channel, slot * 8 + offset + 1)
  }
  return { blocks, sources, warnings }
}

/** Zdroj výstupu z mixu v output liste; pri stereo výstupe `second` = pravá strana. */
export function mixSource(mix: string, second = false): number | null {
  const text = mix.trim()
  const bus = /^(?:mix|bus|aux|monitor)\s*0?(\d{1,2})/i.exec(text)
  if (bus) {
    const n = Number(bus[1]) + (second ? 1 : 0)
    return n >= 1 && n <= 16 ? 3 + n : null
  }
  const matrix = /^(?:mtx|matrix)\s*0?(\d)/i.exec(text)
  if (matrix) {
    const n = Number(matrix[1]) + (second ? 1 : 0)
    return n >= 1 && n <= 6 ? 19 + n : null
  }
  if (/^(?:m\/c|mono|center|sub)/i.test(text)) return 3
  if (/main|master|\blr\b|l\/r|\bpa\b|stereo|sum/i.test(text)) return second || /\bR\b|right|prav/i.test(text) ? 2 : 1
  return null
}

/** Bloky AES50, ktoré môžu niesť výstupy (pool 8 slotov): výstupy pultu 1–8 / 9–16 alebo sloty P16. */
const POOLS = [
  { token: 'OUT1-8', kind: 'main' as const, base: 1 },
  { token: 'OUT9-16', kind: 'main' as const, base: 9 },
  { token: 'P161-8', kind: 'p16' as const, base: 1 },
  { token: 'P169-16', kind: 'p16' as const, base: 9 },
]

export type OutputRouting = {
  /** /outputs/main/NN → zdroj. */
  main: Map<number, number>
  /** /outputs/p16/NN → zdroj. */
  p16: Map<number, number>
  /** Bloky AES50 A/B (index 0–5 → token); nezmenené chýbajú. */
  aes50a: Map<number, string>
  aes50b: Map<number, string>
  /** Bloky lokálnych XLR výstupov (/config/routing/OUT, 4 bloky po 4). */
  local: Map<number, string>
  warnings: string[]
}

/** Routing výstupov z output listu a priradených zásuviek. */
export function outputRouting(outputs: (Pick<OutputLine, 'name' | 'mix'> & Partial<Pick<OutputLine, 'id' | 'stereo'>>)[], setup: ConsoleSetup): OutputRouting {
  const result: OutputRouting = { main: new Map(), p16: new Map(), aes50a: new Map(), aes50b: new Map(), local: new Map(), warnings: [] }
  // Každá zásuvka: port, číslo, zdroj.
  const jacks: { port: Port; n: number; source: number; name: string }[] = []
  const unknownMix: string[] = []
  const outOfRange: string[] = []
  const taken = new Set<string>()
  for (const output of outputs) {
    const where = output.id ? setup.outs[output.id] : undefined
    const jack = where ? parseOut(where) : null
    if (!jack) continue
    const sides = output.stereo ? [false, true] : [false]
    sides.forEach((second, index) => {
      const n = jack.n + index
      const source = mixSource(output.mix, second)
      if (source === null) return void unknownMix.push(output.name)
      if (n > portOutputs(jack.port, setup)) return void outOfRange.push(output.name)
      const key = `${jack.port}:${n}`
      if (taken.has(key)) return void result.warnings.push(tf('Zásuvku {0} majú dva výstupy ({1})', key, output.name))
      taken.add(key)
      jacks.push({ port: jack.port, n, source, name: output.name })
    })
  }
  if (unknownMix.length > 0) result.warnings.push(tf('Mix sa nedá priradiť (napíšte napr. „Mix 3“, „Main“, „Matrix 1“): {0}', [...new Set(unknownMix)].join(', ')))
  if (outOfRange.length > 0) result.warnings.push(tf('Zásuvka mimo rozsahu pultu alebo stageboxu: {0}', [...new Set(outOfRange)].join(', ')))

  // Lokálne XLR výstupy n = výstup pultu n (blok po 4 nastaví na OUT).
  const localUsed = new Set<number>()
  for (const jack of jacks.filter((item) => item.port === 'L')) {
    result.main.set(jack.n, jack.source)
    localUsed.add(jack.n)
    const block = Math.floor((jack.n - 1) / 4)
    result.local.set(block, `OUT${block * 4 + 1}-${block * 4 + 4}`)
  }

  // Stagebox: každý blok 8 zásuviek dostane voľný pool.
  const freePools = POOLS.filter((pool) => (pool.kind === 'p16' ? !setup.ultranet : ![...localUsed].some((n) => n >= pool.base && n < pool.base + 8)))
  for (const port of ['A', 'B'] as const) {
    const blocks = [...new Set(jacks.filter((item) => item.port === port).map((item) => Math.floor((item.n - 1) / 8)))].sort()
    for (const block of blocks) {
      const pool = freePools.shift()
      if (!pool) {
        result.warnings.push(tf('Na výstupy stageboxu {0} už nie je voľný blok výstupov pultu', port))
        continue
      }
      ;(port === 'A' ? result.aes50a : result.aes50b).set(block, pool.token)
      for (const jack of jacks.filter((item) => item.port === port && Math.floor((item.n - 1) / 8) === block)) {
        ;(pool.kind === 'main' ? result.main : result.p16).set(pool.base + ((jack.n - 1) % 8), jack.source)
      }
    }
  }
  return result
}
