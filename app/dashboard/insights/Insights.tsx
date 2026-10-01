"use client"

import { useState } from "react"
import { useFormatter, useTranslations } from "next-intl"
import {
  ArrowDownToLine,
  ArrowUpRight,
  ChartNoAxesCombined,
  CircleAlert,
  Clock3,
  Info,
  Sparkles,
  Tickets,
  X,
} from "lucide-react"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { StatCard } from "@/app/_components/stat-card/StatCard"
import { Button } from "@/app/_components/button/Button"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { VolumeChart } from "./VolumeChart"
import {
  CATEGORIES,
  DEPARTMENTS,
  PREVIEW_END,
  dateForDay,
  selectTickets,
  summarize,
  toCsv,
  type Category,
} from "./insights-data"

type Report = "overview" | "service" | "teams"
const selectClass =
  "h-9 rounded-lg border border-black/8 bg-white px-3 text-sm text-black outline-offset-2 focus-visible:outline-indigo-500 dark:border-white/[.145] dark:bg-zinc-950 dark:text-zinc-50"

export const Insights = () => {
  const t = useTranslations("insights")
  const format = useFormatter()
  const [report, setReport] = useState<Report>("overview")
  const [days, setDays] = useState(30)
  const [department, setDepartment] = useState("all")
  const [compare, setCompare] = useState(true)
  const [topic, setTopic] = useState<Category | null>(null)
  const [sort, setSort] = useState("volume")
  const [exported, setExported] = useState(false)
  const tickets = selectTickets(days, department)
  const current = summarize(tickets)
  const previous = summarize(selectTickets(days, department, true))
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
    if (!compare || value === null || before === null || before === 0) {
      return undefined
    }
    const difference = points
      ? value - before
      : ((value - before) / before) * 100
    return `${difference > 0 ? "+" : ""}${points ? t("points", { count: number(difference) }) : percent(difference)}`
  }
  const comparison = compare ? t("comparison", { count: days }) : undefined
  const topicRows = CATEGORIES.map((category) => ({
    category,
    ...summarize(tickets.filter((ticket) => ticket.category === category)),
  })).sort((a, b) => b.received - a.received)
  const teamRows = DEPARTMENTS.filter(
    (id) => department === "all" || id === department,
  )
    .map((id) => ({
      id,
      ...summarize(tickets.filter((ticket) => ticket.department === id)),
    }))
    .sort((a, b) =>
      sort === "volume"
        ? b.received - a.received
        : (b.response ?? 0) - (a.response ?? 0),
    )
  const selectedTopic = topicRows.find((row) => row.category === topic)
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
        t("preview"),
        `${date(-days + 1)} – ${date(0)}`,
        department === "all"
          ? t("all")
          : t(`departments.${department as (typeof DEPARTMENTS)[number]}`),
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
        t(`departments.${row.id}`),
        row.received,
        row.resolved,
        row.response ?? "",
        row.resolution ?? "",
        row.sla === null ? "" : Number(row.sla.toFixed(1)),
        row.assisted,
      ]),
      ...(compare
        ? [
            [],
            [t("comparison", { count: days })],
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
      ...Array.from({ length: days }, (_, index) => {
        const day = index - days + 1
        const totals = summarize(tickets.filter((ticket) => ticket.day === day))
        return [
          dateForDay(day).toISOString().slice(0, 10),
          totals.received,
          totals.resolved,
        ]
      }),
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
    anchor.download = `alveos-insights-sample-${PREVIEW_END}-${days}d-${department}.csv`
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
          className="mt-3 -mb-px overflow-x-auto"
          label={t("reports")}
          controls="insights-report"
          value={report}
          onChange={setReport}
          items={(["overview", "service", "teams"] as const).map((value) => ({
            value,
            label: t(value),
          }))}
        />
      }
    >
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
              {t("intro")}
            </h2>
            <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
              {t("description")}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
            <Info size={13} />
            {t("preview")}
          </span>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1.5 text-xs text-zinc-500">
            {t("period")}
            <select
              value={days}
              onChange={(event) => {
                setDays(Number(event.target.value))
                setExported(false)
              }}
              className={selectClass}
            >
              {[7, 14, 30].map((value) => (
                <option key={value} value={value}>
                  {t("days", { count: value })}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs text-zinc-500">
            {t("department")}
            <select
              value={department}
              onChange={(event) => {
                setDepartment(event.target.value)
                setExported(false)
              }}
              className={selectClass}
            >
              <option value="all">{t("all")}</option>
              {DEPARTMENTS.map((id) => (
                <option key={id} value={id}>
                  {t(`departments.${id}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-h-9 cursor-pointer items-center gap-2 text-xs text-zinc-600 sm:ml-2 dark:text-zinc-400">
            <input
              type="checkbox"
              checked={compare}
              onChange={(event) => setCompare(event.target.checked)}
              className="size-3.5 accent-black dark:accent-white"
            />
            {t("compare")}
          </label>
          <p className="py-2 text-xs text-zinc-400 sm:ml-auto">
            {date(-days + 1)} – {date(0)}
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
              footnote={
                compare ? (
                  <>
                    <span className="font-semibold">
                      {change(current.received, previous.received)}
                    </span>{" "}
                    {comparison}
                  </>
                ) : undefined
              }
            />
            <StatCard
              label={t("resolved")}
              value={number(current.resolved)}
              icon={<ChartNoAxesCombined size={14} />}
              delta={change(current.resolved, previous.resolved)}
              deltaTone={
                current.resolved >= previous.resolved ? "positive" : "negative"
              }
              footnote={comparison}
            />
            <StatCard
              label={t("response")}
              value={duration(current.response)}
              icon={<Clock3 size={14} />}
              delta={change(current.response, previous.response)}
              deltaTone={
                (current.response ?? 0) <= (previous.response ?? 0)
                  ? "positive"
                  : "negative"
              }
              footnote={compare ? comparison : t("median")}
            />
            <StatCard
              label={t("sla")}
              value={percent(current.sla)}
              icon={<CircleAlert size={14} />}
              delta={change(current.sla, previous.sla, true)}
              deltaTone={
                (current.sla ?? 0) >= (previous.sla ?? 0)
                  ? "positive"
                  : "negative"
              }
              footnote={comparison}
            />
          </div>
          {!tickets.length ? (
            <ReportCard title={t("empty")}>
              <Button
                variant="secondary"
                onClick={() => {
                  setDays(30)
                  setDepartment("all")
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
                    <ReportCard
                      title={t("volume")}
                      description={t("volumeDescription")}
                    >
                      <VolumeChart tickets={tickets} days={days} />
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
                  <ReportCard
                    title={t("topics")}
                    description={t("topicsDescription")}
                  >
                    <div className="grid gap-x-8 gap-y-2 lg:grid-cols-2">
                      {topicRows.map((row) => (
                        <button
                          type="button"
                          key={row.category}
                          aria-pressed={topic === row.category}
                          onClick={() =>
                            setTopic(
                              topic === row.category ? null : row.category,
                            )
                          }
                          className="group rounded-lg p-3 text-left hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:hover:bg-white/5"
                        >
                          <span className="mb-2 flex items-center gap-2 text-sm">
                            <span>{t(`categories.${row.category}`)}</span>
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
                    {selectedTopic && (
                      <div
                        className="mt-4 rounded-lg border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900 dark:bg-indigo-950/20"
                        role="region"
                        aria-label={t("topicDetails")}
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-semibold">
                            {t(`categories.${selectedTopic.category}`)}
                          </h3>
                          <Button
                            variant="ghost"
                            size="sm"
                            square
                            icon={X}
                            aria-label={t("close")}
                            onClick={() => setTopic(null)}
                          />
                        </div>
                        <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                          {[
                            {
                              label: t("received"),
                              value: number(selectedTopic.received),
                            },
                            {
                              label: t("resolved"),
                              value: number(selectedTopic.resolved),
                            },
                            {
                              label: t("response"),
                              value: duration(selectedTopic.response),
                            },
                            {
                              label: t("sla"),
                              value: percent(selectedTopic.sla),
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
                                {t(`departments.${row.id}`)}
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
        <p className="flex items-start gap-2 text-xs text-zinc-400">
          <Info size={14} className="shrink-0" />
          {t("previewNotice")}
        </p>
        <p role="status" className="sr-only">
          {exported ? t("exported") : ""}
        </p>
      </div>
    </DashboardPage>
  )
}
