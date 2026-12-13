/**
 * Čítanie fotky (štítok, displej) priamo v prehliadači: čiarové a 2D kódy a text. Fotka sa nikam neposiela ani neukladá.
 * Text číta tesseract.js zo súborov appky (priečinok tesseract/), nie z CDN.
 */

type Detector = { detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]> }
type DetectorClass = { new (options: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> }

/** Čiarové a 2D kódy na štítku – len kde ich prehliadač vie čítať sám (Android Chrome). */
async function readCodes(image: ImageBitmap) {
  const Native = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector
  if (!Native) return []
  try {
    const formats = (await Native.getSupportedFormats?.()) ?? []
    if (formats.length === 0) return []
    return (await new Native({ formats }).detect(image)).map((code) => code.rawValue)
  } catch {
    return []
  }
}

/** Fotka zmenšená na rozumnú veľkosť a v odtieňoch sivej – text sa tak číta rýchlejšie a spoľahlivejšie. */
function prepare(image: ImageBitmap) {
  const scale = Math.min(1, 2000 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const context = canvas.getContext('2d')!
  context.filter = 'grayscale(1) contrast(1.4)'
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** Text z fotky – tesseract.js zo súborov appky (priečinok tesseract/), nie z CDN. */
async function readText(image: ImageBitmap) {
  const { createWorker, OEM } = await import('tesseract.js')
  const path = `${import.meta.env.BASE_URL}tesseract`
  const worker = await createWorker('eng', OEM.LSTM_ONLY, { workerPath: `${path}/worker.min.js`, corePath: path, langPath: path, workerBlobURL: false })
  try {
    return (await worker.recognize(prepare(image))).data.text
  } finally {
    await worker.terminate()
  }
}

/** Kódy a text z fotky. */
export async function readPhoto(file: Blob) {
  const image = await createImageBitmap(file)
  try {
    return { codes: await readCodes(image), text: await readText(image) }
  } finally {
    image.close()
  }
}
