import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/** Iná stránka začína hore. Tlačidlo späť a zmeny na tej istej stránke (karty, filtre v adrese) pozíciu nechajú. */
export function useScrollTopOnNavigate() {
  const { pathname } = useLocation()
  const type = useNavigationType()
  const last = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (last.current !== pathname && type !== 'POP') window.scrollTo(0, 0)
    last.current = pathname
  }, [pathname, type])
}
