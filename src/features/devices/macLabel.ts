/**
 * MAC adresy z textu štítku alebo čiarového kódu. Čítanie prebieha celé v prehliadači – fotka sa nikam neposiela.
 */

// Znaky, ktoré čítanie textu často zamení za číslice v hexadecimálnom zápise.
const OCR_FIX: Record<string, string> = { O: '0', Q: '0', I: '1', L: '1' }
const HEX = '[0-9A-FOQIL]'
const SEPARATED = new RegExp(`(?<![0-9A-Z])${HEX}{2}([:\\-. ])(?:${HEX}{2}\\1){4}${HEX}{2}(?![0-9A-Z])`, 'g')
const DOTTED = new RegExp(`(?<![0-9A-Z.])${HEX}{4}\\.${HEX}{4}\\.${HEX}{4}(?![0-9A-Z.])`, 'g')
const BARE = /(?<![0-9A-Z])[0-9A-F]{12}(?![0-9A-Z])/g

/** Broadcast, multicast a samé nuly nie sú adresy zariadenia. */
export function isDeviceMac(mac: string) {
  const first = parseInt(mac.slice(0, 2), 16)
  return mac !== '00:00:00:00:00:00' && (first & 1) === 0
}

const format = (raw: string) => {
  const hex = [...raw.toUpperCase()].map((char) => OCR_FIX[char] ?? char).join('').replace(/[^0-9A-F]/g, '')
  return hex.length === 12 ? hex.match(/.{2}/g)!.join(':') : null
}

/**
 * Nájde MAC adresy v texte (v poradí, bez duplikátov). Zápis s oddeľovačmi (00:1A:…, 00-1A-…, 001a.2b3c.4d5e) sa berie vždy;
 * 12 znakov bez oddeľovačov len z čiarového kódu alebo z riadku, kde je napísané MAC – inak to býva sériové číslo.
 */
export function findMacs(text: string, { bare = false }: { bare?: boolean } = {}) {
  const found: string[] = []
  for (const line of text.toUpperCase().split(/\r?\n/)) {
    const allowBare = bare || /\bMAC\b|\bADDR|\bETH|\bWLAN|\bLAN\b/.test(line)
    const matches = [...line.matchAll(SEPARATED), ...line.matchAll(DOTTED), ...(allowBare ? line.matchAll(BARE) : [])].sort((a, b) => a.index - b.index)
    for (const match of matches) {
      const mac = format(match[0])
      if (mac && isDeviceMac(mac) && !found.includes(mac)) found.push(mac)
    }
  }
  return found
}

/** MAC adresy z fotky štítku: najprv kódy (presné), potom text. */
export async function readMacsFromImage(file: Blob) {
  const { readPhoto } = await import('@/features/scan/photoText')
  const { codes, text } = await readPhoto(file)
  return [...new Set([...findMacs(codes.join('\n'), { bare: true }), ...findMacs(text)])]
}
