import { code128 } from '@/lib/code128'

/** Čiarový kód ako ostrá kresba (pri tlači sa nerozmaže) s textom kódu pod ním. */
export function Barcode({ text, label, widthMm }: { text: string; label: string; widthMm?: number }) {
  const { bars, width } = code128(text)
  return (
    <div className="w-full" style={widthMm ? { width: `${widthMm}mm` } : undefined}>
      <svg role="img" aria-label={label} viewBox={`0 0 ${width} 40`} className="block w-full bg-white" shapeRendering="crispEdges">
        {bars.map((bar) => (
          <rect key={bar.x} x={bar.x} y={0} width={bar.width} height={40} fill="#000" />
        ))}
      </svg>
      <p className="font-mono text-xs">{text}</p>
    </div>
  )
}
