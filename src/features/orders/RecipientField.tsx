import { useId } from 'react'
import { Field } from '@/components/ui/field'
import { toWhom, useRecipients, type Whom } from './recipients'
import { tx } from '@/lib/i18n'

/** Pre koho sa nakupovalo: človek z firmy, firma alebo osoba z kontaktov, prípadne meno napísané ručne. */
export function RecipientField({ companyId, value, onChange, error, className }: { companyId: string; value: Whom; onChange: (value: Whom) => void; error?: string; className?: string }) {
  const known = useRecipients(companyId)
  const listId = useId()
  return (
    <div className={className}>
      <Field label={tx('Pre koho')} list={listId} maxLength={120} autoComplete="off" value={value.whom} error={error} onChange={(event) => onChange(toWhom(event.target.value, known))} />
      <p className="mt-1.5 text-xs text-muted-foreground">
        {value.partnerId ? tx('Prepojené s firmou z kontaktov.') : tx('Vyberte človeka z firmy, firmu alebo osobu z kontaktov, prípadne napíšte meno.')}
      </p>
      <datalist id={listId}>
        {known.map((recipient, index) => (
          <option key={index} value={recipient.whom}>
            {recipient.hint}
          </option>
        ))}
      </datalist>
    </div>
  )
}
