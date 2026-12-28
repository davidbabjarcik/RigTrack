// Čítanie čiarových kódov tam, kde ho prehliadač nevie sám (iPhone, počítač). Beží mimo hlavnej stránky,
// jadro servíruje appka sama a stiahne sa až pri prvom skenovaní.
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'

prepareZXingModule({ overrides: { locateFile: () => wasmUrl } })

self.onmessage = async (event: MessageEvent<ImageData>) => {
  let text: string | null = null
  try {
    const found = await readBarcodes(event.data, { formats: ['Code128', 'Code39', 'Code93', 'EAN13', 'EAN8', 'UPCA', 'UPCE', 'DataMatrix'], maxNumberOfSymbols: 1, tryHarder: true })
    text = found[0]?.text || null
  } catch {
    // Nepodarená snímka sa preskočí.
  }
  self.postMessage(text)
}
