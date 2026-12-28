import type { ImportEntry } from './batch'
import { tx } from '@/lib/i18n'

// Viac naraz by prehliadač na telefóne zasekalo.
const AT_ONCE = 4

/** Súbory z pretiahnutia aj z celých priečinkov. */
export async function droppedFiles(transfer: DataTransfer): Promise<File[]> {
  // Položky treba prečítať hneď, po skončení udalosti ich prehliadač zabudne.
  const entries = [...transfer.items].map((item) => item.webkitGetAsEntry?.() ?? null).filter((entry) => entry !== null)
  if (entries.length === 0) return [...transfer.files]
  return (await Promise.all(entries.map(filesOf))).flat()
}

async function filesOf(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) return [await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject))]
  const reader = (entry as FileSystemDirectoryEntry).createReader()
  const found: FileSystemEntry[] = []
  // Obsah priečinka prichádza po častiach, koniec je prázdna časť.
  for (;;) {
    const part = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject))
    if (part.length === 0) break
    found.push(...part)
  }
  return (await Promise.all(found.map(filesOf))).flat()
}

/** PDF doklady; skryté súbory (napr. „._faktura.pdf“ z Macu na sieťovom disku) nimi nie sú. */
export const pdfFiles = (files: File[]) => files.filter((file) => !file.name.startsWith('.') && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)))

let counter = 0

/** Prečíta doklady v prehliadači, súbory nikam neodchádzajú. Knižnica na PDF sa stiahne až pri prvom čítaní. */
export async function readInvoiceFiles(files: File[], onProgress: (done: number) => void): Promise<ImportEntry[]> {
  const [{ extractPdfLines }, { looksLikeThomann, parseThomannDocument }] = await Promise.all([import('./pdf'), import('./thomann')])

  async function read(file: File): Promise<ImportEntry> {
    const entry = { id: `file-${++counter}`, fileName: file.name }
    try {
      const lines = await extractPdfLines(file)
      const document = parseThomannDocument(lines)
      if (document.items.length > 0) return { ...entry, document, problem: '' }
      return { ...entry, document: null, problem: looksLikeThomann(lines) ? tx('V súbore sa nenašli žiadne položky.') : tx('Zatiaľ viem čítať iba faktúry z Thomannu. Túto objednávku zadajte ručne.') }
    } catch {
      return { ...entry, document: null, problem: tx('Súbor sa nepodarilo prečítať. Je to PDF faktúra?') }
    }
  }

  const entries: ImportEntry[] = []
  let next = 0
  let done = 0
  async function reader() {
    while (next < files.length) {
      const index = next++
      entries[index] = await read(files[index])
      onProgress(++done)
    }
  }
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, files.length) }, reader))
  return entries
}
