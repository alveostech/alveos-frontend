"use client"

import { useState } from "react"
import { TriangleAlert } from "lucide-react"
import { useTranslations } from "next-intl"
import { Select } from "@/app/_components/input/Select"
import { PriorityBadge } from "@/app/_components/issue-card/IssueFields"
import { StatCard } from "@/app/_components/stat-card/StatCard"
import { Table, type TableColumn, type TableSorter } from "@/app/_components/table/Table"
import { StageBadge, TicketTypeLabel } from "@/app/_components/ticket-workflow/TicketBadges"
import { SLA_TONE_CLASSES, useQueueSla, type SlaTone } from "@/app/_components/ticket-workflow/use-ticketing"
import { startOfDay } from "@/app/_lib/issues/query"
import type { SlaStatus } from "@/app/_lib/issues/sla"
import {
  ISSUE_PRIORITIES,
  TICKET_STAGES,
  TICKET_TYPES,
  type Issue,
  type TicketStage,
} from "@/app/_lib/issues/types"
import { priorityRank } from "@/app/_lib/issues/views"
import { useIssuesPage } from "../issues-context"

type Row = { issue: Issue, status: SlaStatus | null, text: string, tone: SlaTone }

const ALL = "__all"
/** Every stage a ticket can still move on from. */
const OPEN = "__open"
const UNASSIGNED = "__unassigned"
const DONE_STAGES: TicketStage[] = ["closed", "rejected"]

/** Breached first, then the least time left, then stopped clocks, then no clock at all. */
const slaRank = (status: SlaStatus | null): [number, number] => {
  if (!status) {
    return [4, 0]
  }
  switch (status.state) {
    case "breached":
      return [0, status.remaining]
    case "warning":
    case "ok":
      return [1, status.remaining]
    case "paused":
      return [2, status.remaining]
    default:
      return [3, 0]
  }
}

const COMPARATORS: Record<string, (a: Row, b: Row) => number> = {
  id: (a, b) => a.issue.id - b.issue.id,
  priority: (a, b) => priorityRank(a.issue.priority) - priorityRank(b.issue.priority),
  sla: (a, b) => {
    const [groupA, leftA] = slaRank(a.status)
    const [groupB, leftB] = slaRank(b.status)
    return groupA - groupB || leftA - leftB
  },
}

/**
 * The help-desk queue: what is open, what waits for approval and what is
 * about to miss its SLA, then every ticket with its deadline in plain words —
 * most pressing first.
 */
