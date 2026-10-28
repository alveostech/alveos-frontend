"use client"

import { useState } from "react"

export type DonutSegment = {
  key: number | string
  label: string
  value: number
  /** A Tailwind stroke class, e.g. "stroke-blue-600". */
  strokeClass: string
}

type DonutChartProps = {
  segments: DonutSegment[]
  /** Shown in the hole while no segment is hovered, e.g. the total. */
  centerValue: string
  centerLabel: string
  /** What the hole shows while a segment is hovered; `share` is 0–1. */
  describeSegment: (segment: DonutSegment, share: number) => { value: string, label: string }
  /** Describes the whole chart to screen readers. */
  ariaLabel: string
  size?: number
}

const STROKE = 22
// the surface-coloured gap between two segments, in px along the ring
const GAP = 2

/**
 * A ring split by share, with a figure in the hole. Hovering a segment puts its
 * value and share in the hole instead.
 */
export const DonutChart = ({ segments, centerValue, centerLabel, describeSegment, ariaLabel, size = 160 }: DonutChartProps) => {
  const [hoveredKey, setHoveredKey] = useState<DonutSegment["key"] | null>(null)

  const radius = (size - STROKE) / 2
  const circumference = 2 * Math.PI * radius
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  const visible = segments.filter((segment) => segment.value > 0)
  const gap = visible.length > 1 ? GAP : 0
  const hovered = visible.find((segment) => segment.key === hoveredKey)
  const center = hovered ? describeSegment(hovered, hovered.value / total) : { value: centerValue, label: centerLabel }

  // each arc starts where the ones before it end
  const arcs = visible.map((segment, index) => {
    const start = visible.slice(0, index).reduce((sum, previous) => sum + (previous.value / total) * circumference, 0)
    const length = (segment.value / total) * circumference
    return { segment, start, length: Math.max(length - gap, 0) }
  })

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg role="img" aria-label={ariaLabel} width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        {total === 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={STROKE}
            className="stroke-black/8 dark:stroke-white/[.145]"
          />
        )}
        {arcs.map(({ segment, start, length }) => (
          <circle
            key={segment.key}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={STROKE}
            strokeDasharray={`${length} ${circumference - length}`}
            strokeDashoffset={-start}
            className={`${segment.strokeClass} transition-opacity duration-150 ${
              hovered && hovered.key !== segment.key ? "opacity-35" : ""
            }`}
            onMouseEnter={() => setHoveredKey(segment.key)}
            onMouseLeave={() => setHoveredKey(null)}
          />
        ))}
      </svg>
      <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <span className="text-3xl font-semibold tabular-nums text-black dark:text-zinc-50">
          {center.value}
        </span>
        <span className="max-w-full truncate text-xs text-zinc-600 dark:text-zinc-400">
          {center.label}
        </span>
      </div>
    </div>
  )
}
