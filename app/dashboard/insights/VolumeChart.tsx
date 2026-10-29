"use client"

import { useFormatter, useTranslations } from "next-intl"
import { dateForDay, type InsightTicket } from "./insights-data"

export const VolumeChart = ({
  tickets,
  days,
}: {
  tickets: InsightTicket[]
  days: number
}) => {
  const t = useTranslations("insights")
  const format = useFormatter()
  const series = Array.from({ length: days }, (_, index) => {
    const day = index - days + 1
    const rows = tickets.filter((ticket) => ticket.day === day)
    return {
      day,
      received: rows.length,
      resolved: rows.filter((ticket) => ticket.resolved).length,
    }
  })
  const maximum = Math.max(
    10,
    Math.ceil(Math.max(...series.map((row) => row.received)) / 10) * 10,
  )
  const date = (day: number) =>
    format.dateTime(dateForDay(day), {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    })

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-5 text-xs text-zinc-500 dark:text-zinc-400">
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-indigo-500" />
          {t("received")}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-emerald-400" />
          {t("resolved")}
        </span>
      </div>
      <svg
        viewBox="0 0 760 240"
        role="img"
        aria-label={t("daily")}
        className="w-full text-zinc-400"
      >
        {[0, 1, 2, 3, 4].map((tick) => (
          <g key={tick}>
            <line
              x1="35"
              x2="750"
              y1={20 + tick * 46}
              y2={20 + tick * 46}
              stroke="currentColor"
              strokeOpacity=".15"
              strokeDasharray="3 4"
            />
            <text
              x="25"
              y={24 + tick * 46}
              textAnchor="end"
              fill="currentColor"
              fontSize="10"
            >
              {(maximum * (4 - tick)) / 4}
            </text>
          </g>
        ))}
        {series.map((row, index) => {
          const width = 700 / days
          const x = 42 + index * width
          return (
            <g key={row.day}>
              <title>
                {`${date(row.day)}: ${t("received")} ${row.received}, ${t("resolved")} ${row.resolved}`}
              </title>
              <rect
                x={x}
                y={204 - (row.received / maximum) * 184}
                width={width * 0.32}
                height={(row.received / maximum) * 184}
                rx="2"
                fill="#6366f1"
              />
              <rect
                x={x + width * 0.36}
                y={204 - (row.resolved / maximum) * 184}
                width={width * 0.32}
                height={(row.resolved / maximum) * 184}
                rx="2"
                fill="#34d399"
              />
              {(index === 0 ||
                index === days - 1 ||
                index % Math.ceil(days / 5) === 0) && (
                <text
                  x={x + width * 0.34}
                  y="229"
                  textAnchor="middle"
                  fill="currentColor"
                  fontSize="10"
                >
                  {date(row.day)}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <details className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
        <summary className="w-fit cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-indigo-500">
          {t("viewData")}
        </summary>
        <div className="mt-3 max-h-60 overflow-auto">
          <table className="w-full text-left tabular-nums">
            <caption className="sr-only">{t("daily")}</caption>
            <thead>
              <tr>
                {["date", "received", "resolved"].map((key) => (
                  <th key={key} scope="col" className="p-2">
                    {t(key as "date" | "received" | "resolved")}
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
