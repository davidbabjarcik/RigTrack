import { useMutation, useQuery } from '@tanstack/react-query'
import { Cable, Printer, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { tf, tx } from '@/lib/i18n'
import { errorDetail } from '@/lib/supabase/errors'
import { consoleSetupKeys, fetchConsoleSetup, saveConsoleSetup } from './consoleSetupApi'
import type { PatchLine } from './model'
import type { OutputLine } from './outputs'
import { applyToScene, X32_MAX_SCENE_BYTES, type SceneResult } from './x32Scene'
import { DEFAULT_SETUP, type ConsoleSetup } from './x32Routing'
import { X32SetupPanel } from './X32SetupPanel'

function saveFile(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Názov súboru bez diakritiky a znakov, ktoré USB kľúč v pulte nemusí zobraziť. */
const fileBase = (name: string) => name.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/\s+/g, '_').slice(0, 40) || 'scena'

/**
 * Scéna Behringer X32 / M32: používateľ vyberie scénu uloženú z pultu (.scn), RigTrack do nej zapíše mená a farby
 * kanálov, phantom a mená busov a ponúkne ju na stiahnutie. So zostavou pultu (model, stageboxy, zásuvky výstupov)
 * aj routing vstupov a výstupov. Súbor sa spracuje len v prehliadači, nikam sa neposiela.
 */
export function X32SceneTool({ companyId, eventId, eventName, lines, outputs, canEdit }: {
  companyId: string
  eventId: string
  eventName: string
  lines: PatchLine[]
  outputs: OutputLine[]
  canEdit: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const [scene, setScene] = useState<{ text: string; source: string } | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const saved = useQuery({ queryKey: consoleSetupKeys.ofEvent(companyId, eventId), queryFn: () => fetchConsoleSetup(companyId, eventId), retry: false })
  const [local, setLocal] = useState<ConsoleSetup | null>(null)
  const setup = local ?? saved.data?.setup ?? null
  const canSave = canEdit && saved.data?.available === true
  const save = useMutation({ mutationFn: (next: ConsoleSetup) => saveConsoleSetup(companyId, eventId, next) })
  const change = (next: ConsoleSetup) => {
    setLocal(next)
    if (canSave) save.mutate(next)
  }

  // Scéna sa prepočíta pri každej zmene zostavy či listov.
  let result: (SceneResult & { source: string }) | null = null
  if (scene) {
    try {
      result = { ...applyToScene(scene.text, lines, outputs, setup ?? undefined), source: scene.source }
    } catch {
      result = null
    }
  }

  const read = async (file: File) => {
    setScene(null)
    if (file.size > X32_MAX_SCENE_BYTES) return setError(tx('Súbor je príliš veľký na scénu X32 / M32.'))
    const text = await file.text()
    try {
      applyToScene(text, lines, outputs, setup ?? undefined)
      setScene({ text, source: file.name })
      setError('')
    } catch {
      setError(tx('Toto nie je scéna X32 / M32 (súbor .scn uložený z pultu).'))
    }
  }

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => input.current?.click()}>
        <SlidersHorizontal className="size-4" aria-hidden />
        {tx('Scéna X32 / M32')}
      </Button>
      {(canEdit || setup) && (
        <Button size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Cable className="size-4" aria-hidden />
          {tx('Zostava pultu')}
        </Button>
      )}
      <input ref={input} type="file" accept=".scn" className="sr-only" tabIndex={-1} aria-label={tx('Scéna X32 / M32')} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void read(file) }} />
      {error && <p role="alert" className="basis-full text-sm text-destructive">{error}</p>}
      {open && (
        <div className="basis-full rounded-xl border bg-muted/30 p-3" role="region" aria-label={tx('Zostava pultu')}>
          <X32SetupPanel setup={setup ?? DEFAULT_SETUP} lines={lines} outputs={outputs} canEdit={canEdit} onChange={change} />
          {setup && (
            <Link to={`/events/${eventId}/patch`} className="mt-3 inline-flex items-center gap-1 text-sm text-accent hover:underline">
              <Printer className="size-4" aria-hidden />
              {tx('Nákres zapojenia a patch sheet pultu – tlač / PDF')}
            </Link>
          )}
          {save.isError && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {tx('Zostavu sa nepodarilo uložiť.')} {errorDetail(save.error)}
            </p>
          )}
          {canEdit && saved.data && !saved.data.available && <p className="mt-2 text-xs text-muted-foreground">{tx('Zostava sa zatiaľ neukladá – správca musí spustiť aktualizáciu databázy.')}</p>}
        </div>
      )}
      {result && (
        <div className="basis-full rounded-xl border border-accent/40 bg-accent/5 p-3 text-sm" role="dialog" aria-label={tx('Scéna X32 / M32')}>
          <p className="mb-1 font-medium">{tf('Scéna „{0}“ – zmenených riadkov: {1}.', result.source, result.changes.length)}</p>
          <p className="mb-2 text-muted-foreground">
            {setup
              ? tx('Zapíšu sa mená a farby kanálov 1–32, routing vstupov a zdroje kanálov podľa zostavy pultu, phantom, mená busov a výstupy podľa zásuviek. Ostatné nastavenia scény ostanú bez zmeny. Mená majú na pulte max 12 znakov bez diakritiky.')
              : tx('Zapíšu sa mená a farby kanálov 1–32, phantom podľa routingu vstupov a mená busov z výstupov („Mix 3“ → bus 3). Ostatné nastavenia scény ostanú bez zmeny. Mená majú na pulte max 12 znakov bez diakritiky.')}
          </p>
          {result.warnings.map((warning) => (
            <p key={warning} className="mb-1 text-amber-800 dark:text-amber-300">{warning}</p>
          ))}
          {result.changes.length > 0 && (
            <div className="max-h-72 overflow-auto rounded-lg border bg-surface p-2 font-mono text-xs">
              {result.changes.map((change, index) => (
                <div key={index} className="border-b py-1 last:border-0">
                  <div className="text-muted-foreground line-through">{change.before}</div>
                  <div>{change.after}</div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" disabled={result.changes.length === 0} onClick={() => saveFile(`${fileBase(eventName)}.scn`, result.text)}>
              {tx('Stiahnuť upravenú scénu')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setScene(null)}>{tx('Zavrieť')}</Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {setup
              ? tx('Na pulte: USB → načítať scénu. Pred koncertom skontrolujte zisk a routing na pulte.')
              : tx('Na pulte: USB → načítať scénu. Pred koncertom skontrolujte zisk a routing – tie RigTrack nemení.')}
          </p>
        </div>
      )}
    </>
  )
}
