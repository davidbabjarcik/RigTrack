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

type Detector = { detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]> }
type DetectorClass = { new (options: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> }

/** Čiarové a 2D kódy na štítku – len kde ich prehliadač vie čítať sám (Android Chrome). */
async function readCodes(image: ImageBitmap) {
  const Native = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector
  if (!Native) return []
  try {
    const formats = (await Native.getSupportedFormats?.()) ?? []
    if (formats.length === 0) return []
    return (await new Native({ formats }).detect(image)).map((code) => code.rawValue)
  } catch {
    return []
  }
}

/** Fotka zmenšená na rozumnú veľkosť a v odtieňoch sivej – text sa tak číta rýchlejšie a spoľahlivejšie. */
function prepare(image: ImageBitmap) {
  const scale = Math.min(1, 2000 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const context = canvas.getContext('2d')!
  context.filter = 'grayscale(1) contrast(1.4)'
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** Text z fotky – tesseract.js zo súborov appky (priečinok tesseract/), nie z CDN. */
async function readText(image: ImageBitmap) {
  const { createWorker, OEM } = await import('tesseract.js')
  const path = `${import.meta.env.BASE_URL}tesseract`
  const worker = await createWorker('eng', OEM.LSTM_ONLY, { workerPath: `${path}/worker.min.js`, corePath: path, langPath: path, workerBlobURL: false })
  try {
    return (await worker.recognize(prepare(image))).data.text
  } finally {
    await worker.terminate()
  }
}

/** MAC adresy z fotky štítku: najprv kódy (presné), potom text. */
export async function readMacsFromImage(file: Blob) {
  const image = await createImageBitmap(file)
  try {
    const fromCodes = findMacs((await readCodes(image)).join('\n'), { bare: true })
    const fromText = findMacs(await readText(image))
    return [...new Set([...fromCodes, ...fromText])]
  } finally {
    image.close()
  }
}
