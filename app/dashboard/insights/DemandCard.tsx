"use client"

import { useId, useState, type ReactNode } from "react"
import { useTranslations } from "next-intl"
import { ChevronDown, FileText, Mail, Phone } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { IconCircle } from "@/app/_components/icon-circle/IconCircle"
import { LegendDot } from "@/app/_components/legend-dot/LegendDot"
import { ReportCard } from "@/app/_components/report-card/ReportCard"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import {
  REQUEST_SOURCES,
  summarize,
  type InsightTicket,
  type RequestChannel,
} from "./insights-data"

export type DemandGroup = "department" | "project" | "channel"
type Named = { id: number; name: string }
type Row = {
  key: string
  name: string
  tickets: InsightTicket[]
  /** Channels only: an icon, where the requests arrive and whether they come in on their own. */
  icon?: LucideIcon
  detail?: string
  live?: boolean
}

const CHANNEL_ICONS: Record<RequestChannel, LucideIcon> = {
  form: FileText,
  email: Mail,
  calls: Phone,
}
/** Breakdown rows shown before "Show all": enough for the common channels, short with many. */
const BREAKDOWN_LIMIT = 6

type DemandCardProps = {
  /** The tickets of the selected period, department and project. */
  tickets: InsightTicket[]
  /** Reachable departments and the user's projects, already narrowed to the filters. */
  departments: Named[]
  projects: Named[]
  number: (value: number) => string
  percent: (value: number | null) => string
  duration: (value: number | null) => string
}

/**
 * Where the tickets come from, by department, project or channel, in one list.
 * Selecting a row opens its metrics and how it splits along the other axis:
 * a department or project by channel, a channel by department.
 */
