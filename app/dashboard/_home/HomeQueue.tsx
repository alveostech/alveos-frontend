"use client"

import { useMemo, useState } from "react"
import { Table, TableColumn, TableSorter } from "@/app/_components/table/Table"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { Chip } from "@/app/_components/chip/Chip"
import { StatusDot, StatusDotTone } from "@/app/_components/status-dot/StatusDot"
import { SlaIndicator } from "@/app/_components/sla-indicator/SlaIndicator"
import { Button } from "@/app/_components/button/Button"
import { MOCK_TICKETS, Ticket, TicketPriority, TicketStatus } from "./tickets"

type QueueFilter = "routed" | "open" | "waiting" | "resolved" | "all"

const PRIORITY_LABELS: Record<TicketPriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
}

const PRIORITY_TONES: Record<TicketPriority, StatusDotTone> = {
  urgent: "danger",
  high: "warning",
  medium: "muted",
  low: "muted",
}

const STATUS_LABELS: Record<TicketStatus, string> = {
  new: "To take",
  open: "Open",
  waiting: "Waiting on customer",
  resolved: "Resolved",
}

const STATUS_TONES: Record<TicketStatus, StatusDotTone> = {
  new: "accent",
  open: "accent",
  waiting: "muted",
  resolved: "success",
}

/** Below this confidence the triage classification is flagged as shaky. */
const LOW_CONFIDENCE = 70

/** Rows shown before "See more" — the home page has to fit without scrolling. */
const COLLAPSED_ROWS = 4

const isRouted = (ticket: Ticket) => ticket.status === "new" && !!ticket.routingReason

const matchesFilter = (ticket: Ticket, filter: QueueFilter): boolean => {
  switch (filter) {
    case "all":
      return true
    case "routed":
      return isRouted(ticket)
    case "open":
      // A routed ticket is open work too — it just has not been accepted yet.
      return ticket.status === "open" || ticket.status === "new"
    default:
      return ticket.status === filter
  }
}

