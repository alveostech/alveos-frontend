"use client"

import type { DragEvent, KeyboardEvent, ReactNode } from "react"
import { Eye, ListChecks } from "lucide-react"
import { useTranslations } from "next-intl"
import { AvatarStack } from "@/app/_components/avatar/Avatar"
import type { Issue, IssueLabel } from "@/app/_lib/issues/types"
import { IssueFacts, IssueStateIcon, LabelChip } from "./IssueFields"
import { StarButton } from "./StarButton"

/** dataTransfer type carrying a dragged issue's id — boards accept only this. */
export const ISSUE_DRAG_TYPE = "application/x-alveos-issue"

type IssueCardProps = {
  issue: Issue
  labels: IssueLabel[]
  /** Epoch ms, to tell overdue issues apart. */
  now: number
  starred: boolean
  onToggleStar: () => void
  onOpen: () => void
  /** Teammates looking at this issue right now. */
  viewers?: string[]
  /** A last line of context, e.g. status and last update. */
  footer?: ReactNode
  selected?: boolean
  draggable?: boolean
  /** Extra content under the card, e.g. accept / reassign actions. */
  children?: ReactNode
}

const MARKER_CLASSES: Record<string, string> = {
  urgent: "shadow-[inset_3px_0_0_var(--color-red-500)]",
  high: "shadow-[inset_3px_0_0_var(--color-amber-500)]",
}

export const IssueCard = ({
  issue,
  labels,
  now,
  starred,
  onToggleStar,
  onOpen,
  viewers = [],
  footer,
  selected = false,
  draggable = false,
  children,
}: IssueCardProps) => {
  const t = useTranslations("issueCard")
  const doneTasks = issue.tasks.filter((task) => task.done).length
  const marker = issue.state === "open" && issue.priority ? MARKER_CLASSES[issue.priority] ?? "" : ""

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
      className={`group flex w-full shrink-0 cursor-pointer flex-col gap-1.5 rounded-lg border bg-white px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:bg-zinc-950 dark:focus-visible:outline-zinc-50 ${
        selected
          ? "border-black/40 bg-zinc-50 dark:border-white/40 dark:bg-white/5"
          : "border-black/8 hover:border-black/20 dark:border-white/[.145] dark:hover:border-white/30"
      } ${marker}`}
    >
      <span className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
        <IssueStateIcon state={issue.state} />
        <span className="font-mono">#{issue.id}</span>
        <StarButton starred={starred} onToggle={onToggleStar} subtle />
        {viewers.length > 0 && (
          <span className="text-sky-500" title={t("viewing", { names: viewers.join(", ") })}>
            <Eye size={13} aria-label={t("viewing", { names: viewers.join(", ") })} role="img" />
          </span>
        )}
        <span className="ml-auto">
          <AvatarStack names={issue.assignees} />
        </span>
      </span>

      <span
        className={`text-sm leading-snug font-medium ${
          issue.state === "open" ? "text-black dark:text-zinc-50" : "text-zinc-500 dark:text-zinc-400"
        }`}
      >
        {issue.title}
      </span>

      <IssueFacts issue={issue} now={now} />

      {(issue.labels.length > 0 || issue.tasks.length > 0) && (
        <span className="flex flex-wrap items-center gap-1">
          {issue.labels.map((label) => (
            <LabelChip key={label} name={label} labels={labels} />
          ))}
          {issue.tasks.length > 0 && (
            <span
              className="inline-flex items-center gap-1 text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400"
              title={t("checklist")}
            >
              <ListChecks size={12} aria-hidden="true" />
              {t("checklistProgress", { done: doneTasks, total: issue.tasks.length })}
            </span>
          )}
        </span>
      )}

      {footer && (
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          {footer}
        </span>
      )}

      {children}
    </div>
  )
}
