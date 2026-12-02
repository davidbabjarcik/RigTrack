import { tf, tx } from '@/lib/i18n'
import type { PatchLine } from './model'
import type { OutputLine } from './outputs'
import { BOXES, CONSOLES, inputRouting, outputRouting, portOutputs, type BoxType, type ConsoleModel, type ConsoleSetup, type Port } from './x32Routing'

const SELECT = 'h-9 rounded-lg border bg-surface px-2 text-sm disabled:opacity-70'

type Props = {
  setup: ConsoleSetup
  lines: PatchLine[]
  outputs: OutputLine[]
  canEdit: boolean
  onChange: (next: ConsoleSetup) => void
}

/**
 * Zostava pultu X32 / M32: model, stageboxy na AES50 A/B (meno ako v stĺpci Stagebox input listu),
 * osobné mixy P16 a zásuvka pre každý výstup. Pod tým výsledný routing a varovania.
 */
export function X32SetupPanel({ setup, lines, outputs, canEdit, onChange }: Props) {
  const stageboxes = [...new Set(lines.map((line) => line.stagebox.trim()).filter(Boolean))]
  const routed = inputRouting(lines, setup)
  const out = outputRouting(outputs, setup)
  const warnings = [...routed.warnings, ...out.warnings]
  const jacks = (['L', 'A', 'B'] as Port[]).flatMap((port) =>
    Array.from({ length: portOutputs(port, setup) }, (_, index) => ({
      value: `${port}:${index + 1}`,
      label: port === 'L' ? tf('Pult – výstup {0}', index + 1) : tf('Stagebox {0} – výstup {1}', port, index + 1),
    })),
  )
  const box = (key: 'aes50a' | 'aes50b', label: string) => (
    <fieldset className="flex flex-wrap items-end gap-2">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <select
        aria-label={tf('{0} – typ', label)}
        className={SELECT}
        disabled={!canEdit}
        value={setup[key].type}
        onChange={(event) => onChange({ ...setup, [key]: { ...setup[key], type: event.target.value as BoxType } })}
      >
        {Object.entries(BOXES).map(([id, item]) => (
          <option key={id} value={id}>
            {tx(item.label)}
          </option>
        ))}
      </select>
      {setup[key].type !== 'none' && (
        <input
          aria-label={tf('{0} – meno v input liste', label)}
          list="x32-stageboxes"
          placeholder={tx('Meno ako v stĺpci Stagebox')}
          className={`${SELECT} w-56`}
          disabled={!canEdit}
          maxLength={60}
          value={setup[key].name}
          onChange={(event) => onChange({ ...setup, [key]: { ...setup[key], name: event.target.value } })}
        />
      )}
    </fieldset>
  )

  return (
    <div className="flex flex-col gap-3">
      <datalist id="x32-stageboxes">
        {stageboxes.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          {tx('Pult')}
          <select className={SELECT} disabled={!canEdit} value={setup.model} onChange={(event) => onChange({ ...setup, model: event.target.value as ConsoleModel })}>
            {Object.entries(CONSOLES).map(([id, item]) => (
              <option key={id} value={id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        {box('aes50a', 'AES50 A')}
        {box('aes50b', 'AES50 B')}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4" disabled={!canEdit} checked={setup.ultranet} onChange={(event) => onChange({ ...setup, ultranet: event.target.checked })} />
        {tx('Používam osobné mixy P16 (Ultranet) – sloty P16 nechať na ne')}
      </label>
      <p className="text-xs text-muted-foreground">
        {tx('Vstupy: stagebox a číslo vstupu z input listu. Čo nie je AES50 A ani B, berie sa ako vstup pultu. Kanály bez čísla vstupu ostanú, ako sú v scéne.')}
      </p>

      {outputs.length > 0 && (
        <div>
          <p className="mb-1 text-sm font-medium">{tx('Zásuvky výstupov')}</p>
          <ul className="divide-y rounded-lg border">
            {[...outputs]
              .sort((a, b) => a.number - b.number)
              .map((output) => (
                <li key={output.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 text-sm">
                  <span className="min-w-0 flex-1 basis-40 truncate">
                    <span className="font-medium">{output.name || tf('Výstup {0}', output.number)}</span>
                    <span className="text-muted-foreground">
                      {' '}
                      · {output.mix || tx('bez mixu')}
                      {output.stereo && ` · ${tx('stereo – 2 zásuvky')}`}
                    </span>
                  </span>
                  <select
                    aria-label={tf('Zásuvka: {0}', output.name || output.number)}
                    className={`${SELECT} h-8`}
                    disabled={!canEdit}
                    value={setup.outs[output.id] ?? ''}
                    onChange={(event) => {
                      const outs = { ...setup.outs }
                      if (event.target.value) outs[output.id] = event.target.value
                      else delete outs[output.id]
                      onChange({ ...setup, outs })
                    }}
                  >
                    <option value="">{tx('Nemeniť')}</option>
                    {jacks.map((jack) => (
                      <option key={jack.value} value={jack.value}>
                        {jack.label}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
          </ul>
        </div>
      )}

      <div className="rounded-lg border bg-surface p-2 font-mono text-xs" aria-label={tx('Výsledný routing')}>
        <div>
          {tx('Vstupy')}: {routed.blocks.map((block) => block ?? tx('bez zmeny')).join(' · ')}
        </div>
        {out.aes50a.size > 0 && <div>AES50 A: {[...out.aes50a].map(([at, token]) => `${tf('blok {0}', at + 1)} = ${token}`).join(' · ')}</div>}
        {out.aes50b.size > 0 && <div>AES50 B: {[...out.aes50b].map(([at, token]) => `${tf('blok {0}', at + 1)} = ${token}`).join(' · ')}</div>}
      </div>
      {warnings.map((warning) => (
        <p key={warning} className="text-sm text-amber-800 dark:text-amber-300">
          {warning}
        </p>
      ))}
    </div>
  )
}