export const HomeQueue = () => {
  const [tickets, setTickets] = useState<Ticket[]>(MOCK_TICKETS)
  const [filter, setFilter] = useState<QueueFilter>("open")
  const [sorter, setSorter] = useState<TableSorter>("sla")
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined)
  const [expanded, setExpanded] = useState(false)

  const rows = useMemo(() => {
    const descending = sorter.startsWith("-")

    const compare = (a: Ticket, b: Ticket) => {
      // Tickets awaiting a decision stay pinned on top of whatever sort is
      // applied — that is the point of the queue.
      if (isRouted(a) !== isRouted(b)) {
        return isRouted(a) ? -1 : 1
      }
      const value = a.slaMinutes - b.slaMinutes
      return descending ? -value : value
    }

    return tickets.filter((ticket) => matchesFilter(ticket, filter)).sort(compare)
  }, [tickets, filter, sorter])

  const visibleRows = expanded ? rows : rows.slice(0, COLLAPSED_ROWS)

  const counts = useMemo(
    () => ({
      routed: tickets.filter((ticket) => isRouted(ticket)).length,
      open: tickets.filter((ticket) => matchesFilter(ticket, "open")).length,
      waiting: tickets.filter((ticket) => ticket.status === "waiting").length,
      resolved: tickets.filter((ticket) => ticket.status === "resolved").length,
      all: tickets.length,
    }),
    [tickets],
  )

  const changeFilter = (next: QueueFilter) => {
    setFilter(next)
    // Each view starts collapsed again: switching tab should not inherit the
    // height of the previous one.
    setExpanded(false)
  }

  // Accepting keeps the ticket in the queue: it stops being a decision and
  // becomes ordinary open work. Reassigning sends it back to triage.
  const acceptTicket = (id: number) => {
    setTickets((current) =>
      current.map((ticket) =>
        ticket.id === id ? { ...ticket, status: "open", routingReason: undefined } : ticket,
      ),
    )
  }

  const reassignTicket = (id: number) => {
    setTickets((current) => current.filter((ticket) => ticket.id !== id))
  }

  const columns: TableColumn<Ticket>[] = [
    {
      key: "id",
      header: "Ticket",
      accessor: (ticket) => (
        <span className="font-mono text-xs whitespace-nowrap">#{ticket.id}</span>
      ),
    },
    {
      key: "subject",
      header: "Subject",
      accessor: (ticket) => (
        <div className="flex min-w-[260px] flex-col gap-0.5">
          <span className="flex items-center gap-2 font-medium text-black dark:text-zinc-50">
            {isRouted(ticket) && <Chip tone="solid">New</Chip>}
            {ticket.subject}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {ticket.unreadMessages && (
              <span className="font-semibold text-blue-700 dark:text-blue-400">
                {ticket.unreadMessages} new messages ·{" "}
              </span>
            )}
            {[ticket.requester, ticket.account, ticket.accountTier]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>
      ),
    },
    {
      key: "category",
      header: "AI category",
      accessor: (ticket) =>
        ticket.category ? (
          <Chip
            tone={ticket.category.confidence < LOW_CONFIDENCE ? "warning" : "default"}
            meta={`${ticket.category.confidence}%`}
          >
            {ticket.category.label}
          </Chip>
        ) : (
          <span className="text-xs text-zinc-400 italic dark:text-zinc-600">Uncategorised</span>
        ),
    },
    {
      key: "priority",
      header: "Priority",
      accessor: (ticket) => (
        <StatusDot shape="square" tone={PRIORITY_TONES[ticket.priority]}>
          {PRIORITY_LABELS[ticket.priority]}
        </StatusDot>
      ),
    },
    {
      key: "sla",
      header: "SLA",
      sortable: true,
      accessor: (ticket) => <SlaIndicator minutes={ticket.slaMinutes} />,
    },
    {
      key: "status",
      header: "Status",
      accessor: (ticket) => (
        <StatusDot tone={STATUS_TONES[ticket.status]}>{STATUS_LABELS[ticket.status]}</StatusDot>
      ),
    },
    {
      key: "updated",
      header: "Updated",
      accessor: (ticket) => (
        <span className="text-xs whitespace-nowrap text-zinc-500 dark:text-zinc-400">
          {ticket.updatedLabel}
        </span>
      ),
    },
  ]

  return (
    <section
      aria-label="My queue"
      className="overflow-hidden rounded-lg border border-black/8 bg-white dark:border-white/[.145] dark:bg-white/[.03]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 px-3 dark:border-white/[.145]">
        <FilterTabs
          label="Filter the queue"
          value={filter}
          onChange={changeFilter}
          controls="queue-panel"
          items={[
            { value: "routed", label: "Routed to you", count: counts.routed },
            { value: "open", label: "Open", count: counts.open },
            { value: "waiting", label: "Waiting", count: counts.waiting },
            { value: "resolved", label: "Resolved", count: counts.resolved },
            { value: "all", label: "All", count: counts.all },
          ]}
        />
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          Routed first, then by SLA deadline
        </span>
      </div>

      <div
        id="queue-panel"
        role="tabpanel"
        aria-label="Queue"
        tabIndex={0}
        className="overflow-x-auto px-3"
      >
        <Table
          columns={columns}
          data={visibleRows}
          rowKey={(ticket) => ticket.id}
          sorter={sorter}
          onSortChange={setSorter}
          emptyMessage="No tickets in this view."
          selectedRowKey={selectedId}
          onRowClick={(ticket) => setSelectedId(ticket.id)}
          rowAppearance={(ticket) => ({
            tone: isRouted(ticket) ? "accent" : "default",
            marker:
              ticket.priority === "urgent"
                ? "urgent"
                : ticket.priority === "high"
                  ? "high"
                  : "none",
          })}
          rowDetail={(ticket) =>
            isRouted(ticket) ? (
              <div className="flex flex-wrap items-start gap-3 rounded border border-black/8 border-l-2 border-l-blue-600 bg-white p-2.5 dark:border-white/[.145] dark:border-l-blue-500 dark:bg-black">
                <div className="min-w-[240px] flex-1">
                  <span className="block text-[10px] font-semibold tracking-wider text-blue-700 uppercase dark:text-blue-400">
                    Routed to you by triage
                  </span>
                  <span className="text-xs text-zinc-600 dark:text-zinc-400">
                    {ticket.routingReason}
                  </span>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" onClick={() => acceptTicket(ticket.id)}>
                    Take it
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => reassignTicket(ticket.id)}>
                    Reassign
                  </Button>
                </div>
              </div>
            ) : null
          }
        />
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-black/8 px-3 py-2 text-xs text-zinc-500 dark:border-white/[.145] dark:text-zinc-400">
        <span>
          Showing {visibleRows.length} of {rows.length} in this view · {tickets.length} assigned
          tickets
        </span>
        {rows.length > COLLAPSED_ROWS && (
          <button
            type="button"
            onClick={() => setExpanded((current) => !current)}
            className="cursor-pointer rounded px-2 py-1 font-medium text-black transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:text-zinc-50 dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"
          >
            {expanded ? "See less" : `See more (${rows.length - COLLAPSED_ROWS})`}
          </button>
        )}
      </div>
    </section>
  )
}
