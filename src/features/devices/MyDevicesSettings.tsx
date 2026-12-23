import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Laptop, Pencil, Plus, Smartphone, Tablet, Trash2, Wifi, X, type LucideIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Field, SelectField } from '@/components/ui/field'
import { useNetworks } from '@/features/networks/api'
import { deleteDevice, deviceKeys, isDuplicateMac, saveDevice, useDevices } from './api'
import { detectPlatform, guessDevice, MAC_GUIDE, PLATFORM_LABELS, PLATFORMS, type Platform } from './macGuide'
import { MacLabelButton } from './MacLabelButton'
import { DEVICE_KIND_LABELS, DEVICE_KINDS, deviceSchema, isRandomMac, type DeviceFormInput, type DeviceFormValues, type DeviceKind, type MemberDevice } from './model'
import { tx, tf } from '@/lib/i18n'

const DEVICE_ICONS: Record<DeviceKind, LucideIcon> = { phone: Smartphone, laptop: Laptop, tablet: Tablet, other: Wifi }

const here = () => (typeof navigator === 'undefined' ? { userAgent: '', touchPoints: 0 } : { userAgent: navigator.userAgent, touchPoints: navigator.maxTouchPoints ?? 0 })

/** Návod, kde nájsť MAC, pre systém, na ktorom je appka otvorená (dá sa prepnúť na iný). */
export function MacGuide({ open }: { open?: boolean }) {
  const { userAgent, touchPoints } = here()
  const [platform, setPlatform] = useState<Platform>(() => detectPlatform(userAgent, touchPoints))
  const guide = MAC_GUIDE[platform]
  return (
    <details open={open} className="text-sm">
      <summary className="cursor-pointer text-accent">{tx('Kde nájdem MAC adresu?')}</summary>
      <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label={tx('Systém zariadenia')}>
        {PLATFORMS.map((item) => (
          <Button key={item} size="sm" variant={item === platform ? 'default' : 'outline'} aria-pressed={item === platform} onClick={() => setPlatform(item)}>
            {tx(PLATFORM_LABELS[item])}
          </Button>
        ))}
      </div>
      <ol className="mt-2 list-decimal pl-5 text-muted-foreground">
        {guide.find.map((step) => (
          <li key={step}>{tx(step)}</li>
        ))}
      </ol>
      <p className="mt-1 text-muted-foreground">
        <span className="font-medium text-foreground">{tx('Súkromná adresa:')}</span> {tx(guide.privacy)}
      </p>
      <p className="mt-1 text-muted-foreground">{tx('Prehliadač MAC adresu z bezpečnostných dôvodov neprezradí, preto ju treba opísať alebo odfotiť zo štítku.')}</p>
    </details>
  )
}

