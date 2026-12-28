import { code128 } from '@/lib/code128'

/** Čiarový kód ako obrázok na stiahnutie; čiary majú celý počet bodov. */
export function barcodeCanvas(text: string) {
  const { bars, width } = code128(text)
  const scale = 8
  const canvas = document.createElement('canvas')
  canvas.width = width * scale
  canvas.height = 420
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#000'
  for (const bar of bars) ctx.fillRect(bar.x * scale, 20, bar.width * scale, 320)
  ctx.font = '52px ui-monospace, monospace'
  ctx.textAlign = 'center'
  ctx.fillText(text, canvas.width / 2, 400)
  return canvas
}
