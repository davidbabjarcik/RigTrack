import { Flashlight, FlashlightOff, Volume2, VolumeX, X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { QrScanButton } from '@/features/networks/QrScanButton'
import { tx } from '@/lib/i18n'
import { useReaderInput } from './readerInput'
import { readScanSound, saveScanSound, scanFeedback, scanOutcome, unlockScanAudio } from './scanFeedback'

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string; format: string }[]> }
type DetectorClass = { new (options: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> }

// Bez ITF a Codabar: krátke a bez kontrolného súčtu, kamera v nich vidí kódy aj tam, kde nie sú.
const BARCODES = ['code_128', 'code_39', 'code_93', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'data_matrix']

/** Prečítaný text; `sure` = QR s kontrolou chýb, čiarový kód sa overí druhým prečítaním. */
type Reading = { text: string; sure: boolean } | null
type Reader = { read: (video: HTMLVideoElement) => Promise<Reading>; stop: () => void }

/** Kamera: čítanie zabudované v prehliadači (Android Chrome), inak jsQR a na čiarové kódy vlastný pracovník. */
async function createReader(): Promise<Reader> {
  const Native = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector
  const supported = (await Native?.getSupportedFormats?.()) ?? []
  if (Native && supported.includes('qr_code') && supported.includes('code_128')) {
    const detector = new Native({ formats: ['qr_code', ...BARCODES.filter((format) => supported.includes(format))] })
    const read = async (video: HTMLVideoElement) => {
      const found = (await detector.detect(video))[0]
      return found ? { text: found.rawValue, sure: found.format === 'qr_code' } : null
    }
    return { read, stop: () => {} }
  }
  const { default: jsQR } = await import('jsqr')
  const worker = new Worker(new URL('./barcodeWorker.ts', import.meta.url), { type: 'module' })
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const picture = (video: HTMLVideoElement, size: number) => {
    const scale = Math.min(1, size / Math.max(video.videoWidth, video.videoHeight))
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    if (!canvas.width || !canvas.height) return null
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    return context.getImageData(0, 0, canvas.width, canvas.height)
  }
  let busy = false
  let barcode: string | null = null
  worker.onmessage = (event: MessageEvent<string | null>) => {
    busy = false
    barcode = event.data
  }
  const read = async (video: HTMLVideoElement): Promise<Reading> => {
    const small = picture(video, 800)
    const qr = small && jsQR(small.data, small.width, small.height, { inversionAttempts: 'dontInvert' })?.data
    if (qr) return { text: qr, sure: true }
    // Jemné čiary potrebujú väčší obrázok. Pracovník počíta popri tom, výsledok sa vezme pri ďalšej snímke.
    const found = barcode
    barcode = null
    if (!busy) {
      const large = picture(video, 1280)
      if (large) {
        busy = true
        worker.postMessage(large, [large.data.buffer])
      }
    }
    return found ? { text: found, sure: false } : null
  }
  return { read, stop: () => worker.terminate() }
}

type Props = {
  title: string
  /** Spracuje prečítaný text; vrátená správa sa ukáže pod obrazom (pri skenovaní viacerých kódov za sebou). */
  onResult: (text: string) => string | void | Promise<string | void>
  /** Čo urobiť, kým sa nič nenaskenovalo. */
  hint?: string
  /** Ovládanie pod obrazom; `busy` = naskenované kódy sa ešte spracúvajú. */
  footer?: (busy: boolean) => ReactNode
  onClose: () => void
}

/**
 * Celoobrazovkové skenovanie: QR a čiarové kódy zadnou kamerou, čiarové kódy aj RFID čipy čítačkou, ktorá píše
 * ako klávesnica, alebo ručne. Ten istý kód z kamery sa znova spracuje až po chvíli.
 */
export function LiveScanner({ title, hint, footer, onResult, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const handler = useRef(onResult)
  // Pípnutie pri skenovaní (dá sa stlmiť); zvuk sa odomkne pri otvorení a pri každom ťuknutí.
  const [sound, setSound] = useState(readScanSound)
  const soundRef = useRef(sound)
  useEffect(() => {
    soundRef.current = sound
  }, [sound])
  const [typed, setTyped] = useState('')
  // Kódy idú po jednom: čítačka RFID ich pošle desiatky naraz a každý musí vidieť zoznam aj s predošlými.
  const queue = useRef(Promise.resolve())
  const [waiting, setWaiting] = useState(0)
  const respond = useCallback((text: string) => {
    setWaiting((count) => count + 1)
    queue.current = queue.current.then(async () => {
      let result: string | void
      try {
        const pending = flushSync(() => handler.current(text))
        result = await pending
      } catch {
        result = tx('✗ Nepodarilo sa. Skúste to znova.')
      }
      scanFeedback(scanOutcome(result), soundRef.current)
      if (result) setMessage(result)
      setWaiting((count) => count - 1)
    })
  }, [])
  useReaderInput(respond)
  // Blesk (baterka) zadnej kamery – len kde to prehliadač dovolí (hlavne Android Chrome).
  const track = useRef<MediaStreamTrack | null>(null)
  const [torchAvailable, setTorchAvailable] = useState(false)
  const [torch, setTorch] = useState(false)
  const toggleTorch = async () => {
    const next = !torch
    try {
      await track.current?.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] })
      setTorch(next)
    } catch {
      setTorchAvailable(false)
    }
  }
  useLayoutEffect(() => {
    handler.current = onResult
  }, [onResult])

  useEffect(() => {
    let stream: MediaStream | null = null
    let stopped = false
    let timer = 0
    let reader: Reader | null = null
    const last = { text: '', at: 0 }
    let unsure = ''
    unlockScanAudio()
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
        if (stopped || !video.current) return
        video.current.srcObject = stream
        track.current = stream.getVideoTracks()[0] ?? null
        const capabilities = (track.current?.getCapabilities?.() ?? {}) as MediaTrackCapabilities & { torch?: boolean }
        if (capabilities.torch) setTorchAvailable(true)
        await video.current.play()
        reader = await createReader()
        // Skener sa medzitým mohol zavrieť.
        if (stopped) return reader.stop()
        const { read } = reader
        const tick = async () => {
          if (stopped || !video.current) return
          try {
            const reading = video.current.readyState >= 2 ? await read(video.current) : null
            const text = reading && (reading.sure || reading.text === unsure) ? reading.text : ''
            if (reading && !reading.sure) unsure = reading.text
            const now = Date.now()
            if (text && (text !== last.text || now - last.at > 2500)) {
              last.text = text
              last.at = now
              respond(text)
            }
          } catch {
            // Jedna nepodarená snímka nevadí, skúsi sa ďalšia.
          }
          timer = window.setTimeout(tick, 200)
        }
        void tick()
      } catch {
        if (!stopped) setFailed(true)
      }
    })()
    return () => {
      stopped = true
      window.clearTimeout(timer)
      reader?.stop()
      stream?.getTracks().forEach((item) => item.stop())
    }
  }, [respond])

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label={title} onPointerDown={unlockScanAudio}>
      <div className="flex items-center justify-between gap-3 p-3">
        <p className="font-medium">{title}</p>
        <div className="flex gap-2">
          {torchAvailable && !failed && (
            <Button variant="outline" size="sm" aria-pressed={torch} className={torch ? 'bg-white text-black hover:bg-white/90' : 'bg-black text-white'} onClick={() => void toggleTorch()}>
              {torch ? <FlashlightOff className="size-4" aria-hidden /> : <Flashlight className="size-4" aria-hidden />}
              {torch ? tx('Vypnúť blesk') : 'Blesk'}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            aria-pressed={sound}
            aria-label={sound ? tx('Vypnúť zvuk') : tx('Zapnúť zvuk')}
            className="bg-black text-white"
            onClick={() => {
              setSound(!sound)
              saveScanSound(!sound)
            }}
          >
            {sound ? <Volume2 className="size-4" aria-hidden /> : <VolumeX className="size-4" aria-hidden />}
          </Button>
          <Button variant="outline" size="sm" className="bg-black text-white" onClick={onClose}>
            <X className="size-4" aria-hidden />{tx('Zavrieť')}</Button>
        </div>
      </div>
      {failed ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <p>{tx('Kamera sa nespustila (chýba povolenie alebo ju používa iná appka). QR kód môžete aj odfotiť, čiarový kód naskenovať čítačkou alebo napísať:')}</p>
          <div className="text-foreground">
            <QrScanButton label={tx('Odfotiť QR kód')} onText={respond} />
          </div>
        </div>
      ) : (
        <div className="relative flex-1 overflow-hidden">
          <video ref={video} className="size-full object-cover" playsInline muted />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="aspect-square w-2/3 max-w-80 rounded-2xl border-4 border-white/80" />
          </div>
        </div>
      )}
      <p className="min-h-14 p-4 text-center text-lg" aria-live="polite">
        {message || hint || tx('Namierte kameru na QR alebo čiarový kód.')}
      </p>
      {footer?.(waiting > 0)}
      <form
        className="mx-auto flex w-full max-w-md items-end gap-2 p-4 pt-0"
        onSubmit={(event) => {
          event.preventDefault()
          if (!typed.trim()) return
          respond(typed)
          setTyped('')
        }}
      >
        <label className="min-w-0 flex-1 text-sm">
          {tx('Čítačka skenuje rovno, kód môžete aj napísať')}
          <input
            className="mt-1 h-10 w-full rounded-lg border border-white/40 bg-black px-3 text-base text-white outline-none focus-visible:ring-2 focus-visible:ring-white"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={300}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </label>
        <Button type="submit" variant="outline" className="bg-black text-white">{tx('Potvrdiť')}</Button>
      </form>
    </div>
  )
}
