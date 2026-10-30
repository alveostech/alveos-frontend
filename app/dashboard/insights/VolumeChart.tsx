"use client"

import { useMemo, useState, type KeyboardEvent, type MouseEvent } from "react"
import { useFormatter, useTranslations } from "next-intl"
import {
  chartTotals,
  dateForDay,
  type DayRange,
  type InsightTicket,
} from "./insights-data"

const WIDTH = 760
const HEIGHT = 240
const LEFT = 42
const RIGHT = 742
const TOP = 20
const BOTTOM = 204
const RECEIVED = "#6366f1"
const RESOLVED = "#34d399"

/** The chart's legend, shown in the card header next to the title. */
export const VolumeLegend = () => {
  const t = useTranslations("insights")

  return (
    <div className="flex h-5 flex-wrap items-center gap-5 text-xs text-zinc-500 dark:text-zinc-400">
      {(["received", "resolved"] as const).map((key) => (
        <span key={key} className="flex items-center gap-2">
          <span
            className="size-2 rounded-full"
            style={{
              backgroundColor: key === "received" ? RECEIVED : RESOLVED,
            }}
          />
          {t(key)}
        </span>
      ))}
    </div>
  )
}

export const VolumeChart = ({
  tickets,
  range,
}: {
  tickets: InsightTicket[]
  range: DayRange
}) => {
  const t = useTranslations("insights")
  const format = useFormatter()
  const [active, setActive] = useState<number | null>(null)
  // Memoized: hovering re-renders on every mouse move, and "All" spans hundreds of days.
  const { unit, series } = useMemo(
    () => chartTotals(tickets, range),
    [tickets, range],
  )
  const days = series.length
  const maximum = Math.max(
    10,
    Math.ceil(Math.max(...series.map((row) => row.received)) / 10) * 10,
  )
  const step = (RIGHT - LEFT) / Math.max(days - 1, 1)
  const x = (index: number) => LEFT + index * step
  const y = (value: number) => BOTTOM - (value / maximum) * (BOTTOM - TOP)
  const line = (key: "received" | "resolved") =>
    series.map((row, index) => `${x(index)},${y(row[key])}`).join(" ")
  // A point's name: its day, or its month and year beyond a month.
  const date = (day: number) =>
    unit === "day"
      ? format.dateTime(dateForDay(day), {
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        })
      : format.dateTime(dateForDay(day), {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })
  const point = active === null ? null : series[active]
  // Axis labels by span: every day for a week, a few days for a month,
  // every month for a year, every quarter with its year beyond.
  const ticks = series.flatMap((row, index) => {
    const value = dateForDay(row.day)
    if (unit === "day" && days <= 7) {
      return [
        {
          index,
          label: format.dateTime(value, {
            weekday: "short",
            day: "numeric",
            timeZone: "UTC",
          }),
        },
      ]
    }
    if (unit === "day") {
      return index % Math.ceil(days / 5) === 0 || index === days - 1
        ? [{ index, label: date(row.day) }]
        : []
    }
    if (days <= 12) {
      return [
        {
          index,
          label: format.dateTime(value, { month: "short", timeZone: "UTC" }),
        },
      ]
    }
    return value.getUTCMonth() % 3 === 0
      ? [
          {
            index,
            label: format.dateTime(value, {
              month: "short",
              year: "numeric",
              timeZone: "UTC",
            }),
          },
        ]
      : []
  })

  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const position = ((event.clientX - box.left) / box.width) * WIDTH
    setActive(
      Math.min(days - 1, Math.max(0, Math.round((position - LEFT) / step))),
    )
  }
  const move = (event: KeyboardEvent<SVGSVGElement>) => {
    const offset = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (offset) {
      event.preventDefault()
      setActive((index) =>
        Math.min(days - 1, Math.max(0, (index ?? days - 1) + offset)),
      )
    }
  }

  return (
    <>
      <div className="relative">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={t("volume")}
          tabIndex={0}
          className="w-full rounded text-zinc-400 outline-offset-4 focus-visible:outline-2 focus-visible:outline-indigo-500"
          onMouseMove={pick}
          onMouseLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={move}
        >
          {[0, 1, 2, 3, 4].map((tick) => (
            <g key={tick}>
              <line
                x1="35"
                x2="750"
                y1={TOP + tick * 46}
                y2={TOP + tick * 46}
                stroke="currentColor"
                strokeOpacity=".15"
                strokeDasharray="3 4"
              />
              <text
                x="25"
                y={TOP + 4 + tick * 46}
                textAnchor="end"
                fill="currentColor"
                fontSize="10"
              >
                {(maximum * (4 - tick)) / 4}
              </text>
            </g>
          ))}
          {ticks.map((tick) => (
            <text
              key={tick.index}
              x={x(tick.index)}
              y="229"
              textAnchor="middle"
              fill="currentColor"
              fontSize="10"
            >
              {tick.label}
            </text>
          ))}
          {point && active !== null && (
            <line
              x1={x(active)}
              x2={x(active)}
              y1={TOP}
              y2={BOTTOM}
              stroke="currentColor"
              strokeOpacity=".5"
              strokeDasharray="3 3"
            />
          )}
          {(["received", "resolved"] as const).map((key) => (
            <polyline
              key={key}
              points={line(key)}
              fill="none"
              stroke={key === "received" ? RECEIVED : RESOLVED}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
          {point &&
            active !== null &&
            (["received", "resolved"] as const).map((key) => (
              <circle
                key={key}
                cx={x(active)}
                cy={y(point[key])}
                r="4.5"
                fill={key === "received" ? RECEIVED : RESOLVED}
              />
            ))}
        </svg>
        {point && active !== null && (
          <div
            aria-hidden
            className="pointer-events-none absolute z-10 w-56 rounded-lg border border-black/8 bg-white p-3 text-sm shadow-lg dark:border-white/10 dark:bg-zinc-900"
            style={{
              left: `${(x(active) / WIDTH) * 100}%`,
              top: `${((Math.max(y(point.received), y(point.resolved)) + 16) / HEIGHT) * 100}%`,
              transform: `translateX(${active < days / 4 ? "0" : active > (days * 3) / 4 ? "-100%" : "-50%"})`,
            }}
          >
            <p className="mb-2 font-medium text-black dark:text-zinc-50">
              {unit === "day"
                ? format.dateTime(dateForDay(point.day), {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    timeZone: "UTC",
                  })
                : date(point.day)}
            </p>
            {(["received", "resolved"] as const).map((key) => (
              <p
                key={key}
                className="flex items-center gap-2 py-0.5 text-zinc-600 dark:text-zinc-300"
              >
                <span
                  className="h-0.5 w-3 rounded-full"
                  style={{
                    backgroundColor: key === "received" ? RECEIVED : RESOLVED,
                  }}
                />
                {t(`volumeChart.${key}`)}
                <span className="ml-auto font-medium text-black tabular-nums dark:text-zinc-50">
                  {format.number(point[key])}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>
      <details className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
        <summary className="w-fit cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-indigo-500">
          {t("viewData")}
        </summary>
        <div className="mt-3 max-h-60 overflow-auto">
          <table className="w-full text-left tabular-nums">
            <caption className="sr-only">{t("volume")}</caption>
            <thead>
              <tr>
                {(["date", "received", "resolved"] as const).map((key) => (
                  <th key={key} scope="col" className="p-2">
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {series.map((row) => (
                <tr
                  key={row.day}
                  className="border-t border-black/5 dark:border-white/10"
                >
                  <th scope="row" className="p-2 font-normal">
                    {date(row.day)}
                  </th>
                  <td className="p-2">{row.received}</td>
                  <td className="p-2">{row.resolved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}