export const QueueView = ({ issues }: { issues: Issue[] }) => {
  const t = useTranslations("ticket.queue")
  const tStage = useTranslations("ticket.stage")
  const tType = useTranslations("ticket.type")
  const tPriority = useTranslations("issueFields.priority")
  const page = useIssuesPage()
  const queueSla = useQueueSla(page.now)
  const [stage, setStage] = useState(OPEN)
  const [type, setType] = useState(ALL)
  const [priority, setPriority] = useState(ALL)
  const [assignee, setAssignee] = useState(ALL)
  const [sorter, setSorter] = useState<TableSorter>("sla")

  const rows: Row[] = issues.map((issue) => ({ issue, ...queueSla(issue) }))
  const open = rows.filter((row) => !DONE_STAGES.includes(row.issue.ticket.stage))
  const today = startOfDay(page.now)
  const breachedToday = rows.filter(
    (row) =>
      (row.status?.state === "breached" || row.status?.state === "missed") && (row.status.breachedAt ?? 0) >= today,
  ).length

  const descending = sorter.startsWith("-")
  const compare = COMPARATORS[descending ? sorter.slice(1) : sorter] ?? COMPARATORS.sla
  const shown = rows
    .filter((row) => {
      const { ticket } = row.issue
      return (
        (stage === ALL || (stage === OPEN ? !DONE_STAGES.includes(ticket.stage) : ticket.stage === stage)) &&
        (type === ALL || ticket.type === type) &&
        (priority === ALL || row.issue.priority === priority) &&
        (assignee === ALL ||
          (assignee === UNASSIGNED ? row.issue.assignees.length === 0 : row.issue.assignees.includes(assignee)))
      )
    })
    .sort((a, b) => (descending ? compare(b, a) : compare(a, b)) || b.issue.updatedAt - a.issue.updatedAt)

  const columns: TableColumn<Row>[] = [
    {
      key: "id",
      header: t("columns.id"),
      sortable: true,
      accessor: ({ issue }) => <span className="font-mono text-xs">#{issue.id}</span>,
    },
    {
      key: "subject",
      header: t("columns.subject"),
      accessor: ({ issue }) => (
        <span className="line-clamp-2 min-w-48 font-medium text-black dark:text-zinc-50">{issue.title}</span>
      ),
    },
    { key: "type", header: t("columns.type"), accessor: ({ issue }) => <TicketTypeLabel type={issue.ticket.type} /> },
    {
      key: "priority",
      header: t("columns.priority"),
      sortable: true,
      accessor: ({ issue }) =>
        issue.priority ? <PriorityBadge priority={issue.priority} /> : <span className="text-xs">{t("noPriority")}</span>,
    },
    { key: "stage", header: t("columns.stage"), accessor: ({ issue }) => <StageBadge stage={issue.ticket.stage} /> },
    {
      key: "assignee",
      header: t("columns.assignee"),
      accessor: ({ issue }) => (
        <span className="text-xs whitespace-nowrap">
          {issue.assignees.length > 0 ? issue.assignees.join(", ") : t("unassigned")}
        </span>
      ),
    },
    {
      key: "sla",
      header: t("columns.sla"),
      sortable: true,
      accessor: ({ text, tone }) => <span className={`text-xs whitespace-nowrap ${SLA_TONE_CLASSES[tone]}`}>{text}</span>,
    },
  ]

  return (
    <div className="flex flex-col gap-4 md:max-h-[calc(100dvh-var(--board-top)-2rem)] md:overflow-y-auto">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("stats.open")} value={open.length} />
        <StatCard
          label={t("stats.awaitingApproval")}
          value={open.filter((row) => row.issue.ticket.stage === "approval").length}
        />
        <StatCard label={t("stats.slaAtRisk")} value={open.filter((row) => row.status?.state === "warning").length} />
        <StatCard
          label={t("stats.breachedToday")}
          value={breachedToday}
          tone={breachedToday > 0 ? "danger" : "default"}
          icon={breachedToday > 0 ? <TriangleAlert size={14} aria-hidden="true" /> : undefined}
        />
      </div>

      <div role="group" aria-label={t("filters.label")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Select
          id="queue-stage"
          size="sm"
          label={t("filters.stage")}
          value={stage}
          onChange={setStage}
          options={[
            { value: OPEN, label: t("filters.openStages") },
            { value: ALL, label: t("filters.allStages") },
            ...TICKET_STAGES.map((item) => ({ value: item, label: tStage(item) })),
          ]}
        />
        <Select
          id="queue-type"
          size="sm"
          label={t("filters.type")}
          value={type}
          onChange={setType}
          options={[{ value: ALL, label: t("filters.allTypes") }, ...TICKET_TYPES.map((item) => ({ value: item, label: tType(item) }))]}
        />
        <Select
          id="queue-priority"
          size="sm"
          label={t("filters.priority")}
          value={priority}
          onChange={setPriority}
          options={[
            { value: ALL, label: t("filters.allPriorities") },
            ...ISSUE_PRIORITIES.map((item) => ({ value: item, label: tPriority(item) })),
          ]}
        />
        <Select
          id="queue-assignee"
          size="sm"
          label={t("filters.assignee")}
          value={assignee}
          onChange={setAssignee}
          options={[
            { value: ALL, label: t("filters.anyone") },
            { value: UNASSIGNED, label: t("unassigned") },
            ...page.meta.team.map((name) => ({ value: name, label: name })),
          ]}
        />
      </div>

      <div className="overflow-x-auto">
        <Table
          columns={columns}
          data={shown}
          rowKey={(row) => row.issue.id}
          sorter={sorter}
          onSortChange={setSorter}
          onRowClick={(row) => page.openIssue(row.issue.id)}
          selectedRowKey={page.openIssueId ?? undefined}
          rowAppearance={(row) => ({
            marker: row.status?.state === "breached" ? "urgent" : row.status?.state === "warning" ? "high" : "none",
          })}
          emptyMessage={t("empty")}
        />
      </div>
    </div>
  )
}
