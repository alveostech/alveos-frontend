import { useId, type ReactNode } from "react"
import { ActionRow } from "@/app/_components/action-row/ActionRow"

export type AssistantHeroChip = {
  key: string
  /** A 14px lucide icon, or a dot. */
  icon: ReactNode
  label: string
  /** Where the chip floats in the panel, as Tailwind classes, e.g. "top-[18px] left-3.5". */
  positionClass: string
}

type AssistantHeroProps = {
  /** What the assistant has been doing, floating around the honeycomb. */
  chips: AssistantHeroChip[]
}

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

/** The assistant's glowing honeycomb with dashed orbits and floating status chips. Decorative; dark-only for now. */
export const AssistantHero = ({ chips }: AssistantHeroProps) => {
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
      {chips.map((chip) => (
        <div key={chip.key} className={`absolute ${chip.positionClass}`}>
          <ActionRow size="sm" leading={chip.icon}>
            {chip.label}
          </ActionRow>
        </div>
      ))}
    </div>
  )
}
