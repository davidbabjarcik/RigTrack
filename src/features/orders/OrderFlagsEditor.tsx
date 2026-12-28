import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/field'
import { memberName, useMembers } from '@/features/companies/useMembers'
import type { Equipment } from '@/features/equipment/model'
import { formatDateTime } from '@/lib/format'
import { errorDetail } from '@/lib/supabase/errors'
import { setOrderFlags, setPurchaseForUs } from './api'
import { WhomLink } from './LineForUs'
import { stockEffects, type OrderDetail } from './model'
import { RecipientField } from './RecipientField'
import type { Whom } from './recipients'
import { StockEffects } from './StockEffects'
import { tx, tf } from '@/lib/i18n'

type Props = { companyId: string; order: OrderDetail; equipment: Equipment[]; canChangeStock: boolean; onClose: () => void }

/** Kto objednal, pre koho a či s faktúrou – v detaile objednávky; po kliknutí na Upraviť formulár. */
export function OrderFlagsEditor({ editing, ...props }: Props & { editing: boolean }) {
  const { companyId, order } = props
  const members = useMembers(companyId)
  // Bez migrácie 0060 objednávka tieto údaje nemá.
  if (order.createdAt === undefined) return null
  if (editing) return <FlagsForm {...props} />

  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border bg-surface px-4 py-3 text-sm">
      {order.orderedBy && <span>{tf('Objednal: {0}', memberName(members.data, order.orderedBy) || tx('bývalý člen'))}</span>}
      <span>
        {order.forUs === false ? tx('Nie pre nás') : tx('Pre nás')}
        {order.forUs === false && order.forWhom && <>: <WhomLink whom={order.forWhom} partnerId={order.forPartnerId ?? null} /></>}
      </span>
      {order.addToStock === false && <span>{tx('Nepridané do techniky')}</span>}
      <span>{order.hasInvoice === false ? tx('Bez faktúry') : tx('S faktúrou / bločkom')}</span>
      {order.editedAt && <span className="text-muted-foreground">{tf('Upravené {0}, {1}', formatDateTime(order.editedAt), order.editedByName || tx('bývalý člen'))}</span>}
    </div>
  )
}

function FlagsForm({ companyId, order, equipment, canChangeStock, onClose }: Props) {
  const queryClient = useQueryClient()
  const members = useMembers(companyId)
  const wasForUs = order.forUs !== false
  const [orderedBy, setOrderedBy] = useState(order.orderedBy ?? '')
  const [forUs, setForUs] = useState(wasForUs)
  const [recipient, setRecipient] = useState<Whom>({ whom: order.forWhom ?? '', partnerId: order.forPartnerId ?? null })
  const [hasInvoice, setHasInvoice] = useState(order.hasInvoice !== false)
  const [takeOut, setTakeOut] = useState(true)
  const takenOut = order.lines.reduce((sum, line) => sum + (line.forUs ? line.takenOut : 0), 0)

  const save = useMutation({
    mutationFn: async () => {
      const flags = { orderedBy: orderedBy || undefined, hasInvoice }
      // Bez migrácie 0231 sa len zapíše, pre koho nákup bol.
      if (order.others === undefined) return setOrderFlags(companyId, order.id, { ...flags, forUs, forWhom: recipient.whom })
      if (forUs !== wasForUs || (!forUs && (recipient.whom.trim() !== order.forWhom || recipient.partnerId !== order.forPartnerId))) {
        await setPurchaseForUs(order.id, null, { forUs, ...recipient, changeStock: canChangeStock && forUs !== wasForUs && (forUs || takeOut) })
      }
      if (orderedBy !== (order.orderedBy ?? '') || hasInvoice !== (order.hasInvoice !== false)) await setOrderFlags(companyId, order.id, flags)
    },
    onSuccess: onClose,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['company', companyId] }),
  })

  return (
    <div className="mb-6 grid gap-3 rounded-xl border bg-surface p-4 sm:grid-cols-2">
      <SelectField autoFocus label={tx('Objednal')} value={orderedBy} onChange={(e) => setOrderedBy(e.target.value)}>
        <option value="">{tx('— neuvedené —')}</option>
        {(members.data ?? []).map((member) => (
          <option key={member.userId} value={member.userId}>
            {member.fullName || member.email}
          </option>
        ))}
      </SelectField>
      <div className="flex flex-col justify-end gap-2 pb-1">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" disabled={!wasForUs && takenOut > 0 && !canChangeStock} checked={!forUs} onChange={(e) => setForUs(!e.target.checked)} />{tx('Nie je pre nás')}</label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" checked={!hasInvoice} onChange={(e) => setHasInvoice(!e.target.checked)} />{tx('Bez faktúry / bločku')}</label>
      </div>
      {!forUs && <RecipientField companyId={companyId} className="sm:col-span-2" value={recipient} onChange={setRecipient} />}
      {!forUs && wasForUs && order.others !== undefined && (
        <div className="sm:col-span-2">
          <StockEffects effects={stockEffects(order.lines, equipment)} allowed={canChangeStock} checked={takeOut} onChange={setTakeOut} />
        </div>
      )}
      {forUs && !wasForUs && takenOut > 0 && <p className="text-sm sm:col-span-2">{tf('Do techniky sa vráti {0} ks, ktoré z nej pri označení odišli.', takenOut)}</p>}
      {wasForUs && forUs && order.others !== undefined && <p className="text-sm text-muted-foreground sm:col-span-2">{tx('Ak nebola pre nás len časť nákupu, označte to pri položkách nižšie. Uloží sa to hneď.')}</p>}
      {save.isError && (
        <p role="alert" className="text-sm text-destructive sm:col-span-2">{tx('Uloženie zlyhalo.')}{' '}{errorDetail(save.error)}
        </p>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>{tx('Uložiť')}</Button>
        <Button variant="ghost" size="sm" onClick={onClose}>{tx('Zrušiť')}</Button>
      </div>
    </div>
  )
}
