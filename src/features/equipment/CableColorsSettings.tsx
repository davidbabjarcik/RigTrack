import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { errorDetail } from '@/lib/supabase/errors'
import {
  cableTypeLabel,
  BUILTIN_CABLE_TYPES,
  isBuiltinCableType,
  cableColorKeys,
  cableTypesSupported,
  deleteCableColor,
  PRESET_COLORS,
  fetchCableColors,
  saveCableColor,
  type CableColor,
  type CableColorType,
} from './cableColors'
import { formatNumber } from './model'
import { tx, tf } from '@/lib/i18n'

const DEFAULT_COLOR = '#00a651'

/**
 * Nastavenia → Zoznamy: farby dĺžok káblov. Spoločné platia pre všetky káble; kto chce, pridá vlastné farby
 * len pre niektorý typ (XLR / DMX, powerCON, 230 V) – dĺžky, ktoré typ nemá, ostanú so spoločnou farbou.
 */
export function CableColorsSettings({ companyId }: { companyId: string }) {
  const queryClient = useQueryClient()
  const colors = useQuery({ queryKey: cableColorKeys.list(companyId), queryFn: () => fetchCableColors(companyId) })
  const refresh = () => queryClient.invalidateQueries({ queryKey: cableColorKeys.list(companyId) })
  const save = useMutation({ mutationFn: (color: CableColor) => saveCableColor(companyId, color), onSettled: refresh })
  const remove = useMutation({ mutationFn: (color: CableColor) => deleteCableColor(companyId, color), onSettled: refresh })
  const many = useMutation({
    mutationFn: async ({ add = [], drop = [] }: { add?: CableColor[]; drop?: CableColor[] }) => {
      for (const color of drop) await deleteCableColor(companyId, color)
      for (const color of add) await saveCableColor(companyId, color)
    },
    onSettled: refresh,
  })
  // Typy, ktorým používateľ práve pridal vlastné farby (ešte bez uloženej dĺžky).
  const [added, setAdded] = useState<CableColorType[]>([])
  const [customName, setCustomName] = useState('')

  if (colors.isPending) return <p className="text-sm text-muted-foreground">{tx('Načítavam…')}</p>
  if (colors.isError) return <p className="text-sm text-destructive">{tx('Farby sa nepodarilo načítať.')}</p>
  // Bez migrácie 0113 sú všetky farby spoločné.
  const supported = cableTypesSupported()
  const ofType = (type: CableColorType) => colors.data.filter((color) => (color.cableType ?? '') === type)
  // Typy s vlastnými farbami: zabudované (XLR, powerCON, 230 V) aj vlastné (napr. „Káblovka“).
  const own = [...new Set([...BUILTIN_CABLE_TYPES, ...colors.data.map((color) => color.cableType ?? ''), ...added])].filter(
    (type) => type !== '' && (added.includes(type) || ofType(type).length > 0),
  )
  const free = BUILTIN_CABLE_TYPES.filter((type) => !own.includes(type))
  const custom = customName.trim()
  const customValid = custom.length > 0 && custom.length <= 40 && !own.some((type) => type.toLowerCase() === custom.toLowerCase() || cableTypeLabel(type).toLowerCase() === custom.toLowerCase())
  const busy = save.isPending || remove.isPending || many.isPending
  const fillPreset = (type: CableColorType) => {
    const existing = ofType(type)
    // Vlastné farby typu začnú od spoločných (alebo predlohy) – potom sa zmení len to, čo má byť iné.
    const source = type === '' || ofType('').length === 0 ? PRESET_COLORS : ofType('')
    many.mutate({ add: source.filter((color) => !existing.some((item) => item.lengthM === color.lengthM)).map((color) => ({ ...color, cableType: type })) })
  }
  const dropType = (type: CableColorType) => {
    const list = ofType(type)
    if (list.length > 0 && !window.confirm(tf('Zmazať vlastné farby pre {0}? Tieto káble potom budú mať spoločné farby.', cableTypeLabel(type)))) return
    setAdded(added.filter((value) => value !== type))
    if (list.length > 0) many.mutate({ drop: list })
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{tx('Každá dĺžka má svoju farbu (páska na konektore, hárok s obsahom case). Spoločné farby platia pre všetky káble')}{supported && tx(' – ak chcete pre niektorý typ iné, pridajte mu vlastné. Typ sa určí podľa konektora')}.
      </p>
      <div className="grid gap-3 lg:grid-cols-2">
        <TypeCard
          title={own.length > 0 ? tx('Spoločné – všetky ostatné káble') : tx('Spoločné – všetky káble')}
          colors={ofType('')}
          onSave={(color) => save.mutate({ ...color, cableType: '' })}
          onRemove={(color) => remove.mutate({ ...color, cableType: '' })}
          onPreset={() => fillPreset('')}
          presetLabel={tx('Doplniť predlohu (1 m zelená … 15 m oranžová)')}
          busy={busy}
        />
        {own.map((type) => (
          <TypeCard
            key={type}
            title={tf('Vlastné pre {0}', cableTypeLabel(type))}
            hint={
              isBuiltinCableType(type)
                ? tx('Dĺžky, ktoré tu nie sú, majú spoločnú farbu.')
                : tf('Káble, ktorých „Konektor / typ“ obsahuje „{0}“. Dĺžky, ktoré tu nie sú, majú spoločnú farbu.', type)
            }
            colors={ofType(type)}
            onSave={(color) => save.mutate({ ...color, cableType: type })}
            onRemove={(color) => remove.mutate({ ...color, cableType: type })}
            onPreset={() => fillPreset(type)}
            presetLabel={tx('Skopírovať spoločné farby')}
            onDropType={() => dropType(type)}
            busy={busy}
          />
        ))}
      </div>
      {supported ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">{tx('Iné farby pre:')}</span>
          {free.map((type) => (
            <Button key={type} size="sm" variant="outline" onClick={() => setAdded([...added, type])}>
              <Plus className="size-4" aria-hidden />
              {cableTypeLabel(type)}
            </Button>
          ))}
          {/* Vlastný typ: platí pre káble, ktorých „Konektor / typ“ obsahuje tento text. */}
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              if (!customValid) return
              setAdded([...added, custom])
              setCustomName('')
            }}
          >
            <input
              aria-label={tx('Vlastný typ kábla')}
              placeholder={tx('Iný typ, napr. Káblovka')}
              maxLength={40}
              className="h-9 w-48 rounded-md border bg-background px-2 text-sm"
              value={customName}
              onChange={(event) => setCustomName(event.target.value)}
            />
            <Button type="submit" size="sm" variant="outline" disabled={!customValid}>
              <Plus className="size-4" aria-hidden />{tx('Pridať typ')}</Button>
          </form>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{tx('Rôzne farby pre XLR, powerCON, 230 V a vlastné typy pôjdu po aktualizácii databázy (supabase/update-all.sql).')}</p>
      )}
      {(save.isError || remove.isError || many.isError) && (
        <p className="text-sm text-destructive">
          {/cable_type_check/.test(String((save.error ?? many.error)?.message ?? ''))
            ? tx('Vlastné typy káblov ešte databáza nepozná – spustite v Supabase supabase/update-all.sql (migrácia 0114).')
            : tf('Nepodarilo sa uložiť. {0}', errorDetail(save.error ?? remove.error ?? many.error))}
        </p>
      )}
    </div>
  )
}

