import type { ReactNode } from "react"

export type SemiGaugeSegment = {
  key: string
  value: number
  /** A Tailwind stroke class, e.g. "stroke-accent dark:stroke-[#f6e04a]". */
  strokeClass: string
}

type SemiGaugeProps = {
  segments: SemiGaugeSegment[]
  /** Describes the whole gauge to screen readers. */
  ariaLabel: string
  /** Drawn width in px; the height follows the arc's proportions. */
  width?: number
  /** Under the arc, e.g. the total and what it counts. */
  children?: ReactNode
}

const WIDTH = 220
const HEIGHT = 120
const CX = 110
const CY = 108
const RADIUS = 92
const STROKE = 22
// the gap between two segments, in degrees along the arc
const GAP_DEG = 2.4

const pointAt = (deg: number) => {
  const rad = (deg * Math.PI) / 180
  return `${(CX + RADIUS * Math.cos(rad)).toFixed(1)} ${(CY + RADIUS * Math.sin(rad)).toFixed(1)}`
}

/** A half ring split by share, left to right, with a summary underneath. */
export const SemiGauge = ({ segments, ariaLabel, width = WIDTH, children }: SemiGaugeProps) => {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  let start = 180

  return (
    <div className="flex flex-col items-center">
      <svg width={width} height={(width * HEIGHT) / WIDTH} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={ariaLabel}>
        {total > 0 &&
          segments.map((segment, i) => {
            const sweep = (segment.value / total) * 180
            const from = start + (i === 0 ? 0 : GAP_DEG / 2)
            const to = start + sweep - (i === segments.length - 1 ? 0 : GAP_DEG / 2)
            start += sweep
            if (segment.value <= 0) {
              return null
            }
            return (
              <path
                key={segment.key}
                d={`M${pointAt(from)} A${RADIUS} ${RADIUS} 0 0 1 ${pointAt(to)}`}
                fill="none"
                strokeWidth={STROKE}
                className={segment.strokeClass}
              />
            )
          })}
      </svg>
      {children && <div className="-mt-1.5 flex flex-col items-center">{children}</div>}
    </div>
  )
}
