import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { tf, tx } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { applyPaste, fillTo, hasChanges, parseTsv, sheetChanges, type SheetChanges, type SheetColumn, type SheetRow } from './sheet'

let lastKey = 0
const newKey = () => `new-${++lastKey}`

const control = 'h-9 w-full min-w-0 bg-transparent px-2 text-base outline-none focus:bg-background focus:ring-2 focus:ring-accent focus:ring-inset aria-invalid:font-semibold aria-invalid:text-destructive sm:text-sm'

type CellProps<T> = {
  column: SheetColumn<T>
  value: string
  label: string
  cell: string
  listId: string
  invalid: boolean
  onCommit: (text: string) => void
  onMove: (delta: number, add: boolean) => void
  onPasteBlock: (text: string) => boolean
}

/** Textové políčko: čo sa píše, sa prečíta až po odchode z políčka alebo po Enteri. */
function TextCell<T>({ column, value, label, cell, listId, invalid, onCommit, onMove, onPasteBlock }: CellProps<T>) {
  const [draft, setDraft] = useState<string | null>(null)
  const pending = useRef<string | null>(null)
  const commit = () => {
    const text = pending.current
    pending.current = null
    setDraft(null)
    if (text !== null) onCommit(text)
  }
  return (
    <input
      data-cell={cell}
      aria-label={label}
      aria-invalid={invalid || undefined}
      autoComplete="off"
      inputMode={column.numeric ? 'numeric' : undefined}
      maxLength={column.maxLength}
      list={column.suggestions ? listId : undefined}
      className={cn(control, column.className)}
      value={draft ?? value}
      onChange={(event) => {
        pending.current = event.target.value
        setDraft(event.target.value)
      }}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          commit()
          onMove(event.shiftKey ? -1 : 1, !event.shiftKey)
        } else if (!column.suggestions && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
          // Pri políčku s návrhmi šípky patria zoznamu návrhov.
          event.preventDefault()
          commit()
          onMove(event.key === 'ArrowDown' ? 1 : -1, false)
        }
      }}
      onPaste={(event) => {
        if (!onPasteBlock(event.clipboardData.getData('text/plain'))) return
        event.preventDefault()
        pending.current = null
        setDraft(null)
      }}
    />
  )
}

/** Odchod na inú stránku s neuloženými zmenami sa najprv potvrdí. */
function LeaveGuard() {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(tx('Zahodiť neuložené zmeny?'))) blocker.proceed()
    else blocker.reset()
  }, [blocker])
  return null
}

/**
 * Tabuľka na rýchle písanie: Enter a šípky ako v Exceli, vloženie bloku skopírovaného z Excelu či Google tabuliek.
 * Ukladá sa naraz – len nové, zmenené a odstránené riadky.
 */
