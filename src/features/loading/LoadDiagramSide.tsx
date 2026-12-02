import { tf, tx } from '@/lib/i18n'
import { LOAD_FILLS, obstacleFill } from './fills'
import type { CargoSpace, Placement } from './model'

type Props = { space: CargoSpace; placements: Placement[] }

/**
 * Pohľad z boku (z ľavej strany): dvere vľavo, kabína vpravo, podlaha dole. Kreslí sa od pravej steny,
 * aby kusy pri ľavej stene (bližšie k divákovi) prekryli tie za nimi. Čísla sú ako v zozname.
 */
export function LoadDiagramSide({ space, placements }: Props) {
  const pad = Math.max(space.length, space.height) * 0.02
  const font = Math.max(space.height * 0.08, 8)
  // Najprv vzdialenejšie (väčšie y), navrch bližšie k ľavej stene.
  const drawn = placements.map((placement, index) => ({ placement, index })).sort((a, b) => b.placement.y - a.placement.y || a.placement.z - b.placement.z)
  // Súradnica x rastie od kabíny (vpravo), z od podlahy (dole) – oboje sa otáča.
  const left = (x: number, length: number) => space.length - x - length
  const top = (z: number, height: number) => space.height - z - height
  return (
    <svg
      viewBox={`${-pad} ${-pad} ${space.length + pad * 2} ${space.height + pad * 2}`}
      className="w-full rounded-lg border bg-white"
      role="img"
      aria-label={tf('Nákres nakladania: {0}, pohľad z boku, kabína vpravo', space.name)}
    >
      <rect x={0} y={0} width={space.length} height={space.height} fill="#fafafa" stroke="#171717" strokeWidth={pad / 2} />
      {space.obstacles.map((obstacle, index) => (
        <rect
          key={`obstacle-${index}`}
          x={left(obstacle.x, obstacle.length)}
          y={top(obstacle.z, obstacle.height)}
          width={obstacle.length}
          height={obstacle.height}
          fill={obstacleFill(index)}
          fillOpacity={0.6}
          stroke="#171717"
          strokeWidth={pad / 4}
        >
          <title>{obstacle.label || tx('Prekážka')}</title>
        </rect>
      ))}
      {drawn.map(({ placement, index }) => {
        const x = left(placement.x, placement.length)
        const y = top(placement.z, placement.height)
        const size = Math.min(font, placement.height * 0.6, placement.length * 0.6)
        return (
          <g key={placement.id}>
            <rect x={x} y={y} width={placement.length} height={placement.height} fill={LOAD_FILLS[index % LOAD_FILLS.length]} fillOpacity={0.85} stroke="#171717" strokeWidth={pad / 4}>
              <title>
                {placement.name} · {placement.length} × {placement.width} × {placement.height} {tx('cm')}
              </title>
            </rect>
            <text x={x + placement.length / 2} y={y + placement.height / 2} fontSize={size} fontWeight="700" fill="#171717" textAnchor="middle" dominantBaseline="central">
              {index + 1}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
