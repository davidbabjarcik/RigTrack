import type { Lookup } from '@/features/equipment/model'
import { todayIso } from '@/lib/format'
import { createCredit, createOrder, fetchArticleMemory, fetchCreditNumbers, fetchOrders } from '../api'
import { orderSchema, type OrderFormValues, type RememberedArticle } from '../model'
import { articleCodes, planImport, repeatedArticles, saveEntries, type ImportEntry, type PlannedEntry, type SaveSteps } from './batch'
import type { ParsedDocument } from './thomann'
import { invoiceToFormValues, toCreditValues } from './toFormValues'
import { tx } from '@/lib/i18n'

type Batch = {
  companyId: string
  categories: Lookup[]
  /** Všetky doklady vo výbere, nielen tie, ktoré sa ukladajú. */
  entries: ImportEntry[]
}

/** Čo sa s tovarom z dokladov robilo naposledy; tovar bez predošlého nákupu v odpovedi nie je. */
export const rememberedFor = ({ companyId, categories }: Batch, documents: ParsedDocument[]) =>
  fetchArticleMemory(companyId, documents[0]?.supplier ?? '', documents.flatMap(articleCodes), categories)

/** Nákup z faktúry tak, ako sa uloží, keď ho človek nezmení. */
export const invoiceValues = ({ entries }: Batch, document: ParsedDocument, memory: Map<string, RememberedArticle>) =>
  invoiceToFormValues(document, memory, todayIso(), repeatedArticles(entries))

type Run = Batch & {
  saved: Record<string, string>
  chosen: Record<string, string>
  /** Ktoré doklady uložiť. */
  isPicked: (entry: PlannedEntry) => boolean
  /** Údaje spoločné pre všetky nákupy; čo chýba, ostane predvolené. */
  flags: Partial<OrderFormValues>
  onStart: (count: number) => void
  onResult: SaveSteps['onResult']
  stopped: () => boolean
}

/** Uloží vybrané faktúry ako nákupy a dobropisy k nim. Doklad, ktorý firma už má, nezapíše znova. */
export async function runImport({ saved, chosen, isPicked, flags, onStart, onResult, stopped, ...batch }: Run) {
  const { companyId, categories, entries } = batch
  const known = async () => {
    const [orders, credits] = await Promise.all([fetchOrders(companyId), fetchCreditNumbers(companyId)])
    return { orders, credits }
  }
  // Ten istý doklad mohol medzitým uložiť niekto iný, preto sa rozhoduje podľa čerstvého zoznamu.
  const queue = planImport(entries, { ...(await known()), saved, chosen }).filter(isPicked)
  onStart(queue.length)
  const memory = await rememberedFor(batch, queue.flatMap(({ document }) => (document?.type === 'invoice' ? [document] : [])))
  const bought = new Set<string>()

  await saveEntries(queue, {
    invoice: async ({ document }) => {
      const codes = articleCodes(document!)
      // Tovar z faktúry uloženej pred chvíľou už v technike je: ďalšie kusy sa k nemu pripočítajú.
      if (codes.some((code) => bought.has(code))) for (const [code, article] of await rememberedFor(batch, [document!])) memory.set(code, article)
      const values = orderSchema.safeParse({ ...invoiceValues(batch, document!, memory), ...flags })
      if (!values.success) throw new Error(tx(values.error.issues[0].message))
      const id = await createOrder(companyId, values.data, categories)
      for (const code of codes) bought.add(code)
      return id
    },
    credit: ({ document }, orderId) => createCredit(companyId, orderId, toCreditValues(document!, todayIso())),
    findStored: async (entry) => {
      const [found] = planImport([entry], await known())
      return found.state === 'stored' ? found.orderId : ''
    },
    onResult,
    stopped,
  })
}
