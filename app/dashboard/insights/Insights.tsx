"use client"

import { useId, useMemo, useState } from "react"
import { useFormatter, useTranslations } from "next-intl"
import {
  ArrowDownToLine,
  ArrowUpRight,
  Building2,
  ChartLine,
  CircleAlert,
  Gauge,
  LayoutGrid,
  Sparkles,
  Tickets,
} from "lucide-react"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { StatStrip } from "@/app/_components/stat-strip/StatStrip"
import { Button } from "@/app/_components/button/Button"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { Select } from "@/app/_components/input/Select"
import { SwitchButton } from "@/app/_components/input/Switch"
import { useReachableDepartments } from "@/app/_hooks/use-my-departments"
import { useProjects } from "@/app/_lib/issues/use-projects"
import { DemandCard } from "./DemandCard"
import { WeeklyProposalsCard } from "./WeeklyProposalsCard"
import { VolumeCard } from "./VolumeCard"
import {
  CATEGORIES,
  PERIODS,
  PREVIEW_END,
  channelTotals,
  dailyTotals,
  dateForDay,
  periodRanges,
  sampleTickets,
  selectTickets,
  summarize,
  toCsv,
  type Period,
} from "./insights-data"

type Report = "overview" | "service" | "teams"
const selectClass =
  "h-9 rounded-lg border border-black/8 bg-white px-3 text-sm text-black outline-offset-2 focus-visible:outline-indigo-500 dark:border-white/[.145] dark:bg-zinc-950 dark:text-zinc-50"