function DeviceForm({ companyId, userId, current, onDone }: { companyId: string; userId: string; current: MemberDevice | null; onDone: () => void }) {
  const queryClient = useQueryClient()
  const ssidListId = useId()
  const companyNetworks = useNetworks(companyId)
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<DeviceFormInput, unknown, DeviceFormValues>({
    resolver: zodResolver(deviceSchema),
    defaultValues: current
      ? { kind: current.kind, name: current.name, mac: current.mac, ethernetMac: current.ethernetMac, note: current.note, networks: current.networks }
      : { ...guessDevice(here().userAgent, here().touchPoints), mac: '', ethernetMac: '', note: '', networks: [] },
  })
  const networks = useFieldArray({ control, name: 'networks' })
  const save = useMutation({
    mutationFn: (values: DeviceFormValues) => saveDevice(companyId, current?.id ?? null, values, userId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: deviceKeys.list(companyId) })
      onDone()
    },
  })
  return (
    <form onSubmit={handleSubmit((values) => save.mutate(values))} className="mt-3 flex flex-col gap-3 rounded-lg border p-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <SelectField label={tx('Druh')} {...register('kind')}>
          {DEVICE_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {tx(DEVICE_KIND_LABELS[kind])}
            </option>
          ))}
        </SelectField>
        <Field label={tx('Názov')} placeholder={tx('napr. iPhone 15, MacBook')} error={errors.name?.message} {...register('name')} />
        <div className="flex flex-col gap-1">
          <Field label={tx('MAC Wi-Fi')} placeholder={tx('AA:BB:CC:DD:EE:FF')} autoComplete="off" autoCapitalize="characters" error={errors.mac?.message} {...register('mac')} />
          <MacLabelButton onPick={(mac) => setValue('mac', mac, { shouldDirty: true, shouldValidate: true })} />
        </div>
      </div>
      <MacGuide open={!current} />
      <Field
        label={tx('MAC ethernet / LAN (nepovinné)')}
        placeholder={tx('napr. notebook s káblom')}
        autoComplete="off"
        autoCapitalize="characters"
        className="sm:w-1/2"
        error={errors.ethernetMac?.message}
        {...register('ethernetMac')}
      />
      <MacLabelButton onPick={(mac) => setValue('ethernetMac', mac, { shouldDirty: true, shouldValidate: true })} />
      <Field label={tx('Poznámka')} placeholder={tx('nepovinné')} error={errors.note?.message} {...register('note')} />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">{tx('Wi-Fi siete (IP adresa a MAC v danej sieti)')}</legend>
        {networks.fields.map((field, index) => (
          <div key={field.id} className="grid items-start gap-2 rounded-lg border p-2 sm:grid-cols-[1fr_1fr_1fr_auto_auto]">
            <Field label={tx('Sieť (SSID / názov)')} list={ssidListId} autoComplete="off" error={errors.networks?.[index]?.ssid?.message} {...register(`networks.${index}.ssid`)} />
            <Field label={tx('IP adresa (pevná)')} placeholder={tx('prázdne pri DHCP')} inputMode="decimal" autoComplete="off" error={errors.networks?.[index]?.ip?.message} {...register(`networks.${index}.ip`)} />
            <Field
              label={tx('MAC v tejto sieti')}
              placeholder={tx('ak je iná (súkromná)')}
              autoComplete="off"
              autoCapitalize="characters"
              error={errors.networks?.[index]?.mac?.message}
              {...register(`networks.${index}.mac`)}
            />
            <span className="flex flex-col gap-1 text-sm sm:mt-6">
              <select aria-label={tx('Pripojenie')} className="h-9 rounded-lg border bg-surface px-2" {...register(`networks.${index}.via`)}>
                <option value="wifi">{tx('Wi-Fi')}</option>
                <option value="ethernet">{tx('Kábel (LAN)')}</option>
              </select>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="size-4" {...register(`networks.${index}.dhcp`)} />{tx('DHCP')}</label>
            </span>
            <Button variant="ghost" size="sm" className="sm:mt-7" aria-label={tx('Odobrať sieť')} onClick={() => networks.remove(index)}>
              <X className="size-4" aria-hidden />
            </Button>
          </div>
        ))}
        <datalist id={ssidListId}>
          {(companyNetworks.data ?? []).map((network) => (
            <option key={network.id} value={network.ssid} />
          ))}
        </datalist>
        <Button variant="outline" size="sm" className="self-start" disabled={networks.fields.length >= 20} onClick={() => networks.append({ ssid: '', ip: '', mac: '', dhcp: false, via: 'wifi' })}>
          <Plus className="size-4" aria-hidden />{tx('Pridať Wi-Fi sieť')}</Button>
      </fieldset>

      {save.isError && (
        <p role="alert" className="text-sm text-destructive">
          {isDuplicateMac(save.error) ? tx('Toto zariadenie (MAC) už vo firme niekto zapísal.') : tx('Nepodarilo sa uložiť. Ak ste ešte nespustili migrácie 0051 a 0052, urobte to.')}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={save.isPending}>
          {save.isPending ? tx('Ukladám…') : current ? tx('Uložiť') : tx('Pridať zariadenie')}
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone}>{tx('Zrušiť')}</Button>
      </div>
    </form>
  )
}

