// Čiarový kód Code 128: číta ho každá čítačka aj mobil. Dvojice číslic sa zapisujú úsporne (sada C).

/** Šírky čiar a medzier pre hodnoty 0 – 105 a koniec (106). */
const WIDTHS =
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ')
const START_B = 104
const TO_C = 99
const STOP = 106

/** Prázdne miesto po stranách, bez ktorého čítačka kód nenájde (v najužších čiarach). */
export const QUIET = 10

/** Začiatok a šírka každej čiary v násobkoch najužšej a celková šírka aj s prázdnym okrajom. */
export function code128(text: string): { bars: { x: number; width: number }[]; width: number } {
  if (!/^[ -~]+$/.test(text)) throw new Error('Code 128: nepodporovaný znak')
  const digits = /(?:\d\d)+$/.exec(text)?.[0] ?? ''
  // Prepnutie na číslice sa oplatí až od štyroch.
  const tail = digits.length >= 4 ? digits : ''
  const head = text.slice(0, text.length - tail.length)
  const values = [START_B, ...[...head].map((char) => char.charCodeAt(0) - 32)]
  if (tail) values.push(TO_C, ...tail.match(/\d\d/g)!.map(Number))
  const check = values.reduce((sum, value, index) => sum + value * Math.max(1, index), 0) % 103
  const bars: { x: number; width: number }[] = []
  let x = QUIET
  for (const value of [...values, check, STOP]) {
    ;[...WIDTHS[value]].forEach((size, index) => {
      if (index % 2 === 0) bars.push({ x, width: Number(size) })
      x += Number(size)
    })
  }
  return { bars, width: x + QUIET }
}
