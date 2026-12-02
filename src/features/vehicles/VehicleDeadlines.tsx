import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, BadgeCheck, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { formatDate, todayIso } from '@/lib/format'
import { tf, tx } from '@/lib/i18n'
import { errorDetail } from '@/lib/supabase/errors'
import { vehicleKeys, verifyVehicleDeadline } from './api'
import { DeadlineLine } from './DeadlineBadge'
import { DEADLINES, vehicleDeadlines, type DeadlineKey, type Vehicle } from './model'
import { checkOf, cleanPlate, isPending, readPending, VERIFIABLE, verifyUrl, writePending, type CheckKey, type PendingChecks } from './verify'

/**
 * Termíny vozidla. Pri STK, EK, PZP a diaľničnej známke: Overiť otvorí oficiálnu stránku (CAPTCHA vyrieši človek),
 * Overené potvrdí dátum – pri termíne potom malým písmom kto a kedy overil.
 */
export function VehicleDeadlines({ companyId, vehicle, canEdit }: { companyId: string; vehicle: Vehicle; canEdit: boolean }) {
  const queryClient = useQueryClient()
  const today = todayIso()
  const [editing, setEditing] = useState<DeadlineKey | null>(null)
  const [date, setDate] = useState('')
  const [copied, setCopied] = useState(false)
  // Kliknuté Overiť bez potvrdenia – kým sa nepotvrdí, svieti červené upozornenie (len pre toho, kto môže potvrdiť).
  const [pending, setPending] = useState<PendingChecks>(() => (canEdit ? readPending(vehicle.id) : {}))
  const updatePending = (key: CheckKey, day: string | null) => {
    setPending((current) => {
      const next = { ...current }
      if (day) next[key] = day
      else delete next[key]
      writePending(vehicle.id, next)
      return next
    })
  }
  const verify = useMutation({
    mutationFn: (key: DeadlineKey) => verifyVehicleDeadline(vehicle.id, VERIFIABLE[key]!.check, date),
    onSuccess: async (_data, key) => {
      setEditing(null)
      updatePending(VERIFIABLE[key]!.check, null)
      await queryClient.invalidateQueries({ queryKey: vehicleKeys.list(companyId) })
    },
  })
  const filled = vehicleDeadlines(vehicle, today)
  // Overiteľné termíny sa ukážu aj nezadané – dátum sa dá doplniť priamo po overení.
  const rows = [
    ...filled.map((deadline) => ({ key: deadline.key, deadline })),
    ...DEADLINES.filter(({ key }) => !vehicle[key] && VERIFIABLE[key]).map(({ key, label }) => ({ key, deadline: null, label })),
  ]
  if (filled.length === 0 && !canEdit) {
    return <p className="rounded-xl border border-dashed bg-surface p-4 text-sm text-muted-foreground">{tx('Žiadne termíny nie sú zadané. Doplníte ich v úprave vozidla.')}</p>
  }

  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-surface">
      {rows.map((row) => {
        const target = VERIFIABLE[row.key]
        const check = checkOf(vehicle.deadlineChecks, row.key, vehicle[row.key])
        const open = editing === row.key
        const unfinished = canEdit && !!target && isPending(pending[target.check], check)
        return (
          <li key={row.key} className="px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                {row.deadline ? (
                  <DeadlineLine deadline={row.deadline} className="font-medium" />
                ) : (
                  <span className="text-muted-foreground">
                    {tx(DEADLINES.find((item) => item.key === row.key)!.label)} · {tx('nezadané')}
                  </span>
                )}
                {target && row.deadline && (
                  <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    {check ? (
                      <>
                        <BadgeCheck className="size-3.5 text-emerald-600" aria-hidden />
                        {[tf('overené {0}', formatDate(check.on)), check.byName].filter(Boolean).join(' · ')}
                      </>
                    ) : (
                      tx('neoverené')
                    )}
                  </span>
                )}
              </div>
              {target && !open && (
                <div className="flex flex-wrap gap-2">
                  <a
                    href={verifyUrl(target.site, vehicle.plate)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-sm hover:bg-muted"
                    onClick={() => {
                      if (canEdit) updatePending(target.check, today)
                      // eznamka.sk sa nedá otvoriť s EČV – skopíruje sa, stačí ho tam vložiť.
                      if (target.site !== 'vignette') return
                      void navigator.clipboard?.writeText(cleanPlate(vehicle.plate)).then(() => setCopied(true), () => setCopied(false))
                    }}
                  >
                    <ExternalLink className="size-3.5" aria-hidden />
                    {tx('Overiť')}
                  </a>
                  {canEdit && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        verify.reset()
                        setDate(vehicle[row.key] ?? '')
                        setEditing(row.key)
                      }}
                    >
                      <BadgeCheck className="size-4" aria-hidden />
                      {tx('Overené')}
                    </Button>
                  )}
                </div>
              )}
            </div>
            {unfinished && !open && (
              <p role="alert" className="mt-2 flex items-start gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 px-2.5 py-1.5 text-sm font-medium text-destructive">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {tx('Overenie nie je dokončené – overte termín poriadne a potvrďte ho tlačidlom Overené.')}
              </p>
            )}
            {target?.site === 'vignette' && copied && !open && <p className="mt-1 text-xs text-muted-foreground">{tf('EČV {0} je skopírované – vložte ho na stránke eznamka.sk.', cleanPlate(vehicle.plate))}</p>}
            {open && (
              <form
                className="mt-2 flex flex-wrap items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (date) verify.mutate(row.key)
                }}
              >
                <Field label={tx('Platí do (podľa overenia)')} type="date" required className="w-48" value={date} onChange={(event) => setDate(event.target.value)} />
                <Button type="submit" size="sm" disabled={!date || verify.isPending}>
                  {verify.isPending ? tx('Ukladám…') : tx('Potvrdiť')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                  {tx('Zrušiť')}
                </Button>
                {verify.isError && (
                  <p role="alert" className="w-full text-sm text-destructive">
                    {tx('Overenie sa nepodarilo uložiť.')} {errorDetail(verify.error)}
                  </p>
                )}
              </form>
            )}
          </li>
        )
      })}
    </ul>
  )
}
