"use client"

import { useEffect, useRef, useState, type PointerEvent } from "react"

export type LineSeries = {
  key: string
  label: string
  values: number[]
  /** Tailwind classes for the line, e.g. "stroke-blue-600". */
  strokeClass: string
  /** Tailwind classes for the dots and legend swatch, e.g. "fill-blue-600". */
  fillClass: string
  /** Tailwind classes for the HTML swatches (legend, tooltip), e.g. "bg-blue-600". */
  swatchClass: string
}

type LineChartProps = {
  /** One label per point on the x axis, e.g. months. A series may stop early, e.g. at the current month. */
  labels: string[]
  series: LineSeries[]
  formatValue: (value: number) => string
  /** Describes the whole chart to screen readers. */
  ariaLabel: string
  height?: number
}

// room for the y-axis labels, the last x label and the end dots
const PAD = { top: 10, right: 20, bottom: 30, left: 36 }
const MAX_TICKS = 5

// 0 to a round maximum in round steps: 27 → 0, 10, 20, 30
const niceTicks = (max: number) => {
  if (max <= 0) {
    return [0, 1]
  }
  let step = 10 ** Math.floor(Math.log10(max))
  while (Math.ceil(max / step) + 1 > MAX_TICKS) {
    step *= 2
  }
  const top = Math.ceil(max / step) * step
  return Array.from({ length: top / step + 1 }, (_, index) => index * step)
}

/** A legend of coloured line swatches, for the card header. */
export const LineChartLegend = ({ series }: { series: Pick<LineSeries, "key" | "label" | "swatchClass">[] }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
    {series.map((line) => (
      <li key={line.key} className="inline-flex items-center gap-1.5">
        <span aria-hidden className={`h-0.5 w-3.5 rounded-full ${line.swatchClass}`} />
        {line.label}
      </li>
    ))}
  </ul>
)

/**
 * Lines over a shared x axis, each ending in a dot. Hovering shows a crosshair
 * and every series' value at that point.
 */
export const LineChart = ({ labels, series, formatValue, ariaLabel, height = 220 }: LineChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  useEffect(() => {
    const element = containerRef.current
    if (!element) {
      return
    }
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const ticks = niceTicks(Math.max(0, ...series.flatMap((line) => line.values)))
  const top = ticks[ticks.length - 1]
  const plotWidth = Math.max(width - PAD.left - PAD.right, 0)
  const plotHeight = height - PAD.top - PAD.bottom
  const x = (index: number) => PAD.left + (labels.length > 1 ? (index / (labels.length - 1)) * plotWidth : plotWidth / 2)
  const y = (value: number) => PAD.top + plotHeight - (value / top) * plotHeight
  // the furthest point any series reaches: hovering past it shows nothing new
  const lastPoint = Math.max(0, ...series.map((line) => line.values.length - 1))

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left
    const step = labels.length > 1 ? plotWidth / (labels.length - 1) : plotWidth
    const index = Math.round((event.clientX - left - PAD.left) / (step || 1))
    setHoverIndex(Math.min(Math.max(index, 0), lastPoint))
  }

  return (
    <div ref={containerRef} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg
          role="img"
          aria-label={ariaLabel}
          width={width}
          height={height}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setHoverIndex(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={PAD.left + plotWidth}
                y1={y(tick)}
                y2={y(tick)}
                className={tick === 0 ? "stroke-zinc-300 dark:stroke-zinc-700" : "stroke-black/6 dark:stroke-white/8"}
              />
              <text x={PAD.left - 10} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-zinc-500 text-xs tabular-nums">
                {formatValue(tick)}
              </text>
            </g>
          ))}

          {labels.map((label, index) => (
            <text key={label} x={x(index)} y={height - 8} textAnchor="middle" className="fill-zinc-500 text-xs">
              {label}
            </text>
          ))}

          {hoverIndex !== null && (
            <line
              x1={x(hoverIndex)}
              x2={x(hoverIndex)}
              y1={PAD.top}
              y2={PAD.top + plotHeight}
              className="stroke-zinc-400 dark:stroke-zinc-600"
              strokeDasharray="3 3"
            />
          )}

          {series.map((line) => {
            const end = line.values.length - 1
            return (
              <g key={line.key}>
                <polyline
                  fill="none"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  className={line.strokeClass}
                  points={line.values.map((value, index) => `${x(index)},${y(value)}`).join(" ")}
                />
                {/* a surface-coloured ring keeps the dot readable where the lines cross */}
                <circle
                  cx={x(end)}
                  cy={y(line.values[end])}
                  r={4.5}
                  strokeWidth={2}
                  className={`${line.fillClass} stroke-white dark:stroke-black`}
                />
                {hoverIndex !== null && hoverIndex < end && (
                  <circle
                    cx={x(hoverIndex)}
                    cy={y(line.values[hoverIndex])}
                    r={4}
                    strokeWidth={2}
                    className={`${line.fillClass} stroke-white dark:stroke-black`}
                  />
                )}
              </g>
            )
          })}
        </svg>
      )}

      {hoverIndex !== null && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 z-10 rounded-md border border-black/8 bg-white px-2.5 py-1.5 text-xs shadow-sm dark:border-white/[.145] dark:bg-zinc-900"
          style={
            // keep the tooltip on the plot side of the crosshair
            x(hoverIndex) > width / 2
              ? { right: width - x(hoverIndex) + 10 }
              : { left: x(hoverIndex) + 10 }
          }
        >
          <p className="font-medium text-black dark:text-zinc-50">{labels[hoverIndex]}</p>
          {series.filter((line) => hoverIndex < line.values.length).map((line) => (
            <p key={line.key} className="flex items-center gap-1.5 whitespace-nowrap text-zinc-600 dark:text-zinc-400">
              <span aria-hidden className={`size-2 rounded-full ${line.swatchClass}`} />
              {line.label}
              <span className="ml-auto pl-3 font-semibold tabular-nums text-black dark:text-zinc-50">
                {formatValue(line.values[hoverIndex])}
              </span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}
