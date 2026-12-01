import { Plus, Trash2 } from 'lucide-react'
import { useId } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { tf, tx } from '@/lib/i18n'
import { COUNTER_SUGGESTIONS, MAX_COUNTERS } from './hours'
import type { EquipmentFormValues } from './model'

/** Ktoré počítadlá sa pri technike sledujú: názov hlavného a ďalšie kolónky (napr. beam: Beh hlavy + Výbojka). */
export function HourCountersFields() {
  const { control, register, setValue, formState } = useFormContext<EquipmentFormValues>()
  const counters = useWatch({ control, name: 'hourCounters' }) ?? []
  const list = useId()
  const update = (next: string[]) => setValue('hourCounters', next, { shouldDirty: true, shouldValidate: true })
  return (
    <div className="flex flex-col gap-3 sm:col-span-2">
      <datalist id={list}>
        {COUNTER_SUGGESTIONS.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>
      <Field label={tx('Hlavné počítadlo')} maxLength={40} list={list} placeholder={tx('Prevádzkové hodiny')} error={formState.errors.hoursLabel?.message} className="sm:max-w-sm" {...register('hoursLabel')} />
      {counters.map((name, index) => (
        <div key={index} className="flex items-end gap-2">
          <Field
            label={tf('Ďalšie počítadlo {0}', index + 1)}
            maxLength={40}
            list={list}
            placeholder={tx('napr. Výbojka')}
            className="min-w-0 flex-1 sm:max-w-sm"
            value={name}
            onChange={(event) => update(counters.map((other, position) => (position === index ? event.target.value : other)))}
          />
          <Button variant="ghost" size="sm" aria-label={tf('Odobrať počítadlo {0}', name || index + 1)} onClick={() => update(counters.filter((_, position) => position !== index))}>
            <Trash2 className="size-4" aria-hidden />
          </Button>
        </div>
      ))}
      {counters.length < MAX_COUNTERS && (
        <div>
          <Button variant="outline" size="sm" onClick={() => update([...counters, ''])}>
            <Plus className="size-4" aria-hidden />
            {tx('Pridať kolónku')}
          </Button>
        </div>
      )}
      <p className="text-sm text-muted-foreground">
        {tx('Napr. beam: Beh hlavy + Výbojka, zosilňovač alebo iné svetlo: len hlavné počítadlo. Zapísané odčítania ostanú aj po odobratí kolónky. Limit hodín sa na kolónku viaže rovnakým názvom.')}
      </p>
    </div>
  )
}