type CardProps = {
  title: string
  hint?: string
  colors: CableColor[]
  onSave: (color: CableColor) => void
  onRemove: (color: CableColor) => void
  onPreset: () => void
  presetLabel: string
  /** Zrušiť vlastné farby typu (len pri type, nie pri spoločných). */
  onDropType?: () => void
  busy: boolean
}

function TypeCard({ title, hint, colors, onSave, onRemove, onPreset, presetLabel, onDropType, busy }: CardProps) {
  const [length, setLength] = useState('')
  const value = Number(length.replace(',', '.'))
  const valid = Number.isFinite(value) && value > 0 && value <= 1000 && !colors.some((color) => color.lengthM === value)
  return (
    <section className="flex flex-col gap-3 rounded-xl border bg-surface p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">{title}</h3>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        {onDropType && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={onDropType}>{tx('Zrušiť')}</Button>
        )}
      </div>
      {colors.length === 0 && <p className="text-sm text-muted-foreground">{tx('Zatiaľ žiadne farby.')}</p>}
      <ul className="flex flex-col gap-2">
        {colors.map((color) => (
          <ColorRow key={color.lengthM} color={color} onSave={onSave} onRemove={onRemove} busy={busy} />
        ))}
      </ul>
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!valid) return
          onSave({ lengthM: value, name: '', color: DEFAULT_COLOR })
          setLength('')
        }}
      >
        <input
          inputMode="decimal"
          placeholder={tx('Dĺžka v m, napr. 10')}
          aria-label={tf('Nová dĺžka – {0}', title)}
          className="h-9 w-40 rounded-md border bg-background px-2 text-sm"
          value={length}
          onChange={(event) => setLength(event.target.value)}
        />
        <Button type="submit" size="sm" variant="outline" disabled={!valid || busy}>
          <Plus className="size-4" aria-hidden />{tx('Pridať dĺžku')}</Button>
      </form>
      {(colors.length === 0 || onDropType) && (
        <button type="button" className="self-start text-sm text-accent hover:underline disabled:opacity-50" disabled={busy} onClick={onPreset}>
          {presetLabel}
        </button>
      )}
    </section>
  )
}

function ColorRow({ color, onSave, onRemove, busy }: { color: CableColor; onSave: (color: CableColor) => void; onRemove: (color: CableColor) => void; busy: boolean }) {
  // Farba a názov sa uložia chvíľu po poslednej zmene (nie pri každom pohybe v palete).
  const [draft, setDraft] = useState({ color: color.color, name: color.name })
  const save = useRef(onSave)
  useEffect(() => {
    save.current = onSave
  }, [onSave])
  useEffect(() => {
    if (draft.color === color.color && draft.name.trim() === color.name) return
    const timer = window.setTimeout(() => save.current({ ...color, color: draft.color, name: draft.name.trim() }), 700)
    return () => window.clearTimeout(timer)
  }, [draft, color])
  const length = `${formatNumber(color.lengthM)} m`
  return (
    <li className="flex items-center gap-2">
      <input
        type="color"
        aria-label={tf('Farba pre {0}', length)}
        className="size-9 shrink-0 cursor-pointer rounded border bg-transparent"
        value={draft.color}
        onChange={(event) => setDraft({ ...draft, color: event.target.value })}
      />
      <span className="w-16 shrink-0 text-sm font-medium tabular-nums">{length}</span>
      <input
        aria-label={tf('Názov farby pre {0}', length)}
        placeholder={tx('názov farby (napr. zelená)')}
        maxLength={40}
        className="h-9 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm"
        value={draft.name}
        onChange={(event) => setDraft({ ...draft, name: event.target.value })}
      />
      <Button size="sm" variant="ghost" aria-label={tf('Odstrániť farbu pre {0}', length)} disabled={busy} onClick={() => onRemove(color)}>
        <Trash2 className="size-4" aria-hidden />
      </Button>
    </li>
  )
}
