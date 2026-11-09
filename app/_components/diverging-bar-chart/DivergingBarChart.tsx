"use client"

import { useState, type PointerEvent, type ReactNode } from "react"

type DivergingBarChartProps = {
  /** One value per bucket, drawn above the axis. */
  up: number[]
  /** One value per bucket, drawn below the axis; same length as `up`. */
  down: number[]
  /** Tailwind stroke classes, e.g. "stroke-accent dark:stroke-[#f6e04a]". */
  upClass: string
  downClass: string
  /** Under the chart, each centred on its bucket (the last one ends at the chart's edge), e.g. dates. */
  labels?: { index: number, label: string }[]
  /** One per bucket, shown in a tooltip while the pointer is on that bucket. */
  details?: ReactNode[]
  /** Describes the whole chart to screen readers. */
  ariaLabel: string
}

const WIDTH = 300
const HEIGHT = 170
const SIDE = 6
// Keeps the bars' round caps inside the chart.
const PADDING = 4
// the up bars grow upwards from the axis, the down bars start GAP lower and grow downwards
const GAP = 6
const STROKE = 5

/**
 * Two series back to back on one time axis — e.g. issues solved (up) and opened (down) per day.
 * Stretches to fill its container. Both series share one scale, so bar lengths compare across the axis.
 */
export const DivergingBarChart = ({ up, down, upClass, downClass, labels, details, ariaLabel }: DivergingBarChartProps) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const step = up.length > 1 ? (WIDTH - SIDE * 2) / (up.length - 1) : 0
  const maxUp = Math.max(0, ...up)
  const maxDown = Math.max(0, ...down)
  const unit = (HEIGHT - GAP - PADDING * 2) / (maxUp + maxDown || 1)
  const upBase = PADDING + maxUp * unit
  const percentAt = (index: number) => ((SIDE + index * step) / WIDTH) * 100

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const index = Math.round((((event.clientX - left) / width) * WIDTH - SIDE) / (step || 1))
    setHoverIndex(Math.min(Math.max(index, 0), up.length - 1))
  }

  return (
    <div className="flex h-full flex-col gap-1.5">
      <div className="relative flex min-h-32 flex-1 flex-col">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={ariaLabel}
          className="min-h-32 w-full flex-1"
          onPointerMove={details && onPointerMove}
          onPointerLeave={details && (() => setHoverIndex(null))}
        >
          {/* Catches the pointer between the bars too */}
          <rect width={WIDTH} height={HEIGHT} fill="transparent" />
          {up.map((value, i) => {
            const x = SIDE + i * step
            return (
              <g
                key={i}
                strokeWidth={STROKE}
                strokeLinecap="round"
                className={hoverIndex !== null && hoverIndex !== i ? "opacity-40" : ""}
              >
                <line x1={x} x2={x} y1={upBase} y2={upBase - value * unit} className={upClass} vectorEffect="non-scaling-stroke" />
                <line
                  x1={x}
                  x2={x}
                  y1={upBase + GAP}
                  y2={upBase + GAP + (down[i] ?? 0) * unit}
                  className={downClass}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )
          })}
        </svg>

        {hoverIndex !== null && details && (
          <div
            aria-hidden
            className="pointer-events-none absolute top-0 z-10 rounded-xl border border-line-strong dark:border-[#333333] bg-surface-2 px-3 py-2 text-xs whitespace-nowrap text-fg-soft dark:text-[#e4e4e7] shadow-lg"
            style={
              // keep the tooltip on the plot side of the hovered bars
              percentAt(hoverIndex) > 50
                ? { right: `calc(${100 - percentAt(hoverIndex)}% + 10px)` }
                : { left: `calc(${percentAt(hoverIndex)}% + 10px)` }
            }
          >
            {details[hoverIndex]}
          </div>
        )}
      </div>

      {labels && (
        <div aria-hidden className="relative h-3.5 text-[11px] whitespace-nowrap text-fg-muted tabular-nums">
          {labels.map(({ index, label }) => (
            <span
              key={index}
              className={`absolute ${index === up.length - 1 ? "-translate-x-full" : "-translate-x-1/2"}`}
              style={{ left: index === up.length - 1 ? "100%" : `${percentAt(index)}%` }}
            >
              {label}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
