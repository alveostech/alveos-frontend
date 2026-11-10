"use client"

import { useFormatter, useTranslations } from "next-intl"
import { LineChart, type LineSeries } from "@/app/_components/line-chart/LineChart"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { Table, type TableColumn } from "@/app/_components/table/Table"
import { type UsageBreakdown, dailyCost, usdCost } from "@/app/_lib/staff/platform"

// a day of the month, e.g. "Nov 3": the chart covers a month or so
const DAY_LABEL = { month: "short", day: "numeric", timeZone: "UTC" } as const

type OperationRow = UsageBreakdown["byOperation"][number]

/**
 * What AI cost over a range: per day, as a chart, and per operation, as a table (only the operations used).
 * The platform's or an organization's: both come in the same shape.
 */
export const AiUsageBreakdown = ({ usage }: { usage: UsageBreakdown }) => {
  const t = useTranslations("aiUsageBreakdown")
  const tOperations = useTranslations("aiUsage.operations")
  const format = useFormatter()
  const days = dailyCost(usage)
  const cost = (value: number) => format.number(value, usdCost(value))

  const series: LineSeries[] = [
    {
      key: "cost",
      label: t("cost"),
      values: days.map((day) => day.costUsd),
      strokeClass: "stroke-amber-500",
      fillClass: "fill-amber-500",
      swatchClass: "bg-amber-500",
    },
  ]

  const columns: TableColumn<OperationRow>[] = [
    { key: "operation", header: t("columns.operation"), accessor: (row) => tOperations(row.operation) },
    { key: "calls", header: t("columns.calls"), accessor: (row) => <span className="tabular-nums">{format.number(row.calls)}</span> },
    {
      key: "tokens",
      header: t("columns.tokens"),
      accessor: (row) => (
        <span className="tabular-nums">
          {t("tokens", { input: format.number(row.inputTokens, { notation: "compact" }), output: format.number(row.outputTokens, { notation: "compact" }) })}
        </span>
      ),
    },
    {
      key: "cost",
      header: t("columns.cost"),
      accessor: (row) => (
        <div className="flex flex-col">
          <span className="tabular-nums">{cost(row.costUsd)}</span>
          {row.unpricedCalls > 0 && (
            <span className="text-xs text-amber-700 dark:text-amber-400">{t("unpricedCalls", { count: row.unpricedCalls })}</span>
          )}
        </div>
      ),
    },
  ]

  const used = usage.byOperation.filter((row) => row.calls > 0).sort((a, b) => b.costUsd - a.costUsd)

  return (
    <div className="flex flex-col gap-5">
      <ReportCard
        surface="dashboard"
        title={t("perDay")}
        description={usage.unpricedCalls > 0 ? t("unpricedNote", { count: usage.unpricedCalls }) : undefined}
      >
        <LineChart
          labels={days.map((day) => format.dateTime(day.day, DAY_LABEL))}
          series={series}
          formatValue={cost}
          ariaLabel={t("chartLabel")}
        />
      </ReportCard>
      <ReportCard surface="dashboard" title={t("perOperation")}>
        <Table columns={columns} data={used} rowKey={(row) => row.operation} emptyMessage={t("empty")} />
      </ReportCard>
    </div>
  )
}