/** Riadok zariadenia (aj v sieťovej tabuľke). */
export function DeviceRow({
  device,
  owner,
  onEdit,
  onDelete,
  deleting,
}: {
  device: MemberDevice
  owner?: string
  onEdit?: () => void
  onDelete?: () => void
  deleting?: boolean
}) {
  const Icon = DEVICE_ICONS[device.kind]
  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{device.name}</span>
        <span className="block truncate text-sm text-muted-foreground">
          {[owner, tx(DEVICE_KIND_LABELS[device.kind]), device.note].filter(Boolean).join(' · ')}
        </span>
        {device.networks.map((network, index) => (
          <span key={index} className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
            <Wifi className="size-3.5" aria-hidden />
            <span className="font-medium text-foreground">{network.ssid}</span>
            {network.ip ? <span className="font-mono">{network.ip}</span> : network.dhcp && <span>{tx('DHCP')}</span>}
            {network.via === 'ethernet' && <span>{tx('kábel')}</span>}
            {network.mac && network.mac !== device.mac && <span className="font-mono">{network.mac}</span>}
          </span>
        ))}
      </span>
      <span className="shrink-0 text-right font-mono text-sm">
        {device.mac}
        {device.ethernetMac && <span className="block text-xs text-muted-foreground">{tx('LAN')}{' '}{device.ethernetMac}</span>}
        {isRandomMac(device.mac) && <span className="block font-sans text-xs text-amber-700 dark:text-amber-300">{tx('súkromná (náhodná) adresa')}</span>}
      </span>
      {onEdit && (
        <Button variant="ghost" size="sm" aria-label={tf('Upraviť {0}', device.name)} onClick={onEdit}>
          <Pencil className="size-4" aria-hidden />
        </Button>
      )}
      {onDelete && (
        <Button variant="ghost" size="sm" aria-label={tf('Odstrániť {0}', device.name)} disabled={deleting} onClick={onDelete}>
          <Trash2 className="size-4" aria-hidden />
        </Button>
      )}
    </li>
  )
}

/** Zariadenia jedného člena so zoznamom a pridaním (v Nastaveniach svoje, v karte zamestnanca jeho). */
export function DeviceList({ companyId, userId, canEdit, empty }: { companyId: string; userId: string; canEdit: boolean; empty?: string }) {
  const queryClient = useQueryClient()
  const devices = useDevices(companyId)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const remove = useMutation({
    mutationFn: (id: string) => deleteDevice(companyId, id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: deviceKeys.list(companyId) }),
  })
  const mine = (devices.data ?? []).filter((device) => device.userId === userId)
  return (
    <>
      {/* Chyba len pri prvom načítaní; keď zlyhá len obnova na pozadí (napr. výpadok siete), zoznam ostane. */}
      {devices.isError && !devices.data && (
        <p role="alert" className="mt-3 text-sm text-destructive">{tx('Zariadenia sa nepodarilo načítať. Táto časť databázy ešte nie je pripravená – kontaktujte vývojára aplikácie.')}</p>
      )}
      {mine.length > 0 ? (
        <ul className="mt-3 divide-y overflow-hidden rounded-lg border bg-surface">
          {mine.map((device) =>
            editing === device.id ? (
              <li key={device.id} className="p-2">
                <DeviceForm companyId={companyId} userId={userId} current={device} onDone={() => setEditing(null)} />
              </li>
            ) : (
            <DeviceRow
              key={device.id}
              device={device}
              onEdit={canEdit ? () => setEditing(device.id) : undefined}
              deleting={remove.isPending}
              onDelete={
                canEdit
                  ? () => {
                      if (window.confirm(tf('Odstrániť zariadenie {0}?', device.name))) remove.mutate(device.id)
                    }
                  : undefined
              }
            />
            ),
          )}
        </ul>
      ) : (
        devices.isSuccess && empty && <p className="mt-3 text-sm text-muted-foreground">{empty}</p>
      )}
      {canEdit &&
        (editing === 'new' ? (
          <DeviceForm companyId={companyId} userId={userId} current={null} onDone={() => setEditing(null)} />
        ) : (
          <Button variant="outline" size="sm" className="mt-3" disabled={devices.isError} onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden />{tx('Pridať zariadenie')}</Button>
        ))}
    </>
  )
}

/** Moje zariadenia (mobil, notebook, iPad) s MAC adresou, napr. na povolenie v sieti na akciách. */
export function MyDevicesSettings({ companyId, userId }: { companyId: string; userId: string }) {
  return (
    <div className="rounded-xl border bg-surface p-4">
      <p className="text-sm text-muted-foreground">{tx('Zapíšte svoje mobily, notebooky a tablety s MAC adresou a pri každej Wi-Fi sieti aj IP adresu. Nie je to technika firmy – uvidí ich len admin a skladník (v Sieťach a vo vašej karte zamestnanca), napr. keď treba zariadenia povoliť v sieti na akcii.')}</p>
      <DeviceList companyId={companyId} userId={userId} canEdit />
    </div>
  )
}
