/** Čo sa dá vytiahnuť z textu štítku alebo displeja: sériové číslo a stav počítadla hodín. */

import { findMacs } from '@/features/devices/macLabel'

// „S/N“, „SN“, „Serial No.“, „Ser. Nr.“, „Seriennummer“, „Sériové číslo“, „Výr. č.“ …
const SERIAL_LABEL = /(?:^|[^A-Z0-9])(?:S\s?\/\s?N|SN|SER(?:IAL)?\.?(?:\s*(?:NO|NUMBER|NR|NUM|#)\.?)?|SERIENNUMMER|S[EÉ]RIOV[EÉ]\s+[CČ][IÍ]SLO|V[YÝ]R\.?\s*[CČ]\.?)\s*[:.#=-]?\s*/i
const TOKEN = /^[A-Z0-9][A-Z0-9\-/.]{3,39}/i

const clean = (value: string) => value.replace(/[.\-/]+$/, '').toUpperCase()
const looksLikeSerial = (value: string) => /^[A-Z0-9][A-Z0-9\-/.]{3,39}$/i.test(value) && /\d/.test(value) && !findMacs(value, { bare: true }).length

/**
 * Sériové čísla: hodnota za „S/N“, „Serial No.“ a podobne (aj na ďalšom riadku, keď je popis samostatne),
 * potom obsah čiarových kódov, ktorý vyzerá ako sériové číslo. Bez popisu z textu nehádame – býva tam model či dátum.
 */
export function findSerials(text: string, codes: string[] = []) {
  const found: string[] = []
  const add = (value: string) => {
    const serial = clean(value)
    if (looksLikeSerial(serial) && !found.includes(serial)) found.push(serial)
  }
  const lines = text.split(/\r?\n/).map((line) => line.trim())
  lines.forEach((line, index) => {
    const match = SERIAL_LABEL.exec(line)
    if (!match) return
    const rest = line.slice(match.index + match[0].length)
    const token = TOKEN.exec(rest)?.[0] ?? (rest.trim() === '' ? TOKEN.exec(lines[index + 1] ?? '')?.[0] : undefined)
    if (token) add(token)
  })
  for (const code of codes) {
    const labelled = SERIAL_LABEL.exec(code)
    if (labelled) add(TOKEN.exec(code.slice(labelled.index + labelled[0].length))?.[0] ?? '')
    else if (!/^[a-z]+:\/\//i.test(code)) add(code.trim())
  }
  return found.slice(0, 6)
}

// Počítadlo hodín: „Lamp hours 1 234“, „Total: 1234 h“, „Betriebsstunden 1234“, „1234:56“ (hodiny:minúty).
const HOURS_LABEL = /hour|hrs|\bh\b|hod|lamp|lampa|run|operat|total|celkom|std|stunden|uptime|time/i
const NUMBER = /(?<![\d.,])(\d{1,3}(?:[ .,]\d{3})+|\d{1,7})(?:[.,](\d))?(?::[0-5]\d)?(?![\d])/g

/**
 * Kandidáti na stav počítadla (v hodinách): najprv čísla v riadku s „hours“, „h“, „lamp“ a pod., potom ostatné.
 * Desatinná časť sa zachová (1234,5 h), minúty v zápise 1234:56 sa zahodia.
 */
export function findHourReadings(text: string) {
  const labelled: number[] = []
  const other: number[] = []
  for (const line of text.split(/\r?\n/)) {
    const target = HOURS_LABEL.test(line) ? labelled : other
    for (const match of line.matchAll(NUMBER)) {
      const whole = Number(match[1].replace(/[ .,]/g, ''))
      const value = match[2] ? whole + Number(match[2]) / 10 : whole
      if (value > 0 && value < 1_000_000) target.push(value)
    }
  }
  return [...new Set([...labelled, ...other])].slice(0, 6)
}
