import { useQuery } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { tx } from '@/lib/i18n'
import { fetchVehicles, vehicleKeys } from './api'
import { DEADLINES } from './model'
import { checkOf, isPending, readPending, VERIFIABLE } from './verify'

/** Na prehľade: termíny vozidiel, pri ktorých tento používateľ klikol na Overiť, ale nepotvrdil Overené. */
export function PendingVerifyAlert({ companyId }: { companyId: string }) {
  const vehicles = useQuery({ queryKey: vehicleKeys.list(companyId), queryFn: () => fetchVehicles(companyId) })
  const items = (vehicles.data ?? []).flatMap((vehicle) => {
    const pending = readPending(vehicle.id)
    return DEADLINES.filter(({ key }) => {
      const target = VERIFIABLE[key]
      return target && isPending(pending[target.check], checkOf(vehicle.deadlineChecks, key, vehicle[key]))
    }).map(({ key, label }) => ({ vehicle, key, label }))
  })
  if (items.length === 0) return null

  return (
    <section role="alert" aria-labelledby="pending-verify-heading" className="mb-6 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
      <h2 id="pending-verify-heading" className="mb-1 flex items-center gap-2 font-medium">
        <AlertTriangle className="size-5" aria-hidden />
        {tx('Nedokončené overenie termínov')} ({items.length})
      </h2>
      <p className="mb-2 text-sm">{tx('Overte termín poriadne a potvrďte ho tlačidlom Overené.')}</p>
      <ul className="divide-y divide-destructive/20">
        {items.map(({ vehicle, key, label }) => (
          <li key={`${vehicle.id}-${key}`}>
            <Link to={`/vehicles/${vehicle.id}`} className="flex items-center gap-2 py-2 hover:underline">
              <span className="font-medium">{vehicle.plate}</span> · {tx(label)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
