import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import type { Equipment } from '@/features/equipment/model'
import { formatDateTime } from '@/lib/format'
import { errorDetail } from '@/lib/supabase/errors'
import { setPurchaseForUs } from './api'
import { stockEffects, type OrderLine } from './model'
import { RecipientField } from './RecipientField'
import type { Whom } from './recipients'
import { StockEffects } from './StockEffects'
import { tf, tx } from '@/lib/i18n'

type Props = {
  companyId: string
  orderId: string
  line: OrderLine
  equipment: Equipment[]
  /** Smie techniku odobrať z evidencie a vrátiť späť. */
  canChangeStock: boolean
}

const NOBODY: Whom = { whom: '', partnerId: null }
const ROW = 'mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm'

/** Položka nákupu, ktorá nebola pre nás: pre koho bola a kto ju kedy upravil. Meniť sa dá, len kým sa nákup upravuje. */
export function LineForUs({ editing, ...props }: Props & { editing: boolean }) {
  const { line } = props
  const note = (
    <>
      {!line.forUs && (
        <span className="font-medium">
          {line.forWhom ? tx('Nebolo pre nás, ale pre:') : tx('Nebolo pre nás')} {line.forWhom && <WhomLink whom={line.forWhom} partnerId={line.forPartnerId} />}
        </span>
      )}
      {line.editedAt && <span className="text-muted-foreground">{tf('Upravené {0}, {1}', formatDateTime(line.editedAt), line.editedByName || tx('bývalý člen'))}</span>}
    </>
  )
  if (editing && line.mode !== 'shipping') return <LineEditor {...props} note={note} />
  if (line.forUs && !line.editedAt) return null
  return <div className={ROW}>{note}</div>
}

function LineEditor({ companyId, orderId, line, equipment, canChangeStock, note }: Props & { note: ReactNode }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [recipient, setRecipient] = useState(NOBODY)
  const [takeOut, setTakeOut] = useState(true)
  const change = useMutation({
    mutationFn: (forUs: boolean) => setPurchaseForUs(orderId, line.id, { forUs, ...(forUs ? NOBODY : recipient), changeStock: canChangeStock && (forUs || takeOut) }),
    onSuccess: () => setOpen(false),
    // Mení sa aj technika a štatistiky, preto celý strom firmy.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['company', companyId] }),
  })
  const failure = change.isError && (
    <p role="alert" className="text-sm text-destructive">
      {tx('Zmena sa nepodarila.')} {errorDetail(change.error)}
    </p>
  )

  if (!line.forUs) {
    return (
      <div className={ROW}>
        {note}
        {(line.takenOut === 0 || canChangeStock) && (
          <button
            type="button"
            className="text-accent hover:underline disabled:opacity-50"
            disabled={change.isPending}
            onClick={() => window.confirm(line.takenOut > 0 ? tf('Položka bude znova naša a do techniky sa vráti {0} ks. Pokračovať?', line.takenOut) : tx('Položka sa bude znova rátať medzi naše nákupy. Pokračovať?')) && change.mutate(true)}
          >
            {tx('Vrátiť medzi naše')}
          </button>
        )}
        {failure}
      </div>
    )
  }
  if (!open) {
    return (
      <div className={ROW}>
        <button type="button" className="text-accent hover:underline" onClick={() => setOpen(true)}>
          {tx('Nebolo pre nás')}
        </button>
        {note}
      </div>
    )
  }
  return (
    <form
      className="mt-2 flex flex-col gap-3 rounded-lg border bg-background p-3"
      onSubmit={(event) => {
        event.preventDefault()
        change.mutate(false)
      }}
    >
      <RecipientField companyId={companyId} value={recipient} onChange={setRecipient} />
      <StockEffects effects={stockEffects([line], equipment)} allowed={canChangeStock} checked={takeOut} onChange={setTakeOut} />
      <p className="text-sm text-muted-foreground">{tx('Suma sa prestane rátať do našich nákladov. Pri položke ostane, kto a kedy ju upravil.')}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={change.isPending}>{tx('Označiť, že nebolo pre nás')}</Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>{tx('Zrušiť')}</Button>
      </div>
      {failure}
    </form>
  )
}

/** Meno toho, pre koho sa nakupovalo; pri firme z kontaktov odkaz na ňu. */
export function WhomLink({ whom, partnerId }: Whom) {
  return partnerId ? (
    <Link to={`/partners/${partnerId}`} className="text-accent hover:underline">
      {whom}
    </Link>
  ) : (
    <>{whom}</>
  )
}
