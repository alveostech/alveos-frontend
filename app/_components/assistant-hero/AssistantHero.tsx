import { useId } from "react"

const HEX_RADIUS = 22
// the distance between the centres of two neighbouring cells
const HEX_SPACING = 43.3

const hexPoints = (cx: number, cy: number) =>
  [-90, -30, 30, 90, 150, 210]
    .map((deg) => {
      const rad = (deg * Math.PI) / 180
      return `${(cx + HEX_RADIUS * Math.cos(rad)).toFixed(1)},${(cy + HEX_RADIUS * Math.sin(rad)).toFixed(1)}`
    })
    .join(" ")

const OUTER_CELLS = [0, 60, 120, 180, 240, 300].map((deg) => {
  const rad = (deg * Math.PI) / 180
  return { cx: HEX_SPACING * Math.cos(rad), cy: HEX_SPACING * Math.sin(rad) }
})

/** The assistant's glowing honeycomb with dashed orbits. Decorative; dark-only for now. */
export const AssistantHero = () => {
  const gradientId = useId()

  return (
    <div className="relative h-[210px] shrink-0 overflow-hidden rounded-[22px] bg-[radial-gradient(120%_90%_at_50%_100%,#1f1c12_0%,#151517_70%)]">
      <div aria-hidden className="absolute top-[48%] left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="absolute top-1/2 left-1/2 size-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/[.06]" />
        <div className="absolute top-1/2 left-1/2 size-[230px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/10" />
        <div className="absolute top-1/2 left-1/2 size-[110px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(226,181,0,.22)_0%,rgba(226,181,0,.08)_45%,transparent_70%)]" />
        <svg width={200} height={200} viewBox="-100 -100 200 200" className="relative">
          <defs>
            <radialGradient id={gradientId} cx="45%" cy="40%" r="65%">
              <stop offset="0%" stopColor="#ecd57a" />
              <stop offset="45%" stopColor="#c9a227" />
              <stop offset="100%" stopColor="#7a5f00" />
            </radialGradient>
          </defs>
          {OUTER_CELLS.map((cell) => (
            <polygon
              key={`${cell.cx},${cell.cy}`}
              points={hexPoints(cell.cx, cell.cy)}
              fill="rgba(226,181,0,.05)"
              stroke="#a88a1c"
              strokeOpacity={0.7}
              strokeWidth={1.5}
            />
          ))}
          <polygon
            points={hexPoints(0, 0)}
            fill={`url(#${gradientId})`}
            stroke="#c9a227"
            strokeOpacity={0.55}
            strokeWidth={1.5}
          />
        </svg>
      </div>
    </div>
  )
}
