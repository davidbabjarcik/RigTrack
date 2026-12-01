import type { HourReading } from './api'
import type { EquipmentAttributes } from './model'

// Počítadlá hodín pri technike: hlavné (counter = '') a ľubovoľné ďalšie kolónky (Výbojka, Beh hlavy…).

export const MAIN_COUNTER_LABEL = 'Prevádzkové hodiny'
export const MAX_COUNTERS = 8
export const COUNTER_SUGGESTIONS = ['Výbojka', 'Beh hlavy', 'Beh svetla', 'Lampa', 'Laser']

const fold = (name: string) => name.trim().toLowerCase()

/** Názov hlavného počítadla (napr. „Beh hlavy“); prázdny = Prevádzkové hodiny (prekladá sa). */
export const mainCounterLabel = (attributes: EquipmentAttributes, translate: (text: string) => string = (text) => text) =>
  attributes.hoursLabel?.trim() || translate(MAIN_COUNTER_LABEL)

/** Nové počítadlo: nesmie byť prázdne ani sa volať ako hlavné alebo už existujúce (bez ohľadu na veľkosť písmen). */
export const canAddCounter = (name: string, counters: string[], mainLabel: string) =>
  fold(name) !== '' && ![MAIN_COUNTER_LABEL, mainLabel, ...counters].some((other) => fold(other) === fold(name))

/** Ďalšie počítadlá na uloženie pri technike: bez prázdnych, opakovaných a rovnakých ako hlavné. */
export function cleanCounters(names: string[], mainLabel: string) {
  const result: string[] = []
  for (const name of names) if (canAddCounter(name, result, mainLabel)) result.push(name.trim())
  return result.slice(0, MAX_COUNTERS)
}

/**
 * Ďalšie počítadlá na zobrazenie: najprv nastavené pri technike (v ich poradí), potom známe z odčítaní a práve pridané.
 * Pri rozdielnej veľkosti písmen platí názov z odčítaní (podľa neho sa hľadá história aj limity).
 */
export function mergeCounters(configured: string[], fromReadings: string[], added: string[] = []) {
  const result: string[] = []
  for (const name of [...configured, ...fromReadings, ...added]) {
    const known = fromReadings.find((other) => other === name) ?? fromReadings.find((other) => fold(other) === fold(name)) ?? name.trim()
    if (known && !result.some((other) => fold(other) === fold(known))) result.push(known)
  }
  return result
}

/** Číslo z poľa (aj s čiarkou); prázdne alebo neplatné = null. */
export function parseHours(text: string | undefined) {
  if (!text?.trim()) return null
  const value = Number(text.trim().replace(',', '.'))
  return Number.isFinite(value) && value >= 0 ? value : null
}

/** Vyplnené, ale neplatné pole (napr. text alebo záporné číslo). */
export const invalidHours = (text: string | undefined) => Boolean(text?.trim()) && parseHours(text) === null

/** Posledné odčítanie počítadla (odčítania sú od najnovších); unit undefined = ktorýkoľvek kus. */
export const latestReading = (readings: HourReading[], counter: string, unit?: number | null) =>
  readings.find((reading) => reading.counter === counter && (unit === undefined || reading.unit === unit))
