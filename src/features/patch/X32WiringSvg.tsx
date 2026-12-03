import type { DeviceSheet } from './x32PatchSheet'

const BOX_W = 250
const BOX_H = 96

/**
 * Nákres zapojenia pultu: pult vľavo, stageboxy vpravo spojené káblom AES50 (Cat5e STP), pri Ultranete
 * osobné mixy P16. Pri každom zariadení počet použitých vstupov a výstupov. Kreslí sa čierno na bielom (tlač).
 */
export function X32WiringSvg({ devices, ultranet }: { devices: DeviceSheet[]; ultranet: boolean }) {
  const desk = devices.find((device) => device.port === 'L')!
  const boxes = devices.filter((device) => device.port !== 'L')
  const right = [...boxes.map((device) => ({ device, kind: 'box' as const })), ...(ultranet ? [{ device: null, kind: 'p16' as const }] : [])]
  const rows = Math.max(1, right.length)
  const height = rows * (BOX_H + 30) + 10
  const consoleY = (height - BOX_H) / 2
  const usage = (device: DeviceSheet) => `${device.inputs.length}/${device.inputCount} vstupov · ${device.outputs.length}/${device.outputCount} výstupov`
  return (
    <svg viewBox={`0 0 760 ${height}`} className="w-full" role="img" aria-label="Nákres zapojenia pultu a stageboxov">
      <rect x={10} y={consoleY} width={BOX_W} height={BOX_H} rx={8} fill="#f4f4f4" stroke="#000" strokeWidth={2} />
      <text x={24} y={consoleY + 30} fontSize={18} fontWeight={700} fill="#000">
        {desk.model}
      </text>
      <text x={24} y={consoleY + 56} fontSize={13} fill="#333">
        Pult
      </text>
      <text x={24} y={consoleY + 78} fontSize={13} fill="#333">
        {usage(desk)}
      </text>
      {right.map((item, index) => {
        const y = 10 + index * (BOX_H + 30)
        const fromY = consoleY + BOX_H / 2 + (index - (right.length - 1) / 2) * 18
        const label = item.kind === 'p16' ? 'Ultranet (Cat5e)' : `AES50 ${item.device.port} (Cat5e STP)`
        return (
          <g key={item.kind === 'p16' ? 'p16' : item.device.port}>
            <path d={`M ${10 + BOX_W} ${fromY} C 400 ${fromY}, 400 ${y + BOX_H / 2}, 500 ${y + BOX_H / 2}`} fill="none" stroke="#000" strokeWidth={3} strokeDasharray={item.kind === 'p16' ? '8 6' : undefined} />
            <text x={385} y={(fromY + y + BOX_H / 2) / 2 - 8} fontSize={12} fontWeight={600} fill="#000" stroke="#fff" strokeWidth={5} paintOrder="stroke" textAnchor="middle">
              {label}
            </text>
            <rect x={500} y={y} width={BOX_W} height={BOX_H} rx={8} fill="#fff" stroke="#000" strokeWidth={2} />
            {item.kind === 'p16' ? (
              <>
                <text x={514} y={y + 30} fontSize={16} fontWeight={700} fill="#000">
                  Osobné mixy P16
                </text>
                <text x={514} y={y + 56} fontSize={13} fill="#333">
                  Výstup Ultranet z pultu
                </text>
              </>
            ) : (
              <>
                <text x={514} y={y + 28} fontSize={16} fontWeight={700} fill="#000">
                  {item.device.title.length > 26 ? `${item.device.title.slice(0, 25)}…` : item.device.title}
                </text>
                <text x={514} y={y + 54} fontSize={13} fill="#333">
                  {item.device.model}
                </text>
                <text x={514} y={y + 76} fontSize={13} fill="#333">
                  {usage(item.device)}
                </text>
              </>
            )}
          </g>
        )
      })}
    </svg>
  )
}