export function SheetEditor<T>({ label, columns, initial, next, pasted, isBlank, invalid, check, sizes, saving, failed, onSave, onClose }: {
  label: string
  columns: SheetColumn<T>[]
  initial: SheetRow<T>[]
  /** Riadok pridaný tlačidlom alebo Enterom. */
  next: (previous: T | undefined) => T
  /** Riadok vytvorený vkladaním. */
  pasted: (previous: T | undefined) => T
  isBlank: (row: T) => boolean
  /** Políčka na zvýraznenie (duplicitný kanál, prekrytá adresa): kľúč stĺpca → kľúče riadkov. */
  invalid?: (rows: SheetRow<T>[]) => Record<string, Set<string>>
  /** Dôvod, prečo sa nedá uložiť. */
  check?: (rows: SheetRow<T>[]) => string | null
  /** Veľkosť podľa pultu: vybraná možnosť pridá prázdne riadky po dané číslo. */
  sizes?: { label: string; options: { value: string; label: string; count: number }[]; initial: string; numberOf: (row: T) => number; create: (number: number) => T }
  saving: boolean
  failed: boolean
  onSave: (changes: SheetChanges<T>) => void
  onClose: () => void
}) {
  const id = useId()
  // Snímka pri otvorení: obnovenie zoznamu na pozadí rozpísané zmeny neprepíše.
  const [original] = useState(initial)
  const [size, setSize] = useState(sizes?.initial ?? '')
  const countOf = (value: string) => sizes?.options.find((option) => option.value === value)?.count ?? 0
  const [rows, setRows] = useState<SheetRow<T>[]>(() => {
    const start = initial.length > 0 ? initial : [{ key: newKey(), id: null, data: next(undefined), auto: true }]
    return sizes && countOf(size) > 0 ? fillTo(start, countOf(size), sizes.numberOf, sizes.create, newKey) : start
  })
  const [problem, setProblem] = useState('')
  const table = useRef<HTMLTableElement>(null)
  const focusAfterRender = useRef<string | null>(null)
  useEffect(() => {
    if (!focusAfterRender.current) return
    table.current?.querySelector<HTMLElement>(`[data-cell="${focusAfterRender.current}"]`)?.focus()
    focusAfterRender.current = null
  })

  const changes = sheetChanges(original, rows, isBlank)
  const dirty = hasChanges(changes)
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const update = (key: string, column: SheetColumn<T>, text: string) =>
    setRows((current) =>
      current.map((row) => {
        if (row.key !== key) return row
        const data = column.update(row.data, text)
        return data === row.data ? row : { ...row, data, auto: false }
      }),
    )
  const addRow = (auto: boolean) => setRows((current) => [...current, { key: newKey(), id: null, data: next(current.at(-1)?.data), auto }])
  const move = (index: number, col: number, delta: number, add: boolean) => {
    const target = index + delta
    if (target < 0) return
    if (target < rows.length) {
      table.current?.querySelector<HTMLElement>(`[data-cell="${target}:${col}"]`)?.focus()
      return
    }
    // Enter za posledným pridá riadok, ale prázdne sa nehromadia.
    if (!add || rows[index].auto) return
    addRow(true)
    focusAfterRender.current = `${target}:${col}`
  }
  const paste = (row: number, col: number, text: string) => {
    const matrix = parseTsv(text)
    // Jedna bunka sa vloží bežným spôsobom do políčka.
    if (matrix.length <= 1 && (matrix[0]?.length ?? 0) <= 1) return false
    setRows((current) => applyPaste(current, columns, { row, col }, matrix, pasted, newKey))
    return true
  }
  const save = () => {
    const reason = check?.(rows) ?? null
    setProblem(reason ?? '')
    if (reason) return
    if (dirty) onSave(changes)
    else onClose()
  }
  const marked = invalid?.(rows) ?? {}

  return (
    <div>
      {dirty && !saving && <LeaveGuard />}
      {sizes && (
        <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor={`${id}-size`} className="font-medium">{sizes.label}</label>
          <select
            id={`${id}-size`}
            className="h-9 min-w-0 rounded-lg border bg-surface px-2 text-base sm:text-sm"
            value={size}
            onChange={(event) => {
              const value = event.target.value
              setSize(value)
              setRows((current) => fillTo(current, countOf(value), sizes.numberOf, sizes.create, newKey))
            }}
          >
            <option value="">{tx('podľa zoznamu')}</option>
            {sizes.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      )}
      <p className="mb-2 text-sm text-muted-foreground">{tx('Z Excelu alebo Google tabuliek: skopírujte bunky, kliknite do prvého políčka a vložte ich (Ctrl+V). Riadok s nadpismi stĺpcov sa rozpozná.')}</p>
      <div className="relative overflow-x-auto rounded-xl border bg-surface">
        <table ref={table} aria-label={label} className="w-full text-left text-sm">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className="px-2 py-1.5 font-medium whitespace-nowrap text-muted-foreground">
                  {column.label}
                </th>
              ))}
              <th className="w-10">
                <span className="sr-only">{tx('Odstrániť')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.key} className="border-t">
                {columns.map((column, col) => {
                  const value = column.value(row.data)
                  const name = `${column.label}, ${tf('riadok {0}', index + 1)}`
                  const cell = `${index}:${col}`
                  const bad = marked[column.key]?.has(row.key) ?? false
                  const onKeys = (event: React.KeyboardEvent) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      move(index, col, 1, true)
                    }
                  }
                  return (
                    <td key={column.key} className="border-l p-0 first:border-l-0">
                      {column.kind === 'check' ? (
                        <span className={cn('flex h-9 items-center justify-center', column.className)}>
                          <input type="checkbox" className="size-4" data-cell={cell} aria-label={name} checked={value === '1'} onChange={(event) => update(row.key, column, event.target.checked ? '1' : '')} onKeyDown={onKeys} />
                        </span>
                      ) : column.kind === 'select' ? (
                        <select data-cell={cell} aria-label={name} aria-invalid={bad || undefined} className={cn(control, column.className)} value={value} onChange={(event) => update(row.key, column, event.target.value)} onKeyDown={onKeys}>
                          {column.options?.map((option) => {
                            const blocked = option.value !== value && (column.blocked?.test(option.value, rows.filter((other) => other.key !== row.key).map((other) => other.data)) ?? false)
                            return (
                              <option key={option.value} value={option.value} disabled={blocked}>
                                {blocked ? `${option.label} – ${column.blocked?.suffix}` : option.label}
                              </option>
                            )
                          })}
                        </select>
                      ) : (
                        <TextCell
                          column={column}
                          value={value}
                          label={name}
                          cell={cell}
                          listId={`${id}-${column.key}`}
                          invalid={bad}
                          onCommit={(text) => update(row.key, column, text)}
                          onMove={(delta, add) => move(index, col, delta, add)}
                          onPasteBlock={(text) => paste(index, col, text)}
                        />
                      )}
                    </td>
                  )
                })}
                <td className="border-l p-0 text-center">
                  <button
                    type="button"
                    className="inline-flex size-9 items-center justify-center text-muted-foreground hover:text-destructive"
                    aria-label={tf('Odstrániť riadok {0}', index + 1)}
                    onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {columns
        .filter((column) => column.suggestions)
        .map((column) => (
          <datalist key={column.key} id={`${id}-${column.key}`}>
            {column.suggestions?.map((suggestion) => <option key={suggestion} value={suggestion} />)}
          </datalist>
        ))}
      {problem && <p role="alert" className="mt-2 text-sm text-destructive">{problem}</p>}
      {failed && <p role="alert" className="mt-2 text-sm text-destructive">{tx('Zmena sa nepodarila.')}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" disabled={saving} onClick={save}>{tx('Uložiť')}</Button>
        <Button variant="outline" size="sm" onClick={() => addRow(false)}>
          <Plus className="size-4" aria-hidden />
          {tx('Pridať riadok')}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (!dirty || window.confirm(tx('Zahodiť neuložené zmeny?'))) onClose()
          }}
        >
          {tx('Zrušiť')}
        </Button>
      </div>
    </div>
  )
}
