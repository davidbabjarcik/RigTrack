import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/field'
import { equipmentKeys, saveEquipmentIp, setEquipmentDhcp } from '@/features/equipment/api'
import { EQUIPMENT_KINDS, isGone, KIND_LABELS, type Equipment } from '@/features/equipment/model'
import { tf, tx } from '@/lib/i18n'
import { ipRuleKeys, saveIpRules, useIpRules } from './api'
import { DEFAULT_IP_RULES, dhcpOverlaps, proposeIps, validRule, type IpRule } from './ipRules'
import { inNetwork, type WifiNetwork } from './model'

const input = 'h-9 rounded-lg border bg-background px-2 text-sm'

/** Úprava pravidiel siete; prázdne pravidlá v databáze = predvolené. */
function RulesEditor({ companyId, network, rules, custom }: { companyId: string; network: WifiNetwork; rules: IpRule[]; custom: boolean }) {
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState(rules)
  const save = useMutation({
    mutationFn: (next: IpRule[]) => saveIpRules(companyId, network.id, next),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ipRuleKeys.list(companyId) }),
  })
  const set = (index: number, patch: Partial<IpRule>) => setDraft(draft.map((rule, at) => (at === index ? { ...rule, ...patch } : rule)))
  const invalid = draft.some((rule) => !validRule(rule))
  return (
    <details className="rounded-lg border p-3 text-sm">
      <summary className="cursor-pointer font-medium">
        {tf('Pravidlá siete {0}', network.ssid)}{' '}
        <span className="font-normal text-muted-foreground">{custom ? tx('(nastavené firmou)') : tx('(predvolené)')}</span>
      </summary>
      <p className="mt-2 text-muted-foreground">{tx('Platí prvé pravidlo, ktoré sedí. Čísla sú poradie adresy v sieti – pri sieti /24 posledné číslo IP (10–19 = .10 až .19). Slová v názve oddeľte zvislou čiarou, napr. pult|mix.')}</p>
      <ul className="mt-2 flex flex-col gap-2">
        {draft.map((rule, index) => (
          <li key={index} className="grid items-center gap-2 sm:grid-cols-[1fr_10rem_1fr_5rem_5rem_auto]">
            <input className={input} aria-label={tf('Názov pravidla {0}', index + 1)} maxLength={60} value={rule.label} onChange={(event) => set(index, { label: event.target.value })} />
            <select className={input} aria-label={tf('Druh techniky pravidla {0}', index + 1)} value={rule.kind} onChange={(event) => set(index, { kind: event.target.value as IpRule['kind'] })}>
              <option value="any">{tx('akýkoľvek druh')}</option>
              {EQUIPMENT_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {tx(KIND_LABELS[kind])}
                </option>
              ))}
            </select>
            <input className={input} aria-label={tf('Slová v názve pravidla {0}', index + 1)} placeholder={tx('slová v názve (nepovinné)')} maxLength={120} value={rule.match} onChange={(event) => set(index, { match: event.target.value })} />
            <input className={input} aria-label={tf('Od pravidla {0}', index + 1)} inputMode="numeric" value={Number.isNaN(rule.from) ? '' : rule.from} onChange={(event) => set(index, { from: Number.parseInt(event.target.value, 10) })} />
            <input className={input} aria-label={tf('Do pravidla {0}', index + 1)} inputMode="numeric" value={Number.isNaN(rule.to) ? '' : rule.to} onChange={(event) => set(index, { to: Number.parseInt(event.target.value, 10) })} />
            <Button variant="ghost" size="sm" aria-label={tf('Odobrať pravidlo {0}', index + 1)} onClick={() => setDraft(draft.filter((_, at) => at !== index))}>
              <X className="size-4" aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
      {dhcpOverlaps(network, draft).length > 0 && (
        <p className="mt-2 text-amber-700 dark:text-amber-300">
          {tf('Rozsah DHCP ({0} – {1}) sa prekrýva s pravidlami: {2}. Tieto adresy sa preskočia – posuňte rozsah pravidla mimo DHCP.', network.dhcpStart, network.dhcpEnd, dhcpOverlaps(network, draft).map((rule) => tx(rule.label) || '?').join(', '))}
        </p>
      )}
      {invalid && <p className="mt-2 text-destructive">{tx('Rozsah musí byť od 1 a „do“ nesmie byť menšie ako „od“.')}</p>}
      {save.isError && <p role="alert" className="mt-2 text-destructive">{tx('Pravidlá sa nepodarilo uložiť.')}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" disabled={draft.length >= 40} onClick={() => setDraft([...draft, { label: '', kind: 'any', match: '', from: 1, to: 9 }])}>
          <Plus className="size-4" aria-hidden />{tx('Pridať pravidlo')}</Button>
        <Button size="sm" disabled={invalid || save.isPending} onClick={() => save.mutate(draft)}>{tx('Uložiť pravidlá')}</Button>
        {custom && (
          <Button variant="ghost" size="sm" disabled={save.isPending} onClick={() => (setDraft(DEFAULT_IP_RULES), save.mutate([]))}>{tx('Späť na predvolené')}</Button>
        )}
      </div>
    </details>
  )
}

/**
 * Automatické pridelenie IP technike podľa pravidiel siete. Najprv návrh, uloží sa až po potvrdení;
 * adresy, ktoré už niekto má, router a rozsah DHCP sa vynechajú a existujúce IP sa nemenia.
 */
export function IpAssign({
  companyId,
  networks,
  equipment,
  usedIps,
  onClose,
}: {
  companyId: string
  networks: WifiNetwork[]
  equipment: Equipment[]
  /** Všetky obsadené IP (technika, zariadenia členov, hostia). */
  usedIps: string[]
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const usable = networks.filter((network) => !network.addressesHidden && (network.subnet || network.routerIp))
  const [networkId, setNetworkId] = useState(usable[0]?.id ?? '')
  const network = usable.find((item) => item.id === networkId)
  const stored = useIpRules(companyId)
  const custom = stored.data?.get(networkId) ?? []
  const rules = custom.length > 0 ? custom : DEFAULT_IP_RULES
  const active = equipment.filter((item) => !isGone(item.status)).sort((a, b) => a.name.localeCompare(b.name, 'sk'))
  // Predvolene technika, ktorá je v sieti (má MAC), no nemá IP ani DHCP.
  const [picked, setPicked] = useState<string[]>(() => active.filter((item) => item.macAddress && !item.ipAddress && !item.attributes?.ipDhcp).map((item) => item.id))
  const [saved, setSaved] = useState<number | null>(null)
  // Technika, ktorá má na zariadení nastavené DHCP – pevnú IP nedostane, len sa tak označí.
  const [dhcpIds, setDhcpIds] = useState<string[]>([])
  const chosen = active
    .filter((item) => picked.includes(item.id))
    .map((item) => (dhcpIds.includes(item.id) ? { ...item, attributes: { ...item.attributes, ipDhcp: true } } : item))
  const inThis = network ? usedIps.filter((ip) => inNetwork(ip, network)) : []
  const proposals = network ? proposeIps(network, rules, chosen, inThis) : []
  const changes = proposals.filter((proposal) => proposal.ip && !active.find((item) => item.id === proposal.equipmentId)?.ipAddress)
  const dhcpMarks = active.filter((item) => picked.includes(item.id) && dhcpIds.includes(item.id) && !item.attributes?.ipDhcp)
  const dhcpCount = active.filter((item) => item.attributes?.ipDhcp && !item.ipAddress).length
  const save = useMutation({
    mutationFn: async () => {
      for (const proposal of changes) await saveEquipmentIp(companyId, active.find((item) => item.id === proposal.equipmentId)!, proposal.ip!)
      for (const item of dhcpMarks) await setEquipmentDhcp(companyId, item)
      return changes.length + dhcpMarks.length
    },
    onSuccess: (count) => {
      setSaved(count)
      setPicked([])
      setDhcpIds([])
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: equipmentKeys.list(companyId) }),
  })

  return (
    <div className="mb-3 flex flex-col gap-3 rounded-xl border bg-surface p-4 print:hidden">
      <div>
        <p className="font-medium">{tx('Prideliť IP podľa pravidiel')}</p>
        <p className="text-sm text-muted-foreground">{tx('Technika bez IP dostane prvú voľnú adresu z rozsahu svojho druhu. Ak má zariadenie nastavené DHCP, zaškrtnite DHCP – adresu mu pridelí router. Obsadené adresy, router a rozsah DHCP sa vynechajú, existujúce IP sa nemenia. Uloží sa až po potvrdení.')}</p>
      </div>
      {usable.length === 0 ? (
        <p className="text-sm text-muted-foreground">{tx('Najprv pri sieti vyplňte IP rozsah (napr. 192.168.1.0/24) alebo IP routera.')}</p>
      ) : (
        <>
          <SelectField label={tx('Sieť')} className="sm:w-72" value={networkId} onChange={(event) => setNetworkId(event.target.value)}>
            {usable.map((item) => (
              <option key={item.id} value={item.id}>
                {item.ssid} {item.subnet && `(${item.subnet})`}
              </option>
            ))}
          </SelectField>
          {network && <RulesEditor key={`${network.id}-${custom.length}`} companyId={companyId} network={network} rules={rules} custom={custom.length > 0} />}
          <label className="flex flex-col gap-1 text-sm sm:w-96">
            {tx('Pridať techniku')}
            <select
              className="h-10 rounded-lg border bg-background px-2"
              value=""
              onChange={(event) => {
                if (event.target.value) setPicked([...picked, event.target.value])
                setSaved(null)
              }}
            >
              <option value="">{tx('— vyberte techniku bez IP —')}</option>
              {active
                .filter((item) => !item.ipAddress && !item.attributes?.ipDhcp && !picked.includes(item.id))
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {[item.name, item.inventoryNumber].filter(Boolean).join(' · ')}
                  </option>
                ))}
            </select>
          </label>
          {dhcpCount > 0 && <p className="text-sm text-muted-foreground">{tf('Technika s DHCP na zariadení ({0}) sa vynecháva – adresu jej pridelí router.', dhcpCount)}</p>}
          {saved !== null && <p className="text-sm text-emerald-700 dark:text-emerald-300">{tf('Uložené: {0}.', saved)}</p>}
          {proposals.length > 0 && (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[32rem] text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="px-3 py-2 font-medium">{tx('Technika')}</th>
                    <th className="px-3 py-2 font-medium">{tx('Pravidlo')}</th>
                    <th className="px-3 py-2 font-medium">{tx('Navrhnutá IP')}</th>
                    <th className="px-3 py-2 font-medium">{tx('DHCP')}</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {proposals.map((proposal) => {
                    const item = active.find((candidate) => candidate.id === proposal.equipmentId)!
                    return (
                      <tr key={proposal.equipmentId}>
                        <td className="px-3 py-2 font-medium">{item.name}</td>
                        <td className="px-3 py-2 text-muted-foreground">{proposal.rule ? `${proposal.rule.label ? tx(proposal.rule.label) : tx('bez názvu')} (${proposal.rule.from}–${proposal.rule.to})` : tx('žiadne pravidlo nesedí')}</td>
                        <td className="px-3 py-2 font-mono">
                          {proposal.dhcp ? (
                            <span className="font-sans text-muted-foreground">{tx('pridelí router')}</span>
                          ) : (
                            (proposal.ip ?? <span className="font-sans text-destructive">{proposal.rule ? tx('rozsah je plný') : '—'}</span>)
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            className="size-4"
                            aria-label={tf('{0} má na zariadení DHCP', item.name)}
                            checked={dhcpIds.includes(item.id)}
                            onChange={(event) => setDhcpIds(event.target.checked ? [...dhcpIds, item.id] : dhcpIds.filter((id) => id !== item.id))}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <Button variant="ghost" size="sm" aria-label={tf('Nepriraďovať {0}', item.name)} onClick={() => setPicked(picked.filter((id) => id !== item.id))}>
                            <X className="size-4" aria-hidden />
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {save.isError && <p role="alert" className="text-sm text-destructive">{tx('Niektoré IP adresy sa nepodarilo uložiť. Skontrolujte oprávnenie „Vidieť IP a MAC adresy“.')}</p>}
          <div className="flex flex-wrap gap-2">
            <Button disabled={changes.length + dhcpMarks.length === 0 || save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? tx('Ukladám…') : tf('Uložiť ({0})', changes.length + dhcpMarks.length)}
            </Button>
            <Button variant="ghost" onClick={onClose}>{tx('Zavrieť')}</Button>
          </div>
        </>
      )}
    </div>
  )
}
