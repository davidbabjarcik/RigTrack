import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'

/** Kým je vykreslený, odchod na inú stránku sa najprv potvrdí otázkou. */
export function LeaveGuard({ question }: { question: string }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(question)) blocker.proceed()
    else blocker.reset()
  }, [blocker, question])
  return null
}