export const DemandCard = ({
  tickets,
  departments,
  projects,
  number,
  percent,
  duration,
}: DemandCardProps) => {
  const t = useTranslations("insights")
  const tSources = useTranslations("insights.requestSources")
  const [group, setGroup] = useState<DemandGroup>("department")
  const [selected, setSelected] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const detailsId = useId()
  const total = tickets.length

  const channelRows = (list: InsightTicket[]): Row[] =>
    REQUEST_SOURCES.map((source) => ({
      key: source.channel,
      name: tSources(`channels.${source.channel}`),
      tickets: list.filter((ticket) => ticket.channel === source.channel),
      icon: CHANNEL_ICONS[source.channel],
      detail: source.detail ?? tSources("uploadedRecordings"),
      live: source.live,
    }))
  const departmentRows = (list: InsightTicket[]): Row[] =>
    departments.map(({ id, name }) => ({
      key: String(id),
      name,
      tickets: list.filter((ticket) => ticket.department === id),
    }))
  const byVolume = (rows: Row[]) =>
    rows.sort((a, b) => b.tickets.length - a.tickets.length)

  const rows = byVolume(
    group === "channel"
      ? channelRows(tickets)
      : group === "department"
        ? departmentRows(tickets)
        : projects.map(({ id, name }) => ({
            key: String(id),
            name,
            tickets: tickets.filter((ticket) => ticket.project === id),
          })),
  )

  const pick = (value: DemandGroup) => {
    setGroup(value)
    setSelected(null)
    setShowAll(false)
  }
  const toggle = (key: string) => {
    setSelected(selected === key ? null : key)
    setShowAll(false)
  }

  const status = (live: boolean) => (
    <LegendDot colorClass={live ? "bg-[#22c55e]" : "bg-[#a1a1aa]"}>
      {live ? tSources("live") : tSources("manual")}
    </LegendDot>
  )

  const details = (row: Row): ReactNode => {
    const summary = summarize(row.tickets)
    // The other axis: a channel splits by department, anything else by channel.
    const parts = byVolume(
      group === "channel" ? departmentRows(row.tickets) : channelRows(row.tickets),
    ).filter((part) => part.tickets.length)
    const visible = showAll ? parts : parts.slice(0, BREAKDOWN_LIMIT)
    const largest = parts[0]?.tickets.length ?? 0

    return (
      <div className="mt-4 flex flex-col gap-5 border-t border-black/5 pt-4 dark:border-white/10">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: t("received"), value: number(summary.received) },
            { label: t("resolved"), value: number(summary.resolved) },
            { label: t("response"), value: duration(summary.response) },
            { label: t("sla"), value: percent(summary.sla) },
          ].map((item) => (
            <div key={item.label}>
              <dt className="text-xs text-zinc-500">{item.label}</dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
        <div>
          <h4 className="mb-2.5 text-xs text-zinc-500">
            {group === "channel" ? t("demand.byDepartment") : t("demand.byChannel")}
          </h4>
          <ul className="flex flex-col gap-2.5">
            {visible.map((part) => (
              <li
                key={part.key}
                className="grid grid-cols-[minmax(0,10rem)_1fr_3rem_3rem] items-center gap-3 text-sm"
              >
                <span className="truncate">
                  {part.live === undefined ? (
                    part.name
                  ) : (
                    <LegendDot
                      colorClass={part.live ? "bg-[#22c55e]" : "bg-[#a1a1aa]"}
                    >
                      {part.name}
                    </LegendDot>
                  )}
                </span>
                <span className="block h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10">
                  <span
                    className="block h-full rounded-full bg-indigo-400"
                    style={{
                      width: `${(part.tickets.length / largest) * 100}%`,
                    }}
                  />
                </span>
                <span className="text-right tabular-nums">
                  {number(part.tickets.length)}
                </span>
                <span className="text-right text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {percent((part.tickets.length / row.tickets.length) * 100)}
                </span>
              </li>
            ))}
          </ul>
          {parts.length > BREAKDOWN_LIMIT && (
            <button
              type="button"
              onClick={() => setShowAll(!showAll)}
              className="mt-3 cursor-pointer text-xs select-none text-zinc-500 hover:text-black focus-visible:outline-2 focus-visible:outline-indigo-500 dark:hover:text-zinc-50"
            >
              {showAll
                ? t("demand.showLess")
                : t("demand.showAll", { count: parts.length })}
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    // The overview's cards share the home's grey.
    <ReportCard
      surface="dashboard"
      title={t("demand.title")}
      description={t("demand.description")}
      action={
        <SegmentedControl<DemandGroup>
          label={t("groupBy")}
          size="md"
          value={group}
          onChange={pick}
          items={[
            { value: "department", label: t("department") },
            { value: "project", label: t("project") },
            { value: "channel", label: t("demand.channel") },
          ]}
        />
      }
    >
      <ul className="flex flex-col gap-1">
        {rows.map((row) => {
          const open = selected === row.key
          const Icon = row.icon
          return (
            <li
              key={row.key}
              className={`rounded-lg border p-3 ${open ? "border-indigo-200 bg-indigo-50/50 dark:border-indigo-900 dark:bg-indigo-950/20" : "border-transparent"}`}
            >
              <button
                type="button"
                aria-expanded={open}
                aria-controls={open ? detailsId : undefined}
                onClick={() => toggle(row.key)}
                className="group flex w-full cursor-pointer items-center select-none gap-3 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500"
              >
                {Icon && (
                  <IconCircle size="sm">
                    <Icon size={15} strokeWidth={1.8} />
                  </IconCircle>
                )}
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="flex items-center gap-2 text-sm">
                    <span className="truncate">{row.name}</span>
                    {row.detail && (
                      <span className="hidden truncate text-xs text-zinc-500 sm:inline">
                        {row.detail}
                      </span>
                    )}
                    {row.live !== undefined && (
                      <span className="text-xs text-zinc-600 dark:text-zinc-300">
                        {status(row.live)}
                      </span>
                    )}
                    <ChevronDown
                      size={14}
                      aria-hidden
                      className={`shrink-0 text-zinc-500 dark:text-zinc-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                    />
                    <span className="ml-auto font-medium tabular-nums">
                      {number(row.tickets.length)}
                    </span>
                    <span className="w-12 text-right text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {percent((row.tickets.length / total) * 100)}
                    </span>
                  </span>
                  <span className="block h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10">
                    <span
                      className="block h-full rounded-full bg-indigo-400 group-hover:bg-indigo-500"
                      style={{ width: `${(row.tickets.length / total) * 100}%` }}
                    />
                  </span>
                </span>
              </button>
              {open && (
                <div id={detailsId} role="region" aria-label={row.name}>
                  {details(row)}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </ReportCard>
  )
}
