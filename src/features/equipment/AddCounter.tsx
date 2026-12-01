import { Plus } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { tx } from '@/lib/i18n'
import { canAddCounter, COUNTER_SUGGESTIONS, MAX_COUNTERS } from './hours'

/** Pridanie ďalšej kolónky (počítadla) pri odčítaní hodín, napr. Výbojka popri behu hlavy. */
export function AddCounter({ counters, mainLabel, onAdd }: { counters: string[]; mainLabel: string; onAdd: (name: string) => void }) {
  const list = useId()
  const [name, setName] = useState('')
  const allowed = canAddCounter(name, counters, mainLabel)
  const add = () => {
    if (!allowed) return
    onAdd(name.trim())
    setName('')
  }
  if (counters.length >= MAX_COUNTERS) return null
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Field
        label={tx('Názov novej kolónky')}
        hideLabel
        placeholder={tx('nová kolónka, napr. Výbojka')}
        maxLength={40}
        className="sm:w-64"
        list={list}
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          // Enter pridá kolónku, neodošle celé odčítanie.
          if (event.key !== 'Enter') return
          event.preventDefault()
          add()
        }}
      />
      <datalist id={list}>
        {COUNTER_SUGGESTIONS.filter((option) => canAddCounter(option, counters, mainLabel)).map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>
      <Button variant="outline" size="sm" disabled={!allowed} onClick={add}>
        <Plus className="size-4" aria-hidden />
        {tx('Pridať kolónku')}
      </Button>
    </div>
  )
}
