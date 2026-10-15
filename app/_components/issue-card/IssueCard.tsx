"use client"

import type { DragEvent, KeyboardEvent, ReactNode } from "react"
import { Bug, CircleHelp, Clock, Eye, LifeBuoy, ListChecks, Puzzle, Timer, Wrench, type LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { parseDay, startOfDay } from "@/app/_lib/issues/query"
import type { Issue, TicketType } from "@/app/_lib/issues/types"
import { PRIORITY_COLOR_VARS, PRIORITY_DOT_CLASSES } from "./IssueFields"

/** dataTransfer type carrying a dragged issue's id — boards accept only this. */
export const ISSUE_DRAG_TYPE = "application/x-alveos-issue"

const DAY_MS = 24 * 60 * 60 * 1000

type IssueCardProps = {
  issue: Issue
  /** Epoch ms, to tell how far the due date is. */
  now: number
  onOpen: () => void
  /** Teammates looking at this issue right now. */
  viewers?: string[]
  /** Left side of the last line: status and one more piece of context. */
  footer?: ReactNode
  selected?: boolean
  draggable?: boolean
  /** Extra content under the footer, e.g. accept / reassign actions. */
  children?: ReactNode
}

const TYPE_ICONS: Record<TicketType, LucideIcon> = {
  incident: Bug,
  service_request: LifeBuoy,
  question: CircleHelp,
  change: Wrench,
  problem: Puzzle,
}

const CHIP_CLASSES =
  "inline-flex h-5 items-center gap-1 rounded border border-zinc-200 px-1.5 text-[11px] whitespace-nowrap text-zinc-700 dark:border-[#2a2a31] dark:text-[#d4d4d8]"

/** Always neutral grey: being late is told by the words, not by an alarm colour. */
const DueLabel = ({ due, now }: { due: string, now: number }) => {
  const t = useTranslations("issueCard")
  const format = useFormatter()
  const date = parseDay(due)
  const days = Math.round((date - startOfDay(now)) / DAY_MS)
  const text =
    days < 0
      ? t("dueOverdue", { count: -days })
      : days === 0
        ? t("dueToday")
        : days === 1
          ? t("dueTomorrow")
          : t("dueOn", { date: format.dateTime(date, { day: "numeric", month: "short" }) })
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-zinc-500 dark:text-[#a1a1aa]"
      title={t("dueTitle")}
    >
      <Clock size={12} strokeWidth={2} aria-hidden="true" />
      {text}
    </span>
  )
}

export const IssueCard = ({
  issue,
  now,
  onOpen,
  viewers = [],
  footer,
  selected = false,
  draggable = false,
  children,
}: IssueCardProps) => {
  const t = useTranslations("issueCard")
  const tPriority = useTranslations("issueFields.priority")
  const tType = useTranslations("ticket.type")
  const TypeIcon = TYPE_ICONS[issue.ticket.type]
  const open = issue.state === "open"
  const doneTasks = issue.tasks.filter((task) => task.done).length
  const hasTime = !!issue.effort || !!issue.spent
  const progress = issue.effort ? Math.min(100, ((issue.spent ?? 0) / issue.effort) * 100) : 0
  const due = open ? issue.due : null
  const viewing = t("viewing", { names: viewers.join(", ") })

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) {
      return
    }
    event.preventDefault()
    onOpen()
  }

  const handleDragStart = (event: DragEvent<HTMLDivElement>) => {
    event.dataTransfer.effectAllowed = "move"
    event.dataTransfer.setData(ISSUE_DRAG_TYPE, String(issue.id))
  }

  return (
    <div
      role="button"
      tabIndex={0}
      data-issue-card={issue.id}
      aria-current={selected ? "true" : undefined}
      draggable={draggable}
      onDragStart={draggable ? handleDragStart : undefined}
      onClick={onOpen}
      onKeyDown={handleKeyDown}
      style={issue.priority ? { borderLeftColor: PRIORITY_COLOR_VARS[issue.priority] } : undefined}
      className={`group flex w-full shrink-0 cursor-pointer flex-col overflow-hidden rounded-lg border border-l-4 text-left font-sans transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:focus-visible:outline-zinc-50 ${
        selected
          ? "border-zinc-400 bg-zinc-50 dark:border-zinc-500 dark:bg-[#1a1a1e]"
          : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-[#26262c] dark:bg-[#141417] dark:hover:border-[#3a3a42]"
      }`}
    >
      <div className="flex flex-col gap-1.5 px-3 py-2.5">
        <div className="flex h-5 items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-[#9d9da6]">
            <TypeIcon size={13} strokeWidth={2} aria-label={tType(issue.ticket.type)} role="img" />
            <span className="font-mono">#{issue.id}</span>
          </span>
          {viewers.length > 0 && (
            <span className="inline-flex items-center gap-1.5" title={viewing}>
              <Eye size={13} strokeWidth={2} className="text-zinc-400 dark:text-[#8b8b95]" aria-hidden="true" />
              <span className="sr-only">{viewing}</span>
              <span className="flex -space-x-[5px]">
                {viewers.map((name) => (
                  <Avatar key={name} name={name} size="sm" ring="card" />
                ))}
              </span>
            </span>
          )}
        </div>

        <span
          className={`line-clamp-2 h-[2lh] text-sm leading-snug font-medium ${
            open ? "text-zinc-900 dark:text-[#f4f4f5]" : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          {issue.title}
        </span>

        {/* Every row is always there, at a fixed height, so all cards are the same size. */}
        <div className="flex h-5 items-center gap-1.5 overflow-hidden">
          {issue.priority && (
            <span className={CHIP_CLASSES}>
              <span aria-hidden="true" className={`size-2 rounded-[2px] ${PRIORITY_DOT_CLASSES[issue.priority]}`} />
              {tPriority(issue.priority)}
            </span>
          )}
          {hasTime && (
            <span className={CHIP_CLASSES} title={t("timeTitle")}>
              <Timer size={12} strokeWidth={2} aria-hidden="true" />
              <span className="font-mono tabular-nums">
                {t("time", { spent: issue.spent ?? 0, estimate: issue.effort ?? "?" })}
              </span>
              {!!issue.effort && (
                <span aria-hidden="true" className="h-1 w-8 overflow-hidden rounded-full bg-zinc-200 dark:bg-[#2a2a31]">
                  <span className="block h-full rounded-full bg-zinc-500 dark:bg-[#a1a1aa]" style={{ width: `${progress}%` }} />
                </span>
              )}
            </span>
          )}
          {issue.tasks.length > 0 && (
            <span className={CHIP_CLASSES} title={t("checklist")}>
              <ListChecks size={12} strokeWidth={2} aria-hidden="true" />
              <span className="font-mono tabular-nums">
                {t("checklistProgress", { done: doneTasks, total: issue.tasks.length })}
              </span>
            </span>
          )}
        </div>

        <div className="flex h-5 items-center gap-1.5 text-xs text-zinc-500 dark:text-[#8b8b95]">
          {issue.assignees.length > 0 ? (
            <>
              <span>{t("assigned")}</span>
              <span className="flex gap-1">
                {issue.assignees.map((name) => (
                  <Avatar key={name} name={name} size="sm" ring="none" />
                ))}
              </span>
            </>
          ) : (
            <span>{t("unassigned")}</span>
          )}
        </div>
      </div>

      <div className="flex h-8 min-w-0 items-center gap-3 border-t border-zinc-100 px-3 text-xs text-zinc-500 dark:border-[#222227] dark:text-[#8b8b95]">
        <span className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">{footer}</span>
        {due && <DueLabel due={due} now={now} />}
      </div>

      {children && (
        <div className="mx-3 border-t border-zinc-100 py-2 dark:border-[#222227]">{children}</div>
      )}
    </div>
  )
}
