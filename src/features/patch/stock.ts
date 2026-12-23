// Koľko mikrofónov a stojanov firma má: do input listu sa nedá pridať to, čo už nie je voľné.
import { isGone, MIC_STAND_SIZES, wirelessTransmitters, type Equipment, type MicStandSize } from '@/features/equipment/model'
import { tf, tx } from '@/lib/i18n'
import { STAND_LABELS } from './model'

type Item = Pick<Equipment, 'id' | 'name' | 'quantity' | 'trackUnits' | 'unitIds' | 'attributes'> & { status?: Equipment['status'] }

export type Stock = {
  /** Mikrofóny a bezdrôtové systémy: id → koľko kanálov z nich môže ísť naraz. */
  pieces: Map<string, number>
  /** Stojany na mikrofón podľa druhu; `other` nemajú druh vyplnený a poslúžia ako hociktorý. */
  stands: Record<MicStandSize, number> & { other: number }
}

export const quantityOf = (item: Item) => (item.trackUnits && item.unitIds.length > 0 ? item.unitIds.length : item.quantity)

export function stockOf(equipment: Item[]): Stock {
  const pieces = new Map<string, number>()
  const stands = { tall: 0, short: 0, clamp: 0, other: 0 }
  for (const item of equipment) {
    if (item.status && isGone(item.status)) continue
    const { audioType, standSize } = item.attributes
    if (audioType === 'microphone') pieces.set(item.id, quantityOf(item))
    // Jeden bezdrôtový systém s viacerými vysielačmi obslúži viac kanálov.
    else if (audioType === 'wireless') pieces.set(item.id, quantityOf(item) * Math.max(1, wirelessTransmitters(item.attributes).reduce((sum, transmitter) => sum + transmitter.count, 0)))
    else if (audioType === 'mic_stand') stands[standSize ?? 'other'] += quantityOf(item)
  }
  return { pieces, stands }
}

type StandLine = { stand: string }

/**
 * Koľko stojanov v liste chýba. Firma bez zapísaných stojanov sa nekontroluje a klipsy len vtedy, keď nejaké
 * zapísané má (bežne sa medzi technikou nevedú).
 */
export function missingStands(lines: StandLine[], stock: Stock) {
  const { stands } = stock
  const recorded = stands.tall + stands.short + stands.clamp + stands.other > 0
  const checked = recorded ? MIC_STAND_SIZES.filter((size) => size !== 'clamp' || stands.clamp > 0) : []
  const short = checked.map((size) => ({ size, used: lines.filter((line) => line.stand === size).length, have: stands[size] })).filter((item) => item.used > item.have)
  const total = Math.max(0, short.reduce((sum, item) => sum + item.used - item.have, 0) - stands.other)
  return { total, sizes: total > 0 ? short : [] }
}

/** Dá sa stojan tohto druhu pridať k ostatným riadkom? */
export const standFree = (size: string, others: StandLine[], stock: Stock) => missingStands([...others, { stand: size }], stock).total <= missingStands(others, stock).total

/** Dá sa tento mikrofón / systém pridať, keď ho už používajú `others`? Ostatná technika sa nestráži. */
export function pieceFree(id: string, others: (string | null)[], stock: Stock) {
  const have = stock.pieces.get(id)
  return have === undefined || others.filter((other) => other === id).length < have
}

/** Mikrofóny, ktorých je v liste viac, ako ich firma má: id → počet v liste. */
export function overusedPieces(ids: (string | null)[], stock: Stock) {
  const used = new Map<string, number>()
  for (const id of ids) if (id && stock.pieces.has(id)) used.set(id, (used.get(id) ?? 0) + 1)
  return new Map([...used].filter(([id, count]) => count > stock.pieces.get(id)!))
}

export const standText = (item: { size: MicStandSize; used: number; have: number }) => tf('{0}: v liste {1}×, vo firme len {2} ks', tx(STAND_LABELS[item.size]), item.used, item.have)

type StockLine = StandLine & { equipmentId: string | null }

/**
 * Prečo sa zmeny v tabuľke nedajú uložiť: pribudol by stojan alebo mikrofón, ktorý firma nemá voľný.
 * Čo bolo v liste nadpočetné už predtým, ukladanie neblokuje. `elsewhere` je technika vo výstupoch.
 */
export function stockProblem(before: StockLine[], after: StockLine[], elsewhere: (string | null)[], stock: Stock, nameOf: (id: string) => string) {
  const stands = missingStands(after, stock)
  if (stands.total > missingStands(before, stock).total) return stands.sizes.map(standText).join(' · ')
  const old = overusedPieces([...before.map((line) => line.equipmentId), ...elsewhere], stock)
  for (const [id, used] of overusedPieces([...after.map((line) => line.equipmentId), ...elsewhere], stock)) {
    if (used > (old.get(id) ?? stock.pieces.get(id)!)) return tf('{0}: v liste {1}×, vo firme len {2} ks. Požičaný kus napíšte ako text, napríklad „{0} požičaný“.', nameOf(id), used, stock.pieces.get(id)!)
  }
  return null
}
