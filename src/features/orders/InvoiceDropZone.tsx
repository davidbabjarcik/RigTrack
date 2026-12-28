import { FileUp } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { droppedFiles, pdfFiles } from './import/files'
import { tf, tx } from '@/lib/i18n'

export type ZoneMessage = { text: string; failed: boolean }

type Props = {
  /** Koľko súborov je už prečítaných, kým sa číta. */
  reading: { done: number; total: number } | null
  disabled?: boolean
  message: ZoneMessage | null
  onFiles: (files: File[]) => void
}

/** Miesto na PDF faktúry a dobropisy: pretiahnuté súbory, celý priečinok alebo výber zo zariadenia. */
export function InvoiceDropZone({ reading, disabled = false, message, onFiles }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [nothing, setNothing] = useState(false)
  const busy = disabled || reading !== null

  function take(files: File[]) {
    const pdfs = pdfFiles(files)
    setNothing(pdfs.length === 0)
    if (pdfs.length > 0) onFiles(pdfs)
  }

  async function handleDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    if (!busy) take(await droppedFiles(event.dataTransfer))
  }

  const shown = nothing ? { text: tx('Vo výbere nie je žiadne PDF.'), failed: true } : message
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => void handleDrop(event)}
      className={cn('rounded-xl border-2 border-dashed bg-surface p-5 text-center transition-colors', dragging && !busy && 'border-accent bg-accent/10')}
    >
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        aria-label={tx('PDF faktúry a dobropisy')}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          event.target.value = ''
          if (files.length > 0) take(files)
        }}
      />
      <FileUp className="mx-auto size-7 text-muted-foreground" aria-hidden />
      <p className="mt-2 font-medium">{dragging && !busy ? tx('Pustite súbory sem') : tx('Pretiahnite sem PDF faktúry a dobropisy z Thomannu')}</p>
      <p className="mt-1 text-sm text-muted-foreground">{tx('Jednu, viac naraz alebo celý priečinok. Súbory sa čítajú vo vašom prehliadači a nikam sa neodosielajú.')}</p>
      <Button variant="outline" size="sm" className="mt-3" disabled={busy} onClick={() => input.current?.click()}>
        {reading ? tf('Čítam {0} z {1}…', reading.done, reading.total) : tx('alebo vybrať súbory')}
      </Button>
      {shown && !reading && (
        <p role={shown.failed ? 'alert' : 'status'} className={cn('mt-3 text-sm', shown.failed && 'text-destructive')}>
          {shown.text}
        </p>
      )}
    </div>
  )
}
