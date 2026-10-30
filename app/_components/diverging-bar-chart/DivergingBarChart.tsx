type DivergingBarChartProps = {
  /** One value per bucket, drawn above the axis. */
  up: number[]
  /** One value per bucket, drawn below the axis; same length as `up`. */
  down: number[]
  /** Tailwind stroke classes, e.g. "stroke-[#f6e04a]". */
  upClass: string
  downClass: string
  /** Describes the whole chart to screen readers. */
  ariaLabel: string
}

const WIDTH = 300
const HEIGHT = 170
const SIDE = 6
// the up bars start at UP_BASE and grow upwards, the down bars start GAP lower and grow downwards
const UP_BASE = 75
const GAP = 6
const STROKE = 5

/**
 * Two series back to back on one time axis — e.g. issues opened (up) and solved (down) per day.
 * Stretches to fill its container; values are in chart units (the axis sits 75 from the top).
 */
export const DivergingBarChart = ({ up, down, upClass, downClass, ariaLabel }: DivergingBarChartProps) => {
  const step = up.length > 1 ? (WIDTH - SIDE * 2) / (up.length - 1) : 0

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={ariaLabel}
      className="h-full min-h-32 w-full"
    >
      {up.map((value, i) => {
        const x = SIDE + i * step
        return (
          <g key={i} strokeWidth={STROKE} strokeLinecap="round">
            <line x1={x} x2={x} y1={UP_BASE} y2={UP_BASE - value} className={upClass} vectorEffect="non-scaling-stroke" />
            <line
              x1={x}
              x2={x}
              y1={UP_BASE + GAP}
              y2={UP_BASE + GAP + (down[i] ?? 0)}
              className={downClass}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        )
      })}
    </svg>
  )
}
