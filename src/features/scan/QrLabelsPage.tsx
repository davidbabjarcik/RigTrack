import { useMutation, useQueryClient } from '@tanstack/react-query'
import { markPrinted, printKeys, useClearPrinted } from '@/features/print/api'
import { PaperSheet } from '@/components/print/PaperSheet'
import { Barcode } from '@/components/print/Barcode'
import { barcodeCanvas } from '@/components/print/barcodeCanvas'
import { PrintButton } from '@/components/print/PrintButton'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Download } from 'lucide-react'
import { useState, useRef } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { Button, LinkButton } from '@/components/ui/button'
import { downloadCanvas, fileSlug, qrCanvas } from '@/features/cases/canvas'
import { caseTitle } from '@/features/cases/model'
import { useCases } from '@/features/cases/useCases'
import { useCompany } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import { unitIdsOf } from '@/features/equipment/model'
import { QrCode } from '@/features/networks/QrCode'
import { fetchWarehouse, warehouseKeys } from '@/features/warehouse/api'
import { isStructure } from '@/features/warehouse/model'
import { qrUrl } from './qr'
import { AddToPrintButton } from '@/features/print/AddToPrintButton'
import { clampQrMm, QR_MM_MAX, QR_MM_MIN, QR_SIZE_LABELS, QR_SIZES, useCompanyPrefs, type QrSize } from '@/features/print/api'
import { cn } from '@/lib/utils'
import { useUserPrefs } from '@/features/settings/userPrefs'
import { tf, tx } from '@/lib/i18n'
import { can } from '@/lib/permissions'
import { isLabelCode, newLabelCode } from './codes'
import { addItemCodes, codeKeys, useItemCodes } from './codesApi'

/** Samotný QR kód ako PNG (bez textu, s malým bielym okrajom, aby sa dal naskenovať). */
async function downloadQr(item: { url: string; name: string; number: string }) {
  const canvas = await qrCanvas(item.url, 1024, 2)
  downloadCanvas(canvas, `qr-${fileSlug([item.name, item.number].filter(Boolean).join('-'))}.png`)
}

function downloadBarcode(item: { code: string; name: string }) {
  downloadCanvas(barcodeCanvas(item.code), `ciarovy-kod-${fileSlug(item.name)}.png`)
}

/** Užší čiarový kód by bežná čítačka neprečítala. */
const BARCODE_MM_MIN = 35

/** Rozloženie štítkov na A4 podľa veľkosti: stĺpce, veľkosť QR a písma (pri tlači na celú šírku strany). */
const SIZE_LOOK: Record<Exclude<QrSize, 'custom'>, { grid: string; card: string; qr: string; name: string; small: string }> = {
  small: { grid: 'grid-cols-3 sm:grid-cols-4 print:grid-cols-4', card: 'p-1.5', qr: 'max-w-32', name: 'text-xs', small: 'text-[10px]' },
  medium: { grid: 'grid-cols-2 sm:grid-cols-3 print:grid-cols-3', card: 'p-2', qr: 'max-w-44', name: 'text-sm', small: 'text-xs' },
  large: { grid: 'grid-cols-1 sm:grid-cols-2 print:grid-cols-2', card: 'p-4', qr: 'max-w-64', name: 'text-xl', small: 'text-sm' },
  xl: { grid: 'grid-cols-1 print:grid-cols-1', card: 'p-6 print:min-h-[125mm] justify-center', qr: 'max-w-[110mm]', name: 'text-4xl', small: 'text-lg' },
}

const PRINT_CSS = `
@page { size: A4; margin: 10mm; @top-left { content: ""; } @top-center { content: ""; } @top-right { content: ""; } @bottom-left { content: ""; } @bottom-center { content: ""; } @bottom-right { content: ""; } }
@media print { html, body { background: #fff !important; } }
`

