import type { StockEffect } from './model'
import { tf, tx } from '@/lib/i18n'

/** Čo odíde z techniky, keď nákup nebol pre nás, a voľba nechať ju tak. */
export function StockEffects({ effects, allowed, checked, onChange }: { effects: StockEffect[]; allowed: boolean; checked: boolean; onChange: (checked: boolean) => void }) {
  if (effects.length === 0) return null
  if (!allowed) return <p className="text-sm text-muted-foreground">{tx('Technika z tohto nákupu ostane v evidencii. Odobrať ju môže ten, kto smie techniku upravovať a mazať.')}</p>
  return (
    <div className="text-sm">
      <label className="flex items-center gap-2 font-medium">
        <input type="checkbox" className="size-4" checked={checked} onChange={(event) => onChange(event.target.checked)} />
        {tx('Odobrať aj z techniky')}
      </label>
      {checked && (
        <>
          <ul className="mt-1 ml-6 list-disc">
            {effects.map((effect) => (
              <li key={`${effect.name}-${effect.left}`}>
                {effect.left === 0 ? tf('{0}: {1} ks do koša', effect.name, effect.taken) : tf('{0}: o {1} ks menej, ostane {2} ks', effect.name, effect.taken, effect.left)}
              </li>
            ))}
          </ul>
          <p className="mt-1 ml-6 text-muted-foreground">
            {effects.some((effect) => effect.left === 0) ? tx('Ak to bol omyl, dá sa to vrátiť, kým je technika v koši.') : tx('Ak to bol omyl, dá sa to neskôr vrátiť.')}
          </p>
        </>
      )}
    </div>
  )
}
