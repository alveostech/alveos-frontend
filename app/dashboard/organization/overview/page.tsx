"use client"

import { useFormatter, useTranslations } from "next-intl"
import { IssueFlowCard } from "@/app/_components/issue-flow-card/IssueFlowCard"
import { LineChart, LineChartLegend, type LineSeries } from "@/app/_components/line-chart/LineChart"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { StatStrip } from "@/app/_components/stat-strip/StatStrip"
import { DEPARTMENTS, PROJECTS, TOTALS, FLOW_YEAR, MONTHLY_FLOW } from "./overview-data"

// The data's months are calendar months: format them in UTC so they never shift.
const MONTH = { month: "short", timeZone: "UTC" } as const
// every month of the year on the x axis, January first, whether or not it has data yet
const YEAR_MONTHS = Array.from({ length: 12 }, (_, index) => new Date(Date.UTC(FLOW_YEAR, index, 1)))

/** The organization at a glance. A mockup: every figure comes from `overview-data.ts`. */
const OrganizationOverviewPage = () => {
  const t = useTranslations("organization.overview")
  const format = useFormatter()

  const monthlySeries: LineSeries[] = [
    {
      key: "created",
      label: t("monthly.created"),
      values: MONTHLY_FLOW.map((month) => month.created),
      strokeClass: "stroke-blue-600",
      fillClass: "fill-blue-600",
      swatchClass: "bg-blue-600",
    },
    {
      key: "closed",
      label: t("monthly.closed"),
      values: MONTHLY_FLOW.map((month) => month.closed),
      strokeClass: "stroke-orange-600",
      fillClass: "fill-orange-600",
      swatchClass: "bg-orange-600",
    },
  ]
  // the latest finished months in a row where more issues came in than were closed;
  // the current month is still in progress, so it doesn't count
  const finishedMonths = MONTHLY_FLOW.slice(0, -1)
  const lastBalanced = finishedMonths.findLastIndex((month) => month.created <= month.closed)
  const monthsBehind = finishedMonths.length - 1 - lastBalanced

  return (
    <div className="flex flex-col gap-5">
      <StatStrip
        items={[
          { label: t("stats.departments"), value: format.number(TOTALS.departments) },
          { label: t("stats.projects"), value: format.number(TOTALS.projects) },
          { label: t("stats.people"), value: format.number(TOTALS.people) },
          {
            label: t("stats.closedLastMonth"),
            value: format.number(TOTALS.closedLastMonth),
            footnote: TOTALS.closedMonthBefore > 0
              ? t("stats.vsMonthBefore", {
                change: format.number(TOTALS.closedLastMonth / TOTALS.closedMonthBefore - 1, {
                  style: "percent",
                  signDisplay: "exceptZero",
                }),
              })
              : undefined,
          },
        ]}
      />

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <IssueFlowCard
          tone="green"
          title={t("departments.title")}
          nameHeader={t("departments.name")}
          link={{ href: "/dashboard/organization/departments", label: t("departments.all") }}
          rows={DEPARTMENTS}
        />
        <IssueFlowCard
          tone="blue"
          title={t("projects.title")}
          nameHeader={t("projects.name")}
          link={{ href: "/dashboard/organization/projects", label: t("projects.all") }}
          rows={PROJECTS}
        />
      </div>

      <ReportCard title={t("monthly.title")} action={<LineChartLegend series={monthlySeries} />}>
        <LineChart
          labels={YEAR_MONTHS.map((month) => format.dateTime(month, MONTH))}
          series={monthlySeries}
          formatValue={(value) => format.number(value)}
          ariaLabel={t("monthly.chartLabel")}
        />
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">{t("monthly.trend", { count: monthsBehind })}</p>
      </ReportCard>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("footnote")}</p>
    </div>
  )
}

export default OrganizationOverviewPage
