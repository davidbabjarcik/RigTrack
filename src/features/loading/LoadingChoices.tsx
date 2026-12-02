import { DoorOpen, Pin } from 'lucide-react'
import { useState } from 'react'
import { tf, tx } from '@/lib/i18n'
import type { CargoSpace } from './model'
import { SPOTS, withPlace, withVehicle, type LoadPrefs } from './prefs'


/** Najviac riadkov naraz; zvyšok po „Ukázať všetko“. Nastavené kusy sú vždy hore. */
const SHOWN = 8

type Props = {
  /** Kúsky na výber: kľúč (id case alebo „eq:<id>“) a názov. */
  choices: [string, string][]
  spaces: CargoSpace[]
  prefs: LoadPrefs
  canEdit: boolean
  onChange: (next: LoadPrefs) => void
}

/** Kde má ktorý kus byť: pri kabíne / hocikde / pri dverách, a voliteľne v ktorom vozidle. */
export function LoadingChoices({ choices, spaces, prefs, canEdit, onChange }: Props) {
  const [all, setAll] = useState(false)
  const isSet = (key: string) => key in prefs.places || key in prefs.vehicles
  const sorted = [...choices].sort((a, b) => Number(isSet(b[0])) - Number(isSet(a[0])))
  const rows = canEdit ? (all ? sorted : sorted.slice(0, Math.max(SHOWN, sorted.filter(([key]) => isSet(key)).length))) : sorted.filter(([key]) => isSet(key))
  if (!canEdit && rows.length === 0) return null

  return (
    <fieldset className="mt-3">
      <legend className="mb-1 text-sm font-medium">{tx('Poradie a vozidlá')}</legend>
      <p className="mb-2 text-xs text-muted-foreground">
        {tx('Pri dverách = naloží sa posledné a na mieste (alebo na ďalšom evente) sa vyloží prvé, napr. pódium či hliník. Pri kabíne = vyloží sa posledné. Voľby vidí celý tím.')}
      </p>
      <ul className="divide-y rounded-lg border">
        {rows.map(([key, name]) => {
          const spot = prefs.places[key] ?? null
          const vehicleId = prefs.vehicles[key] ?? ''
          const vehicleName = spaces.find((space) => space.id === vehicleId)?.name
          return (
            <li key={key} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2">
              <span className="min-w-0 flex-1 basis-40 truncate text-sm font-medium" title={name}>
                {name}
              </span>
              {canEdit ? (
                <>
                  <div role="group" aria-label={tf('Miesto: {0}', name)} className="flex overflow-hidden rounded-lg border text-xs">
                    {SPOTS.map((option) => (
                      <button
                        key={option.label}
                        type="button"
                        title={tx(option.hint)}
                        aria-pressed={spot === option.id}
                        onClick={() => onChange(withPlace(prefs, key, option.id))}
                        className={spot === option.id ? 'bg-primary px-2.5 py-1 font-medium text-primary-foreground' : 'px-2.5 py-1 text-muted-foreground hover:bg-muted'}
                      >
                        {tx(option.label)}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label={tf('Vozidlo: {0}', name)}
                    value={vehicleId}
                    onChange={(event) => onChange(withVehicle(prefs, key, event.target.value || null))}
                    className="h-7 max-w-48 rounded-lg border bg-surface px-2 text-xs"
                  >
                    <option value="">{tx('Vozidlo podľa výpočtu')}</option>
                    {spaces.map((space) => (
                      <option key={space.id} value={space.id}>
                        {space.name}
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {spot && (
                    <span className="inline-flex items-center gap-1">
                      <DoorOpen className="size-3.5" aria-hidden />
                      {tx(SPOTS.find((option) => option.id === spot)!.label)}
                    </span>
                  )}
                  {vehicleName && (
                    <span className="inline-flex items-center gap-1">
                      <Pin className="size-3.5" aria-hidden />
                      {vehicleName}
                    </span>
                  )}
                </span>
              )}
            </li>
          )
        })}
      </ul>
      {canEdit && sorted.length > rows.length && (
        <button type="button" onClick={() => setAll(true)} className="mt-1.5 text-sm text-accent hover:underline">
          {tf('Ukázať všetko ({0})', sorted.length)}
        </button>
      )}
    </fieldset>
  )
}
