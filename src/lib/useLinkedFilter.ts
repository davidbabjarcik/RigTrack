import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Filter zoznamu, ktorý sa dá nastaviť odkazom (z prehľadu napr. /equipment?kind=cable).
 * Odkaz s parametrami začína od čistého filtra, bez nich platí zapamätaný.
 * Parametre `consumed` potom z adresy zmiznú, aby návrat späť neprepísal to, čo si človek medzitým zmenil.
 */
export function useLinkedFilter<T>(fromLink: (params: URLSearchParams) => T | null, saved: () => T, consumed: readonly string[]) {
  const [params, setParams] = useSearchParams()
  const linked = fromLink(params)
  const [initial] = useState<T>(() => linked ?? saved())
  const [filter, setFilter] = useState<T>(initial)
  // Odkaz kliknutý na stránke, ktorá je už otvorená (napr. z oznámení), filter tiež nastaví.
  const link = linked ? params.toString() : ''
  const [applied, setApplied] = useState(link)
  if (link !== applied) {
    setApplied(link)
    if (linked) setFilter(linked)
  }
  useEffect(() => {
    if (!consumed.some((key) => params.has(key))) return
    const next = new URLSearchParams(params)
    for (const key of consumed) next.delete(key)
    setParams(next, { replace: true })
  }, [params, setParams, consumed])
  return { filter, setFilter, initial, params }
}
