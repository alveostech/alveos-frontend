"use client"

import { CircleCheck, CircleDot, CircleSlash, type LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { StatusDot, type StatusDotTone } from "@/app/_components/status-dot/StatusDot"
import { dueMatches, parseDay } from "@/app/_lib/issues/query"
import type {
  Issue,
  IssueLabel,
  IssuePriority,
  IssueState,
  IssueStatus,
  LabelColor,
} from "@/app/_lib/issues/types"

/*
 * The small building blocks every issue surface shares — card, table,
 * detail — so a status or a priority looks the same everywhere.
 */

export const STATUS_TONES: Record<IssueStatus, StatusDotTone> = {
  todo: "neutral",
  progress: "warning",
  review: "accent",
  done: "success",
}

/** Solid dot colour, for column headers and charts. */
export const STATUS_DOT_CLASSES: Record<IssueStatus, string> = {
  todo: "bg-zinc-500",
  progress: "bg-amber-500",
  review: "bg-blue-600 dark:bg-blue-400",
  done: "bg-emerald-600 dark:bg-emerald-400",
}

/** Solid priority colour (tokens in `globals.css`), for dots, chips and column headers. */
export const PRIORITY_DOT_CLASSES: Record<IssuePriority, string> = {
  urgent: "bg-priority-urgent",
  high: "bg-priority-high",
  medium: "bg-priority-medium",
  low: "bg-priority-low",
}

/** The same colour as a CSS value, for borders set inline. */
export const PRIORITY_COLOR_VARS: Record<IssuePriority, string> = {
  urgent: "var(--priority-urgent)",
  high: "var(--priority-high)",
  medium: "var(--priority-medium)",
  low: "var(--priority-low)",
}

const PRIORITY_TEXT_CLASSES: Record<IssuePriority, string> = {
  urgent: "text-orange-700 dark:text-orange-400",
  high: "text-yellow-700 dark:text-yellow-400",
  medium: "text-blue-700 dark:text-blue-400",
  low: "text-zinc-600 dark:text-zinc-400",
}

const LABEL_COLOR_CLASSES: Record<LabelColor, string> = {
  red: "border-red-300 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300",
  orange: "border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-300",
  yellow: "border-yellow-300 bg-yellow-50 text-yellow-800 dark:border-yellow-900/60 dark:bg-yellow-950/30 dark:text-yellow-300",
  green: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300",
  teal: "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-900/60 dark:bg-teal-950/30 dark:text-teal-300",
  blue: "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300",
  purple: "border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-900/60 dark:bg-violet-950/30 dark:text-violet-300",
  pink: "border-pink-300 bg-pink-50 text-pink-800 dark:border-pink-900/60 dark:bg-pink-950/30 dark:text-pink-300",
  grey: "border-zinc-300 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-white/[.04] dark:text-zinc-300",
}

const STATE_ICONS: Record<IssueState, { icon: LucideIcon, className: string }> = {
  open: { icon: CircleDot, className: "text-emerald-600 dark:text-emerald-400" },
  closed: { icon: CircleCheck, className: "text-violet-600 dark:text-violet-400" },
  not_planned: { icon: CircleSlash, className: "text-zinc-400 dark:text-zinc-500" },
}

export const IssueStateIcon = ({ state, size = 14 }: { state: IssueState, size?: number }) => {
  const t = useTranslations("issueFields.state")
  const { icon: Icon, className } = STATE_ICONS[state]
  return <Icon size={size} className={`shrink-0 ${className}`} aria-label={t(state)} role="img" />
}

export const StatusBadge = ({ status }: { status: IssueStatus }) => {
  const t = useTranslations("issueFields.status")
  return <StatusDot tone={STATUS_TONES[status]}>{t(status)}</StatusDot>
}

export const PriorityBadge = ({ priority }: { priority: IssuePriority }) => {
  const t = useTranslations("issueFields.priority")
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${PRIORITY_TEXT_CLASSES[priority]}`}
    >
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-[2px] ${PRIORITY_DOT_CLASSES[priority]}`} />
      {t(priority)}
    </span>
  )
}

/** A dashed placeholder for a fact that isn't set yet — so every card lists the same facts. */
const EmptyFact = ({ children }: { children: string }) => (
  <span className="inline-flex items-center rounded border border-dashed border-black/15 px-1.5 text-[11px] leading-[18px] whitespace-nowrap text-zinc-400 dark:border-white/20 dark:text-zinc-500">
    {children}
  </span>
)

const FACT_CLASSES =
  "inline-flex items-center rounded border px-1.5 text-[11px] leading-[18px] whitespace-nowrap tabular-nums"
const FACT_TONE_CLASSES = {
  default: "border-black/8 text-zinc-600 dark:border-white/[.145] dark:text-zinc-400",
  danger: "border-red-300 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400",
}

export const LabelChip = ({ name, labels }: { name: string, labels: IssueLabel[] }) => {
  const color =
    labels.find((label) => label.name.toLowerCase() === name.toLowerCase())?.color ?? "grey"
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 text-[11px] leading-[18px] font-medium whitespace-nowrap ${LABEL_COLOR_CLASSES[color]}`}
    >
      {name}
    </span>
  )
}

export const DueChip = ({
  issue,
  now,
  showEmpty = true,
}: {
  issue: Pick<Issue, "due" | "state">
  now: number
  showEmpty?: boolean
}) => {
  const t = useTranslations("issueFields.due")
  const format = useFormatter()
  if (!issue.due) {
    return showEmpty ? <EmptyFact>{t("none")}</EmptyFact> : null
  }
  const date = format.dateTime(parseDay(issue.due), { day: "numeric", month: "short" })
  const late = issue.state === "open" && dueMatches(issue.due, "overdue", now)
  return (
    <span className={`${FACT_CLASSES} ${FACT_TONE_CLASSES[late ? "danger" : "default"]}`} title={t("title")}>
      {late ? t("overdue", { date }) : t("dueOn", { date })}
    </span>
  )
}

export const HoursChip = ({ issue }: { issue: Pick<Issue, "effort" | "spent"> }) => {
  const t = useTranslations("issueFields.hours")
  if (!issue.effort && !issue.spent) {
    return <EmptyFact>{t("none")}</EmptyFact>
  }
  const over = !!issue.effort && !!issue.spent && issue.spent > issue.effort
  return (
    <span
      className={`${FACT_CLASSES} ${FACT_TONE_CLASSES[over ? "danger" : "default"]}`}
      title={issue.spent ? t("spentTitle") : t("estimateTitle")}
    >
      {issue.spent
        ? t("spentOf", { spent: issue.spent, estimate: issue.effort ?? "?" })
        : t("estimate", { estimate: issue.effort ?? 0 })}
    </span>
  )
}

/** The three facts every card shows, in the same order: priority · due date · hours. */
export const IssueFacts = ({ issue, now }: { issue: Issue, now: number }) => {
  const t = useTranslations("issueFields")
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {issue.priority ? <PriorityBadge priority={issue.priority} /> : <EmptyFact>{t("noPriority")}</EmptyFact>}
      <DueChip issue={issue} now={now} />
      <HoursChip issue={issue} />
    </span>
  )
}
