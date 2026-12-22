import { TreePine } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { onConsentChange, readConsent } from '@/lib/consent'
import { todayIso } from '@/lib/format'
import { christmasYear, greetingSeen, markGreetingSeen } from '@/lib/holiday'
import { tf, tx } from '@/lib/i18n'

/** Vianočný pozdrav po otvorení appky, raz za sviatky. */
export function HolidayGreeting() {
  const year = christmasYear(todayIso())
  const [closed, setClosed] = useState(() => year !== null && greetingSeen(year))
  // Kým je otvorená lišta s voľbou ukladania, pozdrav počká – dve okná cez seba by zavadzali.
  const [decided, setDecided] = useState(() => readConsent() !== null)
  useEffect(() => {
    const stop = onConsentChange(() => setDecided(readConsent() !== null))
    return () => {
      stop()
    }
  }, [])

  if (year === null || closed || !decided) return null
  const close = () => {
    markGreetingSeen(year)
    setClosed(true)
  }
  return (
    <dialog
      ref={(node) => {
        if (node && !node.open) node.showModal()
      }}
      aria-labelledby="holiday-title"
      className="m-auto w-[min(24rem,calc(100%-2rem))] rounded-2xl border bg-surface p-6 text-center text-foreground shadow-2xl backdrop:bg-black/60 print:hidden"
      onClose={close}
    >
      <TreePine className="mx-auto size-10 text-accent" aria-hidden />
      <h2 id="holiday-title" className="mt-3 text-lg font-semibold">{tf('Šťastné a veselé Vianoce {0}', year)}</h2>
      <p className="mt-2 text-sm">{tx('Prajeme vám pokojné sviatky a zaslúžený oddych. Nech v novom roku všetko hrá a svieti.')}</p>
      <p className="mt-3 text-sm text-muted-foreground">{tx('Váš RigTrack')}</p>
      <Button className="mt-5 w-full" onClick={close}>{tx('Zavrieť')}</Button>
    </dialog>
  )
}
