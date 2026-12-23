// Tabuľka na písanie a vkladanie z Excelu / Google tabuliek: rozbor schránky, vloženie do riadkov a čo uložiť.

export type SheetColumn<T> = {
  key: string
  label: string
  kind: 'text' | 'check' | 'select'
  /** Nadpisy v cudzej tabuľke (malé písmená bez diakritiky) – podľa nich sa stĺpec rozpozná pri vkladaní. */
  aliases: string[]
  value: (row: T) => string
  /** Prečíta napísaný alebo vložený text a vráti upravený riadok. */
  update: (row: T, text: string) => T
  options?: { value: string; label: string }[]
  /** Možnosti, ktoré sa v riadku nedajú vybrať (napr. už nie je voľný stojan); `suffix` sa dopíše k názvu. */
  blocked?: { suffix: string; test: (value: string, others: T[]) => boolean }
  suggestions?: string[]
  maxLength?: number
  numeric?: boolean
  /** Najmenšia šírka políčka (trieda Tailwindu). */
  className?: string
  /** Pri vkladaní sa použije až po ostatných stĺpcoch (dopĺňa do nich). */
  late?: boolean
}

/** `auto` = riadok vytvorený len pohybom (Enter za posledným) – kým sa doň nič nezapíše, neuloží sa. */
export type SheetRow<T> = { key: string; id: string | null; data: T; auto?: boolean }

export type SheetChanges<T> = { insert: T[]; update: { id: string; data: T }[]; remove: string[] }

export const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/\s+/g, ' ').trim()

/** Prvé celé číslo v texte („CH 12“, „3.“) obmedzené na rozsah; inak null. */
export function intFrom(text: string, min: number, max: number) {
  const match = /\d+/.exec(text)
  return match ? Math.min(max, Math.max(min, Number(match[0]))) : null
}

/** Zaškrtnuté: hocičo okrem prázdneho, nuly, „nie“ a pomlčky („x“, „48V“, „áno“). */
export const checkFrom = (text: string) => !['', '0', 'no', 'nie', 'n', 'false', '-', '–', '—', 'off'].includes(plain(text))

/** Koniec bunky v úvodzovkách (ako ich pridá Excel okolo bunky s novým riadkom), inak -1. */
function closingQuote(text: string, start: number) {
  for (let index = start + 1; index < text.length; index++) {
    if (text[index] !== '"') continue
    if (text[index + 1] === '"') index++
    else return index + 1 === text.length || '\t\r\n'.includes(text[index + 1]) ? index : -1
  }
  return -1
}

/** Bunky skopírované z tabuľky: riadky a tabulátory. */
export function parseTsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    const end = char === '"' && cell === '' ? closingQuote(text, index) : -1
    if (end > 0) {
      cell = text.slice(index + 1, end).replace(/""/g, '"')
      index = end
    } else if (char === '\t') {
      row.push(cell)
      cell = ''
    } else if (char === '\n') {
      rows.push([...row, cell])
      row = []
      cell = ''
    } else if (char !== '\r') cell += char
  }
  if (cell !== '' || row.length > 0) rows.push([...row, cell])
  return rows.map((cells) => cells.map((value) => value.replace(/\s+/g, ' ').trim()))
}

/**
 * Prvý riadok ako nadpisy: pre každú bunku číslo stĺpca tabuľky (alebo null). Za nadpisy sa berie, keď sedia aspoň
 * dva názvy (pri jedinom stĺpci ten jeden); inak vráti null a vkladá sa podľa poradia.
 */
export function headerColumns<T>(first: string[], columns: SheetColumn<T>[]) {
  const used = new Set<number>()
  const map = first.map((cell) => {
    const name = plain(cell)
    const found = name ? columns.findIndex((column, index) => !used.has(index) && column.aliases.includes(name)) : -1
    if (found < 0) return null
    used.add(found)
    return found
  })
  return used.size >= 2 || (first.length === 1 && used.size === 1) ? map : null
}

/** Vloží bloky buniek od daného políčka; chýbajúce riadky pridá. */
export function applyPaste<T>(
  rows: SheetRow<T>[],
  columns: SheetColumn<T>[],
  at: { row: number; col: number },
  matrix: string[][],
  create: (previous: T | undefined) => T,
  newKey: () => string,
): SheetRow<T>[] {
  const header = matrix.length > 1 ? headerColumns(matrix[0], columns) : null
  const result = [...rows]
  matrix.slice(header ? 1 : 0).forEach((cells, offset) => {
    const index = at.row + offset
    while (result.length <= index) result.push({ key: newKey(), id: null, data: create(result.at(-1)?.data) })
    const targets = cells
      .map((text, position) => ({ column: header ? header[position] : at.col + position, text }))
      .filter((target): target is { column: number; text: string } => typeof target.column === 'number' && target.column < columns.length)
      .sort((a, b) => Number(columns[a.column].late ?? false) - Number(columns[b.column].late ?? false) || a.column - b.column)
    result[index] = { ...result[index], auto: false, data: targets.reduce((data, target) => columns[target.column].update(data, target.text), result[index].data) }
  })
  return result
}

/**
 * Tabuľka veľká ako pult: doplní prázdne riadky pre chýbajúce čísla 1..count. Predošlé nedotknuté prázdne riadky
 * najprv odíde, riadky s údajmi ostávajú (aj nad `count`).
 */
export function fillTo<T>(rows: SheetRow<T>[], count: number, numberOf: (row: T) => number, create: (number: number) => T, newKey: () => string): SheetRow<T>[] {
  const kept = rows.filter((row) => !row.auto)
  const used = new Set(kept.map((row) => numberOf(row.data)))
  const added: SheetRow<T>[] = []
  for (let number = 1; number <= count; number++) if (!used.has(number)) added.push({ key: newKey(), id: null, data: create(number), auto: true })
  return [...kept, ...added].sort((a, b) => (numberOf(a.data) || Infinity) - (numberOf(b.data) || Infinity))
}

/** Čo treba uložiť: nové (nie prázdne) riadky, zmenené a odstránené. */
export function sheetChanges<T>(original: SheetRow<T>[], current: SheetRow<T>[], isBlank: (data: T) => boolean): SheetChanges<T> {
  const before = new Map(original.flatMap((row) => (row.id ? [[row.id, JSON.stringify(row.data)] as const] : [])))
  const kept = new Set(current.map((row) => row.id))
  return {
    insert: current.filter((row) => !row.id && !row.auto && !isBlank(row.data)).map((row) => row.data),
    update: current.flatMap((row) => (row.id && before.get(row.id) !== JSON.stringify(row.data) ? [{ id: row.id, data: row.data }] : [])),
    remove: [...before.keys()].filter((id) => !kept.has(id)),
  }
}

export const hasChanges = (changes: SheetChanges<unknown>) => changes.insert.length + changes.update.length + changes.remove.length > 0
