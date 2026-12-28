// Čítačka čiarových kódov alebo RFID sa k počítaču aj mobilu hlási ako klávesnica: rýchlo „napíše“ kód a stlačí Enter.
import { useEffect, useRef } from 'react'

export type ReaderKey = { key: string; code: string; shift: boolean }

// Čo znamená fyzický kláves na americkej klávesnici – tú čítačky napodobňujú, kým sa neprestavia.
const PLAIN: Record<string, string> = { Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Backquote: '`', Comma: ',', Period: '.', Slash: '/', Space: ' ' }
const SHIFTED: Record<string, string> = { Minus: '_', Equal: '+', BracketLeft: '{', BracketRight: '}', Backslash: '|', Semicolon: ':', Quote: '"', Backquote: '~', Comma: '<', Period: '>', Slash: '?', Space: ' ' }
const SHIFTED_DIGITS = ')!@#$%^&*('

function american({ key, code, shift }: ReaderKey) {
  const letter = /^Key([A-Z])$/.exec(code)?.[1]
  if (letter) return shift ? letter : letter.toLowerCase()
  const digit = /^Digit(\d)$/.exec(code)?.[1]
  if (digit) return shift ? SHIFTED_DIGITS[Number(digit)] : digit
  return (shift ? SHIFTED : PLAIN)[code] ?? key
}

/**
 * Text z čítačky. Na slovenskej klávesnici by z číslic boli „+ľščť“ a Y by sa vymenilo so Z – ak číselný rad
 * bez Shiftu nepíše číslice, berie sa rozloženie, ktoré čítačka naozaj použila.
 */
export function readerText(keys: ReaderKey[]) {
  const otherLayout = keys.some((item) => /^Digit\d$/.test(item.code) && !item.shift && !/^\d$/.test(item.key))
  return keys.map((item) => (otherLayout ? american(item) : item.key)).join('')
}

/** Počúva čítačku na celej stránke (netreba ťuknúť do poľa). Písanie do poľa nechá na pokoji. */
export function useReaderInput(onText: (text: string) => void) {
  const handler = useRef(onText)
  useEffect(() => {
    handler.current = onText
  })
  useEffect(() => {
    let keys: ReaderKey[] = []
    let timer = 0
    const flush = () => {
      window.clearTimeout(timer)
      const text = readerText(keys)
      keys = []
      if (text.trim().length >= 3) handler.current(text)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return
      if ((event.key === 'Enter' || event.key === 'Tab') && keys.length > 0) {
        // Enter z čítačky nesmie stlačiť tlačidlo, ktoré je práve vybrané.
        event.preventDefault()
        event.stopPropagation()
        flush()
        return
      }
      if (event.key.length !== 1 || (event.key === ' ' && keys.length === 0)) return
      event.preventDefault()
      keys.push({ key: event.key, code: event.code, shift: event.shiftKey })
      // Niektoré čítačky Enter neposielajú: kód sa skončil, keď chvíľu nič neprišlo.
      window.clearTimeout(timer)
      timer = window.setTimeout(flush, 400)
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [])
}
