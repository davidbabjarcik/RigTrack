import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FileUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { MemberDevice } from '@/features/devices/model'
import { equipmentKeys, saveEquipmentMac } from '@/features/equipment/api'
import { isGone, type Equipment } from '@/features/equipment/model'
import { tf, tx } from '@/lib/i18n'
import { matchLeases, parseLeases } from './leases'
import type { GuestDevice } from './model'

const BY_LABELS = { mac: 'už zapísaná', ip: 'podľa IP', name: 'podľa názvu' } as const

/**
 * MAC adresy techniky zo zoznamu, ktorý pozná router: vložený text alebo súbor (export DHCP, `arp -a`).
 * Appka ho len prečíta v prehliadači – k routeru sa nepripája a nič z neho neukladá, okrem MAC pri vybranej technike.
 */
export function LeaseImport({
  companyId,
  equipment,
  devices,
  guests,
  onClose,
}: {
  companyId: string
  equipment: Equipment[]
  devices: MemberDevice[]
  guests: GuestDevice[]
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [text, setText] = useState('')
  // Ručne zmenené priradenie: MAC → id techniky ('' = nepriradiť).
  const [chosen, setChosen] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<number | null>(null)
  const matches = useMemo(() => matchLeases(parseLeases(text), equipment, devices, guests), [text, equipment, devices, guests])
  const items = equipment.filter((item) => !isGone(item.status)).sort((a, b) => a.name.localeCompare(b.name, 'sk'))
  const byId = new Map(items.map((item) => [item.id, item]))
  const target = (mac: string, suggested: string | null) => chosen[mac] ?? suggested ?? ''
  // Uloží sa len tam, kde sa MAC naozaj mení.
  const changes = matches
    .map((match) => ({ match, item: byId.get(target(match.mac, match.equipmentId)) }))
    .filter((row): row is { match: (typeof matches)[number]; item: Equipment } => Boolean(row.item) && row.item!.macAddress !== row.match.mac)

  const save = useMutation({
    mutationFn: async () => {
      for (const { match, item } of changes) await saveEquipmentMac(companyId, item, match.mac)
      return changes.length
    },
    onSuccess: (count) => {
      setSaved(count)
      setText('')
      setChosen({})
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: equipmentKeys.list(companyId) }),
  })

  return (
    <div className="mb-3 flex flex-col gap-3 rounded-xl border bg-surface p-4 print:hidden">
      <div>
        <p className="font-medium">{tx('MAC adresy zo zoznamu routera')}</p>
        <p className="text-sm text-muted-foreground">
          {tx('Vložte zoznam pripojených zariadení z routera (DHCP / klienti – export CSV alebo skopírovaná tabuľka) alebo výpis príkazu arp -a z notebooku v tej istej sieti. Appka ho prečíta len tu v prehliadači a ponúkne MAC k technike podľa IP alebo názvu.')}
        </p>
      </div>
      <textarea
        className="min-h-32 rounded-lg border bg-background p-3 font-mono text-sm"
        aria-label={tx('Zoznam z routera')}
        placeholder={'192.168.1.20   00-1a-2b-3c-4d-5e   dynamic'}
        value={text}
        spellCheck={false}
        onChange={(event) => {
          setText(event.target.value.slice(0, 200_000))
          setSaved(null)
        }}
      />
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border bg-surface px-3 text-sm font-medium hover:bg-muted">
          <FileUp className="size-4" aria-hidden />
          {tx('Načítať súbor (CSV, TXT)')}
          <input
            type="file"
            accept=".csv,.txt,.tsv,text/plain,text/csv"
            className="sr-only"
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file && file.size <= 2 * 1024 * 1024) {
                setText((await file.text()).slice(0, 200_000))
                setSaved(null)
              }
            }}
          />
        </label>
        <Button variant="ghost" size="sm" onClick={onClose}>{tx('Zavrieť')}</Button>
      </div>

      {saved !== null && <p className="text-sm text-emerald-700 dark:text-emerald-300">{tf('Uložené MAC adresy: {0}.', saved)}</p>}
      {text.trim() && matches.length === 0 && <p className="text-sm text-muted-foreground">{tx('V texte som nenašiel žiadnu MAC adresu.')}</p>}

      {matches.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[36rem] text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="px-3 py-2 font-medium">MAC</th>
                  <th className="px-3 py-2 font-medium">IP</th>
                  <th className="px-3 py-2 font-medium">{tx('Názov v routeri')}</th>
                  <th className="px-3 py-2 font-medium">{tx('Technika')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {matches.map((match) => {
                  const id = target(match.mac, match.equipmentId)
                  const item = byId.get(id)
                  return (
                    <tr key={match.mac}>
                      <td className="px-3 py-2 font-mono whitespace-nowrap">{match.mac}</td>
                      <td className="px-3 py-2 font-mono whitespace-nowrap text-muted-foreground">{match.ip || '—'}</td>
                      <td className="px-3 py-2 text-muted-foreground">{match.host || '—'}</td>
                      <td className="px-3 py-2">
                        {match.person ? (
                          <span className="text-muted-foreground">{tf('zariadenie člena / hosťa: {0}', match.person)}</span>
                        ) : (
                          <>
                            <select
                              aria-label={tf('Technika pre {0}', match.mac)}
                              className="h-9 w-full max-w-72 rounded-lg border bg-background px-2"
                              value={id}
                              onChange={(event) => setChosen((current) => ({ ...current, [match.mac]: event.target.value }))}
                            >
                              <option value="">{tx('— nepriradiť —')}</option>
                              {items.map((candidate) => (
                                <option key={candidate.id} value={candidate.id}>
                                  {[candidate.name, candidate.inventoryNumber, candidate.ipAddress].filter(Boolean).join(' · ')}
                                </option>
                              ))}
                            </select>
                            {item && (
                              <span className="mt-0.5 block text-xs text-muted-foreground">
                                {item.macAddress === match.mac
                                  ? tx('MAC už je zapísaná')
                                  : item.macAddress
                                    ? tf('prepíše {0}', item.macAddress)
                                    : id === match.equipmentId && match.by
                                      ? tx(BY_LABELS[match.by])
                                      : tx('vybrané ručne')}
                              </span>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {save.isError && <p role="alert" className="text-sm text-destructive">{tx('Niektoré MAC adresy sa nepodarilo uložiť. Skontrolujte oprávnenie „Vidieť IP a MAC adresy“ a skúste to znova.')}</p>}
          <Button className="self-start" disabled={changes.length === 0 || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? tx('Ukladám…') : tf('Uložiť MAC k technike ({0})', changes.length)}
          </Button>
        </>
      )}
    </div>
  )
}
