import { Handshake, Plus } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { tf, tx } from '@/lib/i18n'
import type { HiredFrom } from './model'

export type EventHired = { id: string; name: string; quantity: number; supplier: string; partnerId: string | null }

/** Čo potrebuje časť ponuky na techniku od iných firiem. */
export type HireContext = {
  from: Record<string, HiredFrom>
  onFrom: (lineId: string, from: HiredFrom) => void
  /** Požičané na evente, ku ktorému je ponuka, a ešte nie sú v ponuke. */
  suggestions: EventHired[]
  partners: { id: string; name: string }[]
}

export type HiredLine = { name: string; quantity: number; unitPrice: number; from: HiredFrom }

/** Pridá do ceny techniku od inej firmy: cena je pre klienta, dodávateľa vidí iba firma. */
export function HiredGearForm({ hire, onAdd }: { hire: HireContext; onAdd: (line: HiredLine) => void }) {
  const [open, setOpen] = useState(false)
  const [supplier, setSupplier] = useState('')
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [price, setPrice] = useState('')
  const [cost, setCost] = useState('')
  const list = useId()
  const count = Number(quantity)
  const parse = (text: string) => (text.trim() === '' ? 0 : Number(text.trim().replace(',', '.')))
  const isSum = (value: number) => Number.isFinite(value) && value >= 0 && value < 1_000_000
  const cents = (value: number) => Math.round(value * 100) / 100
  const amount = parse(price)
  const paid = parse(cost)
  const priceValid = isSum(amount)
  const costValid = isSum(paid)
  const valid = supplier.trim() !== '' && name.trim() !== '' && Number.isInteger(count) && count >= 1 && count <= 10000 && priceValid && costValid

  if (!open) {
    return (
      <Button variant="outline" size="sm" className="self-start" onClick={() => setOpen(true)}>
        <Handshake className="size-4" aria-hidden />{tx('Technika od inej firmy')}
      </Button>
    )
  }
  return (
    <div role="group" aria-label={tx('Technika od inej firmy')} className="flex flex-col gap-3 rounded-lg border p-3">
      {hire.suggestions.length > 0 && (
        <div>
          <p className="mb-1 text-sm font-medium">{tx('Požičané na tento event')}</p>
          <ul className="divide-y rounded-lg border text-sm">
            {hire.suggestions.map((item) => (
              <li key={item.id}>
                <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-muted" onClick={() => onAdd({ name: item.name, quantity: item.quantity, unitPrice: 0, from: { partnerId: item.partnerId, supplier: item.supplier } })}>
                  <Plus className="size-4 shrink-0 text-accent" aria-hidden />
                  <span className="min-w-0 flex-1 break-words">{item.quantity} × {item.name}</span>
                  <span className="text-xs text-muted-foreground">{tf('od: {0}', item.supplier)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <datalist id={list}>
        {hire.partners.map((partner) => (
          <option key={partner.id} value={partner.name} />
        ))}
      </datalist>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={tx('Od koho')} list={list} maxLength={120} value={supplier} onChange={(e) => setSupplier(e.target.value)} />
        <Field label={tx('Čo požičiavate')} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label={tx('Počet')} type="number" inputMode="numeric" min={1} max={10000} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        <Field label={tx('Cena pre klienta (€ / ks / deň)')} inputMode="decimal" maxLength={10} value={price} error={priceValid ? undefined : tx('Zadajte sumu, napr. 120,50.')} onChange={(e) => setPrice(e.target.value)} />
        <Field label={tx('Koľko platíte vy (€ / ks / deň)')} inputMode="decimal" maxLength={10} value={cost} error={costValid ? undefined : tx('Zadajte sumu, napr. 120,50.')} onChange={(e) => setCost(e.target.value)} />
      </div>
      <p className="text-xs text-muted-foreground">{tx('Koľko platíte vy, je nepovinné. Ak ste platiteľ DPH, zadajte sumu bez DPH.')}</p>
      <p className="text-xs text-muted-foreground">{tx('Klient dodávateľa ani váš náklad v ponuke neuvidí. Keď z ponuky vytvoríte event, technika sa zapíše aj tam.')}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={!valid}
          onClick={() => {
            const partner = hire.partners.find((item) => item.name === supplier.trim())
            onAdd({ name: name.trim(), quantity: count, unitPrice: cents(amount), from: { partnerId: partner?.id ?? null, supplier: supplier.trim(), ...(cost.trim() !== '' && { cost: cents(paid) }) } })
            setName('')
            setQuantity('1')
            setPrice('')
            setCost('')
          }}
        >{tx('Pridať')}</Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>{tx('Zavrieť')}</Button>
      </div>
    </div>
  )
}