export const Insights = () => {
  const t = useTranslations("insights")
  const format = useFormatter()
  const [report, setReport] = useState<Report>("overview")
  const [period, setPeriod] = useState<Period>("30d")
  const departments = useReachableDepartments()
  const myProjects = useProjects("mine").projects ?? []
  const [department, setDepartment] = useState<number | "all">("all")
  const [project, setProject] = useState<number | "all">("all")
  const [compare, setCompare] = useState(true)
  const [sort, setSort] = useState("volume")
  const [exported, setExported] = useState(false)
  const compareLabelId = useId()
  // Back to the filters' defaults: the last 30 days, all departments, all projects.
  const resetFilters = () => {
    setPeriod("30d")
    setDepartment("all")
    setProject("all")
    setExported(false)
  }
  const departmentIds = (departments ?? []).map(({ id }) => id).join()
  const projectIds = myProjects.map(({ id }) => id).join()
  const allTickets = useMemo(
    () =>
      sampleTickets(
        departmentIds ? departmentIds.split(",").map(Number) : [],
        projectIds ? projectIds.split(",").map(Number) : [],
      ),
    [departmentIds, projectIds],
  )
  const ranges = useMemo(() => periodRanges(period), [period])
  // "All" has nothing before it to compare with.
  const comparing = compare && ranges.previous !== null
  const tickets = selectTickets(allTickets, ranges.current, department, project)
  const current = summarize(tickets)
  const previous = summarize(
    ranges.previous
      ? selectTickets(allTickets, ranges.previous, department, project)
      : [],
  )
  const number = (value: number) =>
    format.number(value, { maximumFractionDigits: 1 })
  const percent = (value: number | null) =>
    value === null
      ? "—"
      : format.number(value / 100, {
          style: "percent",
          maximumFractionDigits: 1,
        })
  const duration = (value: number | null) =>
    value === null
      ? "—"
      : value < 60
        ? t("minutes", { count: number(value) })
        : t("hours", { count: number(value / 60) })
  const date = (day: number) =>
    format.dateTime(dateForDay(day), {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    })
  const change = (
    value: number | null,
    before: number | null,
    points = false,
  ) => {
    if (!comparing || value === null || before === null || before === 0) {
      return undefined
    }
    const difference = points
      ? value - before
      : ((value - before) / before) * 100
    return `${difference > 0 ? "+" : ""}${points ? t("points", { count: number(difference) }) : percent(difference)}`
  }
  const comparison = !comparing
    ? undefined
    : period === "month"
      ? t("comparisonMonth")
      : period === "year"
        ? t("comparisonYear")
        : t("comparison", { count: period === "7d" ? 7 : 30 })
  // Red when the value went down, green otherwise.
  const tone = (value: number | null, before: number | null) =>
    (value ?? 0) < (before ?? 0) ? "negative" : "positive"
  const topicRows = CATEGORIES.map((category) => ({
    category,
    ...summarize(tickets.filter((ticket) => ticket.category === category)),
  })).sort((a, b) => b.received - a.received)
  const sourceRows = channelTotals(tickets)
  const teamRows = (departments ?? [])
    .filter(({ id }) => department === "all" || id === department)
    .map(({ id, name }) => ({
      id,
      name,
      ...summarize(tickets.filter((ticket) => ticket.department === id)),
    }))
    .sort((a, b) =>
      sort === "volume"
        ? b.received - a.received
        : (b.response ?? 0) - (a.response ?? 0),
    )
  const missed = tickets.filter((ticket) => !ticket.slaMet).length
  const buckets = [
    {
      key: "under15",
      count: tickets.filter((ticket) => ticket.responseMinutes < 15).length,
    },
    {
      key: "15to30",
      count: tickets.filter(
        (ticket) => ticket.responseMinutes >= 15 && ticket.responseMinutes < 30,
      ).length,
    },
    {
      key: "30to60",
      count: tickets.filter(
        (ticket) =>
          ticket.responseMinutes >= 30 && ticket.responseMinutes <= 60,
      ).length,
    },
    {
      key: "over60",
      count: tickets.filter((ticket) => ticket.responseMinutes > 60).length,
    },
  ] as const

  // Above the chart, on the overview only, in the home's card grey like the cards around it.
  const kpis = (
    <StatStrip
      surface="dashboard"
      items={[
        {
          label: t("received"),
          value: number(current.received),
          delta: change(current.received, previous.received),
          deltaTone: tone(current.received, previous.received),
        },
        {
          label: t("resolved"),
          value: number(current.resolved),
          delta: change(current.resolved, previous.resolved),
          deltaTone: tone(current.resolved, previous.resolved),
        },
        {
          label: t("response"),
          value: duration(current.response),
          delta: change(current.response, previous.response),
          deltaTone: tone(current.response, previous.response),
          // The change alone, without "vs previous…"; "median" only when there's no change to show.
          footnote: comparing ? undefined : t("median"),
        },
        {
          label: t("sla"),
          value: percent(current.sla),
          delta: change(current.sla, previous.sla, true),
          deltaTone: tone(current.sla, previous.sla),
        },
      ]}
    />
  )

  const exportReport = () => {
    const rows: (string | number)[][] = [
      [
        `${date(ranges.current.from)} – ${date(ranges.current.to)}`,
        department === "all"
          ? t("all")
          : (departments?.find(({ id }) => id === department)?.name ?? ""),
        project === "all"
          ? t("allProjects")
          : (myProjects.find(({ id }) => id === project)?.name ?? ""),
      ],
      [
        t("department"),
        t("received"),
        t("resolved"),
        `${t("response")} (min)`,
        `${t("resolution")} (min)`,
        `${t("sla")} (%)`,
        t("assisted"),
      ],
      ...teamRows.map((row) => [
        row.name,
        row.received,
        row.resolved,
        row.response ?? "",
        row.resolution ?? "",
        row.sla === null ? "" : Number(row.sla.toFixed(1)),
        row.assisted,
      ]),
      ...(comparison
        ? [
            [],
            [comparison],
            [
              t("received"),
              t("resolved"),
              `${t("response")} (min)`,
              `${t("resolution")} (min)`,
              `${t("sla")} (%)`,
            ],
            [
              previous.received,
              previous.resolved,
              previous.response ?? "",
              previous.resolution ?? "",
              previous.sla === null ? "" : Number(previous.sla.toFixed(1)),
            ],
          ]
        : []),
      [],
      [t("daily")],
      [t("date"), t("received"), t("resolved")],
      ...dailyTotals(tickets, ranges.current).map((row) => [
        dateForDay(row.day).toISOString().slice(0, 10),
        row.received,
        row.resolved,
      ]),
      [],
      [t("topics")],
      [
        t("topicDetails"),
        t("received"),
        t("resolved"),
        `${t("response")} (min)`,
        `${t("sla")} (%)`,
      ],
      ...topicRows.map((row) => [
        t(`categories.${row.category}`),
        row.received,
        row.resolved,
        row.response ?? "",
        row.sla === null ? "" : Number(row.sla.toFixed(1)),
      ]),
      [],
      [t("requestSources.title"), t("received")],
      ...sourceRows.map((row) => [
        t(`requestSources.channels.${row.channel}`),
        row.count,
      ]),
      [],
      [t("responseDistribution"), t("received")],
      ...buckets.map((bucket) => [t(bucket.key), bucket.count]),
      [],
      [t("definitionsText")],
    ]
    const url = URL.createObjectURL(
      new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8;" }),
    )
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = `alveos-insights-${PREVIEW_END}-${period}-${department}-${project}.csv`
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setExported(true)
  }

  return (
    <DashboardPage
      title={
        // As on a department: the sidebar's icon before the title.
        <span className="flex items-center gap-2.5 text-xl">
          <ChartLine aria-hidden className="size-5 shrink-0" />
          {t("title")}
        </span>
      }
      // Not shown: the intro under it says what the page is. Still the page's h1 for screen readers.
      hideTitle
      // No breadcrumb row above the intro, the tabs and Export on its second line, the filters closer under it.
      compact
      // The tabs, a divider, then Export: all h-8, so the header row keeps its height.
      headerActions={
        // Buttons, not text: none of it is selectable.
        <div className="flex items-center gap-2 select-none">
          <FilterTabs
            variant="pill"
            label={t("reports")}
            controls="insights-report"
            value={report}
            onChange={setReport}
            items={[
              { value: "overview", label: t("overview"), icon: LayoutGrid },
              { value: "service", label: t("service"), icon: Gauge },
              { value: "teams", label: t("teams"), icon: Building2 },
            ]}
          />
          <span
            aria-hidden
            className="mx-1 h-5 w-px bg-black/10 dark:bg-white/15"
          />
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowDownToLine}
            onClick={exportReport}
          >
            {t("export")}
          </Button>
        </div>
      }
      // In the hidden title's place, on Export's row: what Insights is for, the same on every tab.
      titleAside={
        <div className="min-w-0">
          {/* The size and weight the "Insights" title had in this spot. */}
          <p className="text-xl font-medium tracking-[-0.02em] text-black dark:text-zinc-50">
            {t("intro")}
          </p>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            {t("description")}
          </p>
        </div>
      }
    >
      <div className="flex min-w-0 flex-col gap-5">
        {/* The filters open the page; the tabs are in the header. */}
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          {/* The KB's Select at the toolbar size (h-8), its name inside as a prefix, as on the Users page. */}
          <div className="flex flex-wrap items-center gap-2 select-none">
            <div className="w-52">
              <Select
                id="insights-period"
                size="sm"
                prefix={t("filters.periodPrefix")}
                value={period}
                onChange={(value) => {
                  setPeriod(value as Period)
                  setExported(false)
                }}
                options={PERIODS.map((value) => ({
                  value,
                  label: t(`periods.${value}`),
                }))}
              />
            </div>
            <div className="w-60">
              <Select
                id="insights-department"
                size="sm"
                prefix={t("filters.departmentPrefix")}
                value={String(department)}
                onChange={(value) => {
                  setDepartment(value === "all" ? "all" : Number(value))
                  setExported(false)
                }}
                options={[
                  { value: "all", label: t("all") },
                  ...(departments ?? []).map(({ id, name }) => ({
                    value: String(id),
                    label: name,
                  })),
                ]}
              />
            </div>
            <div className="w-56">
              <Select
                id="insights-project"
                size="sm"
                prefix={t("filters.projectPrefix")}
                value={String(project)}
                onChange={(value) => {
                  setProject(value === "all" ? "all" : Number(value))
                  setExported(false)
                }}
                options={[
                  { value: "all", label: t("allProjects") },
                  ...myProjects.map(({ id, name }) => ({
                    value: String(id),
                    label: name,
                  })),
                ]}
              />
            </div>
            {/* The KB's switch, toggle first and its words after, on the filters' line. */}
            <div className="flex min-h-8 items-center gap-2 sm:ml-2">
              <SwitchButton
                size="sm"
                checked={comparing}
                disabled={!ranges.previous}
                onChange={setCompare}
                labelledBy={compareLabelId}
              />
              <span
                id={compareLabelId}
                className="text-sm text-zinc-700 dark:text-zinc-300"
              >
                {t("compare")}
              </span>
            </div>
            {/* Always there: back to the last 30 days, all departments, all projects. */}
            <button
              type="button"
              onClick={resetFilters}
              className="flex min-h-8 cursor-pointer items-center rounded text-sm select-none text-zinc-500 underline underline-offset-4 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:text-zinc-400 dark:hover:text-zinc-50 dark:focus-visible:outline-zinc-50"
            >
              {t("reset")}
            </button>
          </div>
          {/* The range the figures cover, on the filters' line, at its right end. */}
          <p className="text-xs text-zinc-500 dark:text-zinc-400 sm:ml-auto">
            {date(ranges.current.from)} – {date(ranges.current.to)}
          </p>
        </div>
        <div
          id="insights-report"
          role="tabpanel"
          aria-label={t(report)}
          className="flex flex-col gap-5"
        >
          {!tickets.length ? (
            <ReportCard surface="dashboard" title={t("empty")}>
              <Button variant="secondary" onClick={resetFilters}>
                {t("reset")}
              </Button>
            </ReportCard>
          ) : (
            <>
              {report === "overview" && (
                <>
                  {/* Two independent columns, each card at its own height: the figures, the chart and the demand on
                      the left, one under the other at one width; the signals and the proposals in the home's 360px. */}
                  <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
                    <div className="flex min-w-0 flex-col gap-5">
                      {kpis}
                      <VolumeCard tickets={tickets} range={ranges.current} />
                      <DemandCard
                        tickets={tickets}
                        departments={(departments ?? []).filter(
                          ({ id }) => department === "all" || id === department,
                        )}
                        projects={myProjects.filter(
                          ({ id }) => project === "all" || id === project,
                        )}
                        number={number}
                        percent={percent}
                        duration={duration}
                      />
                    </div>
                    <div className="flex min-w-0 flex-col gap-5">
                      <ReportCard
                        surface="dashboard"
                        title={t("snapshot")}
                        description={t("snapshotDescription")}
                      >
                        <div className="divide-y divide-black/5 dark:divide-white/10">
                          {[
                            {
                              key: "open",
                              description: "openDescription",
                              value: current.received - current.resolved,
                              icon: Tickets,
                              color: "text-indigo-600 dark:text-indigo-500",
                            },
                            {
                              key: "missed",
                              description: "missedDescription",
                              value: missed,
                              icon: CircleAlert,
                              color: "text-amber-700 dark:text-amber-600",
                            },
                            {
                              key: "assisted",
                              description: "assistedDescription",
                              value: current.assisted,
                              icon: Sparkles,
                              color: "text-violet-600 dark:text-violet-500",
                            },
                          ].map(
                            ({
                              key,
                              description,
                              value,
                              icon: Icon,
                              color,
                            }) => (
                              <div
                                key={key}
                                className="py-4 first:pt-0 last:pb-0"
                              >
                                <div className="flex items-center gap-2 text-sm">
                                  <Icon size={15} className={color} />
                                  <span className="text-zinc-600 dark:text-zinc-300">
                                    {t(key as "open" | "missed" | "assisted")}
                                  </span>
                                  <strong className="ml-auto text-lg font-semibold tabular-nums">
                                    {number(value)}
                                  </strong>
                                </div>
                                <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
                                  {t(
                                    description as
                                      | "openDescription"
                                      | "missedDescription"
                                      | "assistedDescription",
                                  )}
                                </p>
                              </div>
                            ),
                          )}
                        </div>
                      </ReportCard>
                      {/* Under "At a glance", in the room beside the chart. Moved from the home, mock data:
                        not filtered by period, department or project yet. */}
                      <WeeklyProposalsCard
                        // The same figure as "At a glance", out of the tickets received.
                        assisted={{
                          count: current.assisted,
                          total: current.received,
                        }}
                      />
                    </div>
                  </div>
                </>
              )}
              {report === "service" && (
                <>
                  <p className="text-sm text-zinc-500">
                    {t("serviceDescription")}
                  </p>
                  <div className="grid gap-5 lg:grid-cols-2">
                    <ReportCard
                      surface="dashboard"
                      title={t("responseDistribution")}
                      description={t("responseDistributionDescription")}
                    >
                      <div className="space-y-6">
                        {buckets.map((bucket) => (
                          <div key={bucket.key}>
                            <div className="mb-2 flex justify-between text-sm">
                              <span>{t(bucket.key)}</span>
                              <span className="tabular-nums text-zinc-500">
                                {number(bucket.count)} ·{" "}
                                {percent((bucket.count / tickets.length) * 100)}
                              </span>
                            </div>
                            <div className="h-3 overflow-hidden rounded bg-zinc-100 dark:bg-white/10">
                              <div
                                className="h-full rounded bg-indigo-400"
                                style={{
                                  width: `${(bucket.count / tickets.length) * 100}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </ReportCard>
                    <ReportCard
                      surface="dashboard"
                      title={t("sla")}
                      description={t("slaDescription")}
                    >
                      <p className="mt-2 text-5xl font-semibold tracking-tight tabular-nums">
                        {percent(current.sla)}
                      </p>
                      <div className="my-6 flex h-3 overflow-hidden rounded-full bg-amber-400">
                        <div
                          className="bg-emerald-400"
                          style={{ width: `${current.sla ?? 0}%` }}
                        />
                      </div>
                      <div className="flex justify-between gap-3 text-xs">
                        <span>
                          {t("met")}{" "}
                          <strong>{number(tickets.length - missed)}</strong>
                        </span>
                        <span>
                          {t("missedShort")} <strong>{number(missed)}</strong>
                        </span>
                      </div>
                      <div className="mt-8 border-t border-black/8 pt-5 dark:border-white/10">
                        <p className="text-xs text-zinc-500">
                          {t("resolution")} · {t("median")}
                        </p>
                        <p className="mt-2 text-2xl font-semibold">
                          {duration(current.resolution)}
                        </p>
                      </div>
                    </ReportCard>
                  </div>
                </>
              )}
              {report === "teams" && (
                <ReportCard
                  surface="dashboard"
                  title={t("teamTitle")}
                  description={t("teamDescription")}
                  action={
                    <select
                      aria-label={t("sort")}
                      className={selectClass}
                      value={sort}
                      onChange={(event) => setSort(event.target.value)}
                    >
                      <option value="volume">{t("byVolume")}</option>
                      <option value="response">{t("byResponse")}</option>
                    </select>
                  }
                >
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <caption className="sr-only">{t("teamTitle")}</caption>
                      <thead>
                        <tr className="border-b border-black/8 text-xs text-zinc-500 dark:border-white/10">
                          {(
                            [
                              "department",
                              "received",
                              "resolved",
                              "response",
                              "resolution",
                              "sla",
                            ] as const
                          ).map((key) => (
                            <th
                              key={key}
                              scope="col"
                              className="px-3 py-3 font-medium whitespace-nowrap"
                            >
                              {t(key)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {teamRows.map((row) => (
                          <tr
                            key={row.id}
                            className="border-b border-black/5 last:border-0 dark:border-white/5"
                          >
                            <th scope="row" className="px-3 py-5 font-medium">
                              <button
                                type="button"
                                className="flex cursor-pointer items-center gap-2 text-left hover:underline"
                                onClick={() => {
                                  setDepartment(row.id)
                                  setExported(false)
                                }}
                              >
                                {row.name}
                                <ArrowUpRight
                                  size={14}
                                  className="shrink-0 text-zinc-500 dark:text-zinc-400"
                                />
                              </button>
                            </th>
                            <td className="px-3 py-5 tabular-nums">
                              {number(row.received)}
                            </td>
                            <td className="px-3 py-5 tabular-nums">
                              {number(row.resolved)}
                            </td>
                            <td className="px-3 py-5 whitespace-nowrap tabular-nums">
                              {duration(row.response)}
                            </td>
                            <td className="px-3 py-5 whitespace-nowrap tabular-nums">
                              {duration(row.resolution)}
                            </td>
                            <td className="px-3 py-5 tabular-nums">
                              <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                {percent(row.sla)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </ReportCard>
              )}
            </>
          )}
        </div>
        <details className="rounded-lg border border-black/8 px-4 py-3 text-xs text-zinc-500 dark:border-white/[.145] dark:text-zinc-400">
          <summary className="w-fit cursor-pointer font-medium select-none">
            {t("definitions")}
          </summary>
          <p className="mt-3 max-w-4xl leading-relaxed">
            {t("definitionsText")}
          </p>
        </details>
        <p role="status" className="sr-only">
          {exported ? t("exported") : ""}
        </p>
      </div>
    </DashboardPage>
  )
}
