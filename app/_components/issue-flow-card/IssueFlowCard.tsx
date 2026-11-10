"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { Layers, Zap } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { DonutChart, type DonutSegment } from "@/app/_components/donut-chart/DonutChart"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"

export type IssueFlowCardTone = "green" | "blue"

/** Which issues the chart and the count column show. */
type IssueFlowView = "open" | "closed"

export type IssueFlowRow = {
  id: number | string
  name: string
  /** Issues open right now. */
  open: number
  /** Issues closed in the last 30 days. */
  closed: number
  people: number
  /** Average days to close an issue. */
  daysToClose: number
}

type IssueFlowCardProps = {
  title: string
  /** Header of the first column, e.g. "Department". */
  nameHeader: string
  link: { href: string, label: string }
  rows: IssueFlowRow[]
  tone?: IssueFlowCardTone
}

const TONE_CLASSES: Record<IssueFlowCardTone, string> = {
  green: "border-t-emerald-500",
  blue: "border-t-blue-600 dark:border-t-blue-500",
}

// One colour per row, in list order (checked for colour-blind separation on both themes).
// Rows past the palette are never given a new hue: they share the grey "other" slice.
const ROW_COLORS = [
  { dot: "bg-blue-600", stroke: "stroke-blue-600" },
  { dot: "bg-orange-600", stroke: "stroke-orange-600" },
  { dot: "bg-emerald-600", stroke: "stroke-emerald-600" },
  { dot: "bg-violet-500", stroke: "stroke-violet-500" },
  { dot: "bg-amber-700 dark:bg-amber-600", stroke: "stroke-amber-700 dark:stroke-amber-600" },
]
const OTHER_COLOR = { dot: "bg-zinc-500 dark:bg-zinc-500", stroke: "stroke-zinc-500 dark:stroke-zinc-500" }
export const rowColor = (index: number) => ROW_COLORS[index] ?? OTHER_COLOR
// name · open or closed · people · to close
const GRID = "grid grid-cols-[minmax(0,1fr)_5rem_3.5rem_4rem] items-center gap-x-3"
const NUMBER = "text-right text-sm tabular-nums"
const NUMBER_COLOR = "text-zinc-800 dark:text-zinc-200"

const Badge = ({ icon, children, className }: { icon: ReactNode, children: ReactNode, className: string }) => (
  <span className={`inline-flex w-fit max-w-full items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${className}`}>
    {icon}
    <span className="truncate">{children}</span>
  </span>
)

/**
 * How issues flow through a set of departments or projects: open or closed
 * issues (a toggle picks which, for the chart and the table), people and time
 * to close per row. The row with the most open issues and the fastest one to
 * close get a badge.
 */
