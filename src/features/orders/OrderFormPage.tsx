import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ErrorBlock, LoadingBlock } from '@/components/feedback/QueryState'
import { PageHeader } from '@/components/layout/PageHeader'
import { useAuth } from '@/features/auth/auth-context'
import { useCompany } from '@/features/companies/company-context'
import { equipmentKeys, fetchEquipmentList } from '@/features/equipment/api'
import type { Equipment, Lookup } from '@/features/equipment/model'
import { useEquipmentLookups } from '@/features/equipment/useEquipmentLookups'
import { todayIso } from '@/lib/format'
import { can } from '@/lib/permissions'
import { fetchArticleMemory, fetchOrders, orderKeys } from './api'
import { articleCodes, planImport, type ImportEntry, type PlannedEntry } from './import/batch'
import { readInvoiceFiles } from './import/files'
import { invoiceToFormValues } from './import/toFormValues'
import { InvoiceDropZone, type ZoneMessage } from './InvoiceDropZone'
import { InvoiceImportList } from './InvoiceImportList'
import { newOrderFlags, restockItems, type OrderFormValues } from './model'
import { OrderForm } from './OrderForm'
import { tx, tf } from '@/lib/i18n'

type Props = { companyId: string; equipment: Equipment[]; categories: Lookup[]; restock: string[] }

function emptyOrder({ equipment, categories, restock }: Props, userId: string): OrderFormValues {
  const rows = equipment.filter((item) => restock.includes(item.id))
  return {
    source: 'shop',
    // Všetko z „Treba kúpiť“ má Thomann číslo – dodávateľ Thomann (kódy sa stanú odkazmi).
    supplier: rows.length > 0 && rows.every((item) => item.attributes.thomannCode) ? 'Thomann' : '',
    seller: '',
    orderNumber: '',
    orderedAt: todayIso(),
    currency: 'EUR',
    note: '',
    // Z „Treba kúpiť“: riadky pripočítané k existujúcej technike, počet tak, aby bola zásoba nad hranicou.
    items: restockItems(equipment, categories, restock),
    ...newOrderFlags(userId),
  }
}

/** Nový nákup: formulár, alebo pri viacerých faktúrach a dobropisoch zoznam na hromadné uloženie. */
function NewOrder(props: Props) {
  const { companyId, equipment, categories } = props
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const userId = useAuth().session?.user.id ?? ''
  const [form, setForm] = useState(() => ({ key: 0, values: emptyOrder(props, userId) }))
  const [entries, setEntries] = useState<ImportEntry[]>([])
  const [reading, setReading] = useState<{ done: number; total: number } | null>(null)
  const [message, setMessage] = useState<ZoneMessage | null>(null)

  async function fillForm({ document, reason }: PlannedEntry) {
    const remembered = await fetchArticleMemory(companyId, document!.supplier, articleCodes(document!), categories)
    setForm(({ key }) => ({ key: key + 1, values: { ...invoiceToFormValues(document!, remembered, todayIso()), ...newOrderFlags(userId) } }))
    const known = document!.items.filter((item) => remembered.has(item.articleNumber)).length
    setMessage({
      failed: false,
      text: [
        tf('Načítaných {0} položiek z faktúry {1}. ', document!.items.length, document!.number).trim(),
        known > 0 && tf('Pri {0} z nich som predvolil to isté, čo ste zvolili naposledy. ', known).trim(),
        reason,
        tx('Skontrolujte názvy a čo sa má stať v technike, potom uložte.'),
      ]
        .filter(Boolean)
        .join(' '),
    })
  }

  async function addFiles(files: File[]) {
    setMessage(null)
    setReading({ done: 0, total: files.length })
    try {
      const read = await readInvoiceFiles(files, (done) => setReading({ done, total: files.length }))
      // Jedna nová faktúra vyplní formulár; viac dokladov, dobropis alebo už uložená faktúra idú do zoznamu.
      const alone = entries.length === 0 && read.length === 1 ? read[0] : null
      if (alone && !alone.document) return setMessage({ text: alone.problem, failed: true })
      if (alone?.document?.type === 'invoice') {
        const orders = await queryClient.fetchQuery({ queryKey: orderKeys.list(companyId), queryFn: () => fetchOrders(companyId) })
        const [planned] = planImport([alone], { orders, credits: [] })
        if (planned.state !== 'stored') return await fillForm(planned)
      }
      setEntries((current) => [...current, ...read])
    } catch {
      setMessage({ text: tx('Súbory sa nepodarilo spracovať. Skontrolujte pripojenie a skúste to znova.'), failed: true })
    } finally {
      setReading(null)
    }
  }

  if (entries.length > 0) {
    return (
      <>
        <PageHeader title={tx('Faktúry a dobropisy')} description={tx('Čo je označené, sa uloží naraz. Každá faktúra bude samostatná objednávka, dobropis sa pripíše k svojej faktúre.')} />
        <InvoiceImportList companyId={companyId} equipment={equipment} categories={categories} entries={entries} reading={reading} message={message} onFiles={(files) => void addFiles(files)} onClose={() => setEntries([])} />
      </>
    )
  }
  return (
    <>
      <PageHeader title={tx('Nová objednávka')} />
      <OrderForm
        key={form.key}
        companyId={companyId}
        equipment={equipment}
        categories={categories}
        initial={form.values}
        importZone={<InvoiceDropZone reading={reading} message={message} onFiles={(files) => void addFiles(files)} />}
        onSaved={(id) => navigate(`/orders/${id}`, { replace: true })}
      />
    </>
  )
}

export function OrderFormPage() {
  const company = useCompany().active!
  const [params] = useSearchParams()
  const restock = (params.get('restock') ?? '').split(',').filter(Boolean).slice(0, 100)
  const allowed = can(company, 'orders.edit')
  const lookups = useEquipmentLookups(company.companyId)
  const equipment = useQuery({
    queryKey: equipmentKeys.list(company.companyId),
    queryFn: () => fetchEquipmentList(company.companyId),
    enabled: allowed,
  })

  let problem
  if (!allowed) problem = <ErrorBlock message={tx('Objednávky môže zapisovať iba admin a skladník.')} />
  else if (lookups.isPending || equipment.isPending) problem = <LoadingBlock />
  else if (lookups.isError || equipment.isError) problem = <ErrorBlock message={tx('Údaje sa nepodarilo načítať.')} onRetry={() => void equipment.refetch()} />
  // Iná firma = iný nákup: rozpísaný formulár ani načítané doklady sa do nej neprenesú.
  else return <NewOrder key={company.companyId} companyId={company.companyId} equipment={equipment.data} categories={lookups.categories} restock={restock} />

  return (
    <>
      <PageHeader title={tx('Nová objednávka')} />
      {problem}
    </>
  )
}