/** QR štítky na tlač (3 v rade): jeden kus (?ids=…) alebo všetky cases / všetka technika. */
export function QrLabelsPage() {
  const sheet = useRef<HTMLDivElement>(null)
  const { type = 'cases' } = useParams()
  const [params] = useSearchParams()
  const company = useCompany().active!
  const clearPrinted = useClearPrinted(company.companyId)
  // Páska Brother sa vráti sem (Späť), nie na techniku.
  const here = useLocation()
  const companyPrefs = useCompanyPrefs(company.companyId).data
  const [chosenSize, setSize] = useState<QrSize | null>(null)
  const size: QrSize = chosenSize ?? companyPrefs?.qrSize ?? 'medium'
  const look = SIZE_LOOK[size === 'custom' ? 'medium' : size]
  // Vlastná veľkosť: strana QR v mm, písmo sa prispôsobí; stĺpcov je toľko, koľko sa zmestí na A4.
  const [chosenMm, setMm] = useState<string | null>(null)
  const custom = size === 'custom'
  // Čo je pod QR: dá sa vypnúť všetko (len samotný kód). Ukladá sa k účtu.
  const { prefs: userPrefs, update: updateUserPrefs } = useUserPrefs()
  const text = { name: true, place: true, number: true, company: true, ...userPrefs.qrText }
  const toggleText = (key: keyof typeof text) => updateUserPrefs({ qrText: { ...text, [key]: !text[key] } })
  const companyId = company.companyId
  const queryClient = useQueryClient()
  const isCases = type === 'cases'
  const isSpots = type === 'spots'
  // Čiarový kód pre čítačky, ktoré QR neprečítajú. Miesta v sklade ho nemajú.
  const [barcodeChosen, setBarcode] = useState(false)
  const barcode = barcodeChosen && !isSpots
  const mm = Math.max(barcode ? BARCODE_MM_MIN : QR_MM_MIN, clampQrMm(Number(chosenMm ?? companyPrefs?.qrMm ?? 50)))
  const codes = useItemCodes(companyId)
  const create = useMutation({
    mutationFn: (missing: { kind: 'case' | 'equipment' | 'spot'; id: string; unit?: number }[]) => {
      const taken = new Set((codes.data ?? []).map((item) => item.code))
      return addItemCodes(
        companyId,
        missing.map((item) => {
          const code = newLabelCode(taken)
          taken.add(code)
          return { code, equipmentId: item.kind === 'equipment' ? item.id : null, unit: item.unit ?? null, caseId: item.kind === 'case' ? item.id : null }
        }),
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: codeKeys.list(companyId) }),
  })
  const cases = useCases(companyId)
  const equipment = useQuery({ queryKey: equipmentKeys.list(companyId), queryFn: () => fetchEquipmentList(companyId), enabled: !isCases && !isSpots })
  const plan = useQuery({ queryKey: warehouseKeys.plan(companyId), queryFn: () => fetchWarehouse(companyId), enabled: isSpots })
  const source = isSpots ? plan : isCases ? cases : equipment
  if (source.isPending) return <LoadingBlock />
  if (source.isError) return <ErrorBlock message="Štítky sa nepodarilo načítať." />

  const ids = new Set((params.get('ids') ?? '').split(',').filter(Boolean))
  type LabelRecord = { id: string; key: string; name: string; number: string; kind: 'spot' | 'case' | 'equipment'; unit?: number; place?: string }
  // Pri technike v case aj v ktorom (napr. #3 a #4 v „Beam case #2“).
  const placeOf = (caseId: string | null) => {
    const found = caseId ? (cases.data ?? []).find((item) => item.id === caseId) : undefined
    return found ? caseTitle(found) : undefined
  }
  const records: LabelRecord[] = isSpots
    ? (plan.data?.spots ?? []).filter((spot) => !isStructure(spot.kind)).map((spot) => ({ id: spot.id, key: spot.id, name: spot.name, number: spot.levels > 1 ? tf('{0} poschodia', spot.levels) : '', kind: 'spot' as const }))
    : isCases
      ? (cases.data ?? []).map((item) => ({ id: item.id, key: item.id, name: caseTitle(item), number: item.inventoryNumber, kind: 'case' as const }))
      : // Technika po kusoch: každý kus (#1, #2…) má vlastný štítok s QR.
        (equipment.data ?? []).flatMap((item) =>
          item.trackUnits && item.quantity > 1
            ? unitIdsOf(item).map((unit) => ({ id: item.id, key: `${item.id}-${unit}`, name: `${item.name} #${unit}`, number: item.unitInfo?.[unit]?.inv ?? '', kind: 'equipment' as const, unit, place: placeOf(item.caseId) }))
            : [{ id: item.id, key: item.id, name: item.name, number: item.inventoryNumber, kind: 'equipment' as const, place: placeOf(item.caseId) }],
        )
  const labelCodes = new Map((codes.data ?? []).filter((item) => isLabelCode(item.code)).map((item) => [`${item.caseId ?? item.equipmentId}-${item.unit ?? ''}`, item.code]))
  const codeOf = (item: LabelRecord) => labelCodes.get(`${item.id}-${item.unit ?? ''}`) ?? ''
  const shown = records.filter((item) => ids.size === 0 || ids.has(item.id))
  const missing = barcode && codes.data ? shown.filter((item) => !codeOf(item)) : []
  const canCreate = can(company, isCases ? 'cases.edit' : 'equipment.edit')
  const items = shown
    .filter((item) => !barcode || codeOf(item))
    .map((item) => ({ id: item.key, code: codeOf(item), name: item.name, number: item.number, place: item.place, url: qrUrl({ kind: item.kind, id: item.id, unit: item.unit }, window.location.origin) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'sk', { numeric: true }))
  const base = isSpots ? '/warehouse' : `/${isCases ? 'cases' : 'equipment'}`
  const back = params.get('back') ?? (ids.size === 1 && !isSpots ? `${base}/${[...ids][0]}` : base)

  return (
    <div className="min-h-dvh bg-background p-6 text-foreground print:bg-white print:p-0 print:text-black">
      <style>{PRINT_CSS}</style>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to={back} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden />
          Späť
        </Link>
        <p className="text-sm text-muted-foreground">{barcode ? tf('Štítky: {0}', items.length) : <>{items.length} štítkov · QR otvorí detail v appke</>}</p>
        <div className="flex flex-wrap gap-2">
          {!barcode && items.length > 0 && (
            <AddToPrintButton companyId={company.companyId} kind={isSpots ? 'spot' : isCases ? 'case' : 'equipment'} targetIds={[...new Set(records.filter((item) => ids.size === 0 || ids.has(item.id)).map((item) => item.id))]} />
          )}
          {items.length > 0 && (
            <Button
              variant="outline"
              title={barcode ? undefined : "Stiahne každý QR kód ako samostatný PNG obrázok (prehliadač sa môže spýtať, či povoliť viac súborov)"}
              onClick={async () => {
                for (const item of items) {
                  if (barcode) downloadBarcode(item)
                  else await downloadQr(item)
                  await new Promise((resolve) => setTimeout(resolve, 300))
                }
              }}
            >
              <Download className="size-4" aria-hidden />
              {barcode ? tf('Stiahnuť kódy (PNG): {0}', items.length) : items.length === 1 ? 'Stiahnuť QR (PNG)' : tf('Stiahnuť všetky QR ({0} PNG)', items.length)}
            </Button>
          )}
          {!barcode && (isCases || type === 'equipment') && items.length > 0 && (
            <LinkButton
              variant="outline"
              to={`/labels/tape?${isCases ? 'cases' : 'ids'}=${[...new Set(records.filter((item) => ids.size === 0 || ids.has(item.id)).map((item) => item.id))].join(',')}&back=${encodeURIComponent(here.pathname + here.search)}`}
            >
              Štítky
            </LinkButton>
          )}
          {/* Veľkosť QR na A4 – predvolená z nastavení firmy; väčšie sa ľahšie skenujú (aj iPhonom). */}
          <select aria-label="Veľkosť štítkov" className="h-11 rounded-lg border bg-surface px-2 text-sm" value={size} onChange={(event) => setSize(event.target.value as QrSize)}>
            {QR_SIZES.map((value) => (
              <option key={value} value={value}>
                {QR_SIZE_LABELS[value]}
              </option>
            ))}
          </select>
          {custom && (
            <label className="flex items-center gap-1.5 text-sm">
              <input
                type="number"
                min={barcode ? BARCODE_MM_MIN : QR_MM_MIN}
                max={QR_MM_MAX}
                aria-label={barcode ? tx('Šírka čiarového kódu v mm') : 'Veľkosť QR v mm'}
                className="h-11 w-20 rounded-lg border bg-surface px-2"
                value={chosenMm ?? String(mm)}
                onChange={(event) => setMm(event.target.value)}
              />
              mm
            </label>
          )}
          <PrintButton
            sheet={sheet}
            fileName={barcode ? 'ciarove-kody' : 'qr-stitky'}
            marginMm={10}
            label="Tlačiť"
            // Zapamätať vytlačené QR štítky (Tlač → Bez QR štítku, stav pri technike a case).
            onPrinted={() =>
              barcode
                ? undefined
                : isSpots
                ? clearPrinted([...new Set(records.filter((item) => ids.size === 0 || ids.has(item.id)).map((item) => item.id))].map((targetId) => ({ kind: 'spot' as const, targetId, label: 'qr' as const })))
                : void markPrinted(
                company.companyId,
                [...new Set(records.filter((item) => ids.size === 0 || ids.has(item.id)).map((item) => item.id))].map((targetId) => ({ kind: isCases ? ('case' as const) : ('equipment' as const), targetId, label: 'qr' as const })),
              )
                .then(() => queryClient.invalidateQueries({ queryKey: printKeys.queue(company.companyId) }))
                .catch(() => undefined)
            }
          />
        </div>
      </div>
      {!isSpots && (
        <div className="mb-4 flex flex-col items-start gap-2 text-sm print:hidden">
          <div role="radiogroup" aria-label={tx('Čo bude na štítku')} className="flex gap-1 rounded-lg bg-muted p-1">
            {[false, true].map((value) => (
              <button
                key={String(value)}
                type="button"
                role="radio"
                aria-checked={barcode === value}
                onClick={() => setBarcode(value)}
                className={cn('rounded-md px-3 py-1.5 font-medium', barcode === value ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
              >
                {value ? tx('Čiarový kód') : tx('QR kód')}
              </button>
            ))}
          </div>
          {barcode && codes.isError && <p role="alert" className="text-destructive">{tx('Kódy sa nepodarilo načítať. Skúste to znova.')}</p>}
          {missing.length > 0 && (
            <>
              <p>{canCreate ? tf('Bez čiarového kódu na štítok: {0}. Appka ho vytvorí a rovno priradí, skener ho potom spozná.', missing.length) : tf('Bez čiarového kódu na štítok: {0}. Vytvoriť ho môže niekto s právom upravovať.', missing.length)}</p>
              {canCreate && (
                <Button size="sm" disabled={create.isPending} onClick={() => create.mutate(missing)}>
                  {create.isPending ? tx('Vytváram…') : tf('Vytvoriť kódy ({0})', missing.length)}
                </Button>
              )}
            </>
          )}
          {create.isError && <p role="alert" className="text-destructive">{tx('Kódy sa nepodarilo vytvoriť. Skúste to znova.')}</p>}
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm print:hidden">
        <span className="text-muted-foreground">{barcode ? tx('Pod čiarovým kódom:') : 'Pod QR kódom:'}</span>
        {(
          [
            ['name', 'Názov'],
            ['place', 'V ktorom case'],
            ['number', 'Číslo / inventár'],
            ['company', 'Firma'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-center gap-1.5">
            <input type="checkbox" className="size-4" checked={text[key]} onChange={() => toggleText(key)} />
            {label}
          </label>
        ))}
      </div>
      {items.length === 0 ? (
        <p>Nie je čo tlačiť.</p>
      ) : (
        // Biely papier v šírke A4 (190 mm bez okrajov), aby veľkosť na obrazovke sedela s tlačou.
        <PaperSheet sheetRef={sheet} marginMm={10}>
        <ul className={cn('grid gap-3', !custom && look.grid)} style={custom ? { gridTemplateColumns: `repeat(auto-fill, ${mm + 8}mm)`, justifyContent: 'center' } : undefined}>
          {items.map((item) => (
            <li key={item.id} className={cn('flex break-inside-avoid flex-col items-center rounded-lg border border-neutral-400 text-center', custom ? 'p-[4mm]' : look.card)}>
              {barcode ? <Barcode text={item.code} label={tf('Čiarový kód: {0}', item.name)} widthMm={custom ? mm : undefined} /> : <QrCode text={item.url} label={tf('QR kód: {0}', item.name)} className={cn('w-full', !custom && look.qr)} style={custom ? { width: `${mm}mm`, maxWidth: `${mm}mm` } : undefined} />}
              {text.name && <p className={cn('mt-1 line-clamp-2 font-bold', !custom && look.name)} style={custom ? { fontSize: `${Math.max(2.6, mm * 0.085)}mm`, lineHeight: 1.15 } : undefined}>
                {item.name}
              </p>}
              {text.place && item.place && (
                <p className={cn('font-medium', !custom && look.small)} style={custom ? { fontSize: `${Math.max(2.2, mm * 0.055)}mm` } : undefined}>
                  v {item.place}
                </p>
              )}
              {(text.number || text.company) && (
                <p className={cn('text-neutral-600', !custom && look.small)} style={custom ? { fontSize: `${Math.max(2.2, mm * 0.05)}mm` } : undefined}>
                  {[text.number && item.number, text.company && company.companyName].filter(Boolean).join(' · ')}
                </p>
              )}
              <button type="button" className="mt-1 inline-flex items-center gap-1 text-xs text-neutral-600 hover:text-black print:hidden" onClick={() => (barcode ? downloadBarcode(item) : void downloadQr(item))}>
                <Download className="size-3.5" aria-hidden />
                PNG
              </button>
            </li>
          ))}
        </ul>
        </PaperSheet>
      )}
    </div>
  )
}
