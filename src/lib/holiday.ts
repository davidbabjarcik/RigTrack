const SEEN_KEY = 'rigtrack:xmas-seen'

/** Vianočný pozdrav sa ukazuje od 20. do 26. decembra: vtedy vráti rok, inak null. */
export function christmasYear(today: string): number | null {
  const day = today.slice(5)
  return day >= '12-20' && day <= '12-26' ? Number(today.slice(0, 4)) : null
}

/** Zavretý pozdrav sa pamätá do ďalších Vianoc (len so súhlasom s funkčným ukladaním). */
export function greetingSeen(year: number) {
  try {
    return localStorage.getItem(SEEN_KEY) === String(year)
  } catch {
    return false
  }
}

export function markGreetingSeen(year: number) {
  try {
    localStorage.setItem(SEEN_KEY, String(year))
  } catch {
    // Bez úložiska sa pozdrav len skryje do obnovenia stránky.
  }
}
