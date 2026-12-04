import { Cpu } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Equipment } from '@/features/equipment/model'
import { tf, tx } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useFirmwareEntries, useFirmwareModels } from './api'
import { itemFirmware, matchesModel } from './firmware'

/** Detail techniky: zapísaná verzia firmvéru (po kusoch) a či je najnovšia. Bez sledovaného modelu a bez verzie sa neukáže. */
export function FirmwareSummary({ companyId, item }: { companyId: string; item: Equipment }) {
  const models = useFirmwareModels(companyId)
  const entries = useFirmwareEntries(companyId)
  if (!models.data || !entries.data) return null
  const model = models.data.find((candidate) => matchesModel(item, candidate))
  const firmware = itemFirmware(item, entries.data, model?.latestVersion ?? '')
  if (!model && firmware.units.every((unit) => unit.unknown)) return null
  const behind = firmware.units.filter((unit) => unit.behind).length
  const versions = [...new Set(firmware.units.map((unit) => unit.version || '–'))]

  return (
    <section className="rounded-xl border bg-surface px-4 py-3 text-sm">
      <h2 className="mb-1 flex items-center gap-2 font-medium">
        <Cpu className="size-4 text-muted-foreground" aria-hidden />
        {tx('Firmvér')}
      </h2>
      {firmware.perUnit ? (
        <p className="flex flex-wrap gap-x-3">
          {firmware.units.map((unit) => (
            <span key={unit.unit} className={cn('tabular-nums', unit.behind && 'font-semibold text-amber-700 dark:text-amber-300')}>
              #{unit.unit}: {unit.version || '–'}
            </span>
          ))}
        </p>
      ) : (
        <p className={cn('tabular-nums', behind > 0 && 'font-semibold text-amber-700 dark:text-amber-300')}>{versions.join(', ')}</p>
      )}
      {model?.latestVersion && <p className="text-muted-foreground">{behind > 0 ? tf('Najnovšia je {0} – treba aktualizovať.', model.latestVersion) : tf('Najnovšia: {0}', model.latestVersion)}</p>}
      <Link to="/equipment/firmware" className="text-accent hover:underline">{tx('Firmvér techniky')}</Link>
    </section>
  )
}