export const IssueFlowCard = ({ title, nameHeader, link, rows, tone = "green" }: IssueFlowCardProps) => {
  const t = useTranslations("issueFlowCard")
  const format = useFormatter()
  const [view, setView] = useState<IssueFlowView>("open")

  // a highlight only means something when there's more than one row to compare
  const mostIssuesId = rows.length > 1
    ? rows.reduce((best, row) => (row.open > best.open ? row : best)).id
    : null
  const mostEfficientId = rows.length > 1
    ? rows.reduce((best, row) => (row.daysToClose < best.daysToClose ? row : best)).id
    : null

  // the row with the most issues in the picked view gets its count in bold
  const topCountId = rows.length > 1
    ? rows.reduce((best, row) => (row[view] > best[view] ? row : best)).id
    : null

  const total = rows.reduce((sum, row) => sum + row[view], 0)
  const otherTotal = rows.slice(ROW_COLORS.length).reduce((sum, row) => sum + row[view], 0)
  const segments: DonutSegment[] = [
    ...rows.slice(0, ROW_COLORS.length).map((row, index) => ({
      key: row.id,
      label: row.name,
      value: row[view],
      strokeClass: rowColor(index).stroke,
    })),
    ...(otherTotal > 0 ? [{ key: "other", label: t("other"), value: otherTotal, strokeClass: OTHER_COLOR.stroke }] : []),
  ]

  return (
    <section data-panel className={`min-w-0 rounded-xl border border-t-4 border-black/8 bg-white px-5 pt-5 pb-2 dark:border-white/[.145] dark:bg-black ${TONE_CLASSES[tone]}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-black dark:text-zinc-50">
          {title}
          <span className="ml-1.5 text-sm font-normal text-zinc-500 dark:text-zinc-400">{format.number(rows.length)}</span>
        </h2>
        <Link
          href={link.href}
          className="text-sm text-zinc-600 underline underline-offset-2 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          {link.label}
        </Link>
      </div>

      <SegmentedControl<IssueFlowView>
        label={t("viewLabel")}
        size="md"
        className="mt-3"
        value={view}
        onChange={setView}
        items={[
          { value: "open", label: t("open") },
          { value: "closed", label: t("closed") },
        ]}
      />

      <div className="@container mt-4">
        <div className="flex flex-col items-center gap-6 @2xl:flex-row">
          <DonutChart
            segments={segments}
            centerValue={format.number(total)}
            centerLabel={view === "open" ? t("openIssues", { count: total }) : t("closedIssues", { count: total })}
            describeSegment={(segment, share) => ({
              value: format.number(segment.value),
              label: t("segment", { name: segment.label, share: format.number(share, { style: "percent" }) }),
            })}
            ariaLabel={view === "open" ? t("openChartLabel", { count: total, title }) : t("closedChartLabel", { count: total, title })}
          />
          <div role="table" className="w-full min-w-0 flex-1">
            <div role="row" className={`${GRID} border-b border-black/8 px-2 pb-2.5 text-xs text-zinc-600 dark:border-white/[.145] dark:text-zinc-400`}>
              <span role="columnheader">{nameHeader}</span>
              <span role="columnheader" className="text-right" title={view === "open" ? t("openHint") : t("closedHint")}>
                {view === "open" ? t("open") : t("closed")}
              </span>
              <span role="columnheader" className="text-right">{t("people")}</span>
              <span role="columnheader" className="text-right">{t("toClose")}</span>
            </div>
            {rows.map((row, index) => {
              const mostIssues = row.id === mostIssuesId
              const mostEfficient = row.id === mostEfficientId
              return (
                <div
                  key={row.id}
                  role="row"
                  className={`${GRID} border-b border-black/8 px-2 py-3 last:border-b-0 dark:border-white/[.145]`}
                >
                  <span role="cell" className="flex min-w-0 flex-col items-start gap-1">
                    <span className="flex max-w-full items-center gap-2.5">
                      <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${rowColor(index).dot}`} />
                      <span className="truncate text-sm font-medium text-black dark:text-zinc-50">{row.name}</span>
                    </span>
                    {mostIssues && (
                      <Badge
                        icon={<Layers size={12} aria-hidden />}
                        className="ml-5 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                      >
                        {t("mostIssues")}
                      </Badge>
                    )}
                    {mostEfficient && (
                      <Badge
                        icon={<Zap size={12} aria-hidden />}
                        className="ml-5 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                      >
                        {t("mostEfficient")}
                      </Badge>
                    )}
                  </span>
                  <span role="cell" className={`${NUMBER} ${row.id === topCountId ? "font-semibold text-black dark:text-zinc-50" : NUMBER_COLOR}`}>
                    {format.number(row[view])}
                    {/* the row's share of the column, raised like an exponent */}
                    {total > 0 && (
                      <sup className="ml-0.5 text-[10px] font-normal text-zinc-500 dark:text-zinc-400">
                        {format.number(row[view] / total, { style: "percent" })}
                      </sup>
                    )}
                  </span>
                  <span role="cell" className={`${NUMBER} ${NUMBER_COLOR}`}>
                    {format.number(row.people)}
                  </span>
                  <span
                    role="cell"
                    className={`${NUMBER} ${mostEfficient ? "font-semibold text-emerald-700 dark:text-emerald-400" : NUMBER_COLOR}`}
                  >
                    {t("days", {
                      days: format.number(row.daysToClose, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
                    })}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
