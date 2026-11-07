"use client"

import { useMemo, useState } from "react"
import { useFormatter, useTranslations } from "next-intl"
import {
  ArrowDownToLine,
  ArrowUpRight,
  Building2,
  ChartNoAxesCombined,
  CircleAlert,
  Clock3,
  Gauge,
  LayoutGrid,
  Sparkles,
  Tickets,
  X,
} from "lucide-react"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { StatCard } from "@/app/_components/stat-card/StatCard"
import { Button } from "@/app/_components/button/Button"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { useReachableDepartments } from "@/app/_hooks/use-my-departments"
import { useProjects } from "@/app/_lib/issues/use-projects"
import { OpenedSolvedCard } from "./OpenedSolvedCard"
import { OpenIssuesCard } from "./OpenIssuesCard"
import { RequestSourcesCard } from "./RequestSourcesCard"
import { WeeklyProposalsCard } from "./WeeklyProposalsCard"
import { VolumeChart, VolumeLegend } from "./VolumeChart"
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
type GroupBy = "department" | "project"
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
  const [groupBy, setGroupBy] = useState<GroupBy>("department")
  const [selected, setSelected] = useState<number | null>(null)
  const [sort, setSort] = useState("volume")
  const [exported, setExported] = useState(false)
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
  const demandRows = (
    groupBy === "department"
      ? (departments ?? []).filter(
          ({ id }) => department === "all" || id === department,
        )
      : myProjects.filter(({ id }) => project === "all" || id === project)
  )
    .map(({ id, name }) => ({
      id,
      name,
      ...summarize(
        tickets.filter(
          (ticket) =>
            (groupBy === "department" ? ticket.department : ticket.project) ===
            id,
        ),
      ),
    }))
    .sort((a, b) => b.received - a.received)
  const selectedRow = demandRows.find((row) => row.id === selected)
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
      title={t("title")}
      headerActions={
        <Button
          variant="secondary"
          size="sm"
          icon={ArrowDownToLine}
          onClick={exportReport}
        >
          {t("export")}
        </Button>
      }
      headerBottom={
        <FilterTabs
          variant="browser"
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
      }
    >
      <div className="flex min-w-0 flex-col gap-6">
        {report === "overview" && (
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
              {t("intro")}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
              {t("description")}
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1.5 text-xs text-zinc-500">
            {t("period")}
            <select
              value={period}
              onChange={(event) => {
                setPeriod(event.target.value as Period)
                setExported(false)
              }}
              className={selectClass}
            >
              {PERIODS.map((value) => (
                <option key={value} value={value}>
                  {t(`periods.${value}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-zinc-500">
            {t("department")}
            <select
              value={department}
              onChange={(event) => {
                setDepartment(
                  event.target.value === "all"
                    ? "all"
                    : Number(event.target.value),
                )
                setExported(false)
              }}
              className={selectClass}
            >
              <option value="all">{t("all")}</option>
              {departments?.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-zinc-500">
            {t("project")}
            <select
              value={project}
              onChange={(event) => {
                setProject(
                  event.target.value === "all"
                    ? "all"
                    : Number(event.target.value),
                )
                setExported(false)
              }}
              className={selectClass}
            >
              <option value="all">{t("allProjects")}</option>
              {myProjects.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs text-zinc-600 sm:ml-2 dark:text-zinc-400">
            <input
              type="checkbox"
              checked={comparing}
              disabled={!ranges.previous}
              onChange={(event) => setCompare(event.target.checked)}
              className="size-3.5 accent-black dark:accent-white"
            />
            {t("compare")}
          </label>
          <p className="py-2 text-xs text-zinc-400 sm:ml-auto">
            {date(ranges.current.from)} – {date(ranges.current.to)}
          </p>
        </div>
        <div
          id="insights-report"
          role="tabpanel"
          aria-label={t(report)}
          className="flex flex-col gap-5"
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={t("received")}
              value={number(current.received)}
              icon={<Tickets size={14} />}
              delta={change(current.received, previous.received)}
              deltaTone={tone(current.received, previous.received)}
              footnote={comparison}
            />
            <StatCard
              label={t("resolved")}
              value={number(current.resolved)}
              icon={<ChartNoAxesCombined size={14} />}
              delta={change(current.resolved, previous.resolved)}
              deltaTone={tone(current.resolved, previous.resolved)}
              footnote={comparison}
            />
            <StatCard
              label={t("response")}
              value={duration(current.response)}
              icon={<Clock3 size={14} />}
              delta={change(current.response, previous.response)}
              deltaTone={tone(current.response, previous.response)}
              footnote={comparison ?? t("median")}
            />
            <StatCard
              label={t("sla")}
              value={percent(current.sla)}
              icon={<CircleAlert size={14} />}
              delta={change(current.sla, previous.sla, true)}
              deltaTone={tone(current.sla, previous.sla)}
              footnote={comparison}
            />
          </div>
          {!tickets.length ? (
            <ReportCard title={t("empty")}>
              <Button
                variant="secondary"
                onClick={() => {
                  setPeriod("30d")
                  setDepartment("all")
                  setProject("all")
                }}
              >
                {t("reset")}
              </Button>
            </ReportCard>
          ) : (
            <>
              {report === "overview" && (
                <>
                  <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
                    <ReportCard title={t("volume")} action={<VolumeLegend />}>
                      <VolumeChart tickets={tickets} range={ranges.current} />
                    </ReportCard>
                    <ReportCard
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
                            color: "text-indigo-500",
                          },
                          {
                            key: "missed",
                            description: "missedDescription",
                            value: missed,
                            icon: CircleAlert,
                            color: "text-amber-600",
                          },
                          {
                            key: "assisted",
                            description: "assistedDescription",
                            value: current.assisted,
                            icon: Sparkles,
                            color: "text-violet-500",
                          },
                        ].map(
                          ({ key, description, value, icon: Icon, color }) => (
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
                  </div>
                  {/* Sources on the left, demand on the right, each half wide. */}
                  <div className="grid items-start gap-5 xl:grid-cols-2">
                  <RequestSourcesCard sources={sourceRows} />
                  <ReportCard
                    title={t("topics")}
                    description={t("topicsDescription")}
                    action={
                      <SegmentedControl<GroupBy>
                        label={t("groupBy")}
                        size="md"
                        value={groupBy}
                        onChange={(value) => {
                          setGroupBy(value)
                          setSelected(null)
                        }}
                        items={[
                          { value: "department", label: t("department") },
                          { value: "project", label: t("project") },
                        ]}
                      />
                    }
                  >
                    <div className="grid gap-x-8 gap-y-2 lg:grid-cols-2 xl:grid-cols-1">
                      {demandRows.map((row) => (
                        <button
                          type="button"
                          key={row.id}
                          aria-pressed={selected === row.id}
                          onClick={() =>
                            setSelected(selected === row.id ? null : row.id)
                          }
                          className="group rounded-lg p-3 text-left hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:hover:bg-white/5"
                        >
                          <span className="mb-2 flex items-center gap-2 text-sm">
                            <span>{row.name}</span>
                            <ArrowUpRight size={13} className="text-zinc-400" />
                            <span className="ml-auto font-medium tabular-nums">
                              {number(row.received)}
                            </span>
                            <span className="w-12 text-right text-xs text-zinc-400">
                              {percent((row.received / current.received) * 100)}
                            </span>
                          </span>
                          <span className="block h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10">
                            <span
                              className="block h-full rounded-full bg-indigo-400 group-hover:bg-indigo-500"
                              style={{
                                width: `${(row.received / current.received) * 100}%`,
                              }}
                            />
                          </span>
                        </button>
                      ))}
                    </div>
                    {selectedRow && (
                      <div
                        className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900 dark:bg-indigo-950/20"
                        role="region"
                        aria-label={selectedRow.name}
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-semibold">
                            {selectedRow.name}
                          </h3>
                          <Button
                            variant="ghost"
                            size="sm"
                            square
                            icon={X}
                            aria-label={t("close")}
                            onClick={() => setSelected(null)}
                          />
                        </div>
                        <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                          {[
                            {
                              label: t("received"),
                              value: number(selectedRow.received),
                            },
                            {
                              label: t("resolved"),
                              value: number(selectedRow.resolved),
                            },
                            {
                              label: t("response"),
                              value: duration(selectedRow.response),
                            },
                            {
                              label: t("sla"),
                              value: percent(selectedRow.sla),
                            },
                          ].map((item) => (
                            <div key={item.label}>
                              <dt className="text-xs text-zinc-500">
                                {item.label}
                              </dt>
                              <dd className="mt-1 text-lg font-semibold">
                                {item.value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    )}
                  </ReportCard>
                  </div>
                  {/* Moved from the home, mock data: not filtered by period, department or project yet. */}
                  {/* The home's columns: the chart and the open issues share the space, the proposals take 360px.
                      The chart and the open issues fill the row's height, the proposals keep their own, at the bottom, as on the home. */}
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1fr_360px]">
                    <OpenedSolvedCard className="min-h-[420px]" />
                    <OpenIssuesCard />
                    <WeeklyProposalsCard className="xl:self-end" />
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
                                  className="shrink-0 text-zinc-400"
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
          <summary className="w-fit cursor-pointer font-medium">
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
