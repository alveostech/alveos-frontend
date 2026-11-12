import type { ReactNode } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import { PriorityBar } from "@/app/_components/issue-fields/PriorityBar"
import { SlaLabel } from "@/app/_components/issue-fields/SlaLabel"
import { StatusKindDot } from "@/app/_components/issue-fields/StatusKindBadge"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import type { BoardIssue, IssueStatusKind } from "@/app/_lib/issues/types"

export type IssueTableGroup = {
  id: string
  title: string
  /** Draws the kind's dot before the title, for a group of statuses or one kind; omit for e.g. a department. */
  kind?: IssueStatusKind
  issues: BoardIssue[]
  /** How many issues the group has in all, when `issues` is only the part loaded so far. */
  total?: number
  /** A row after the group's last issue: e.g. a scroll-to-load sentinel. */
  end?: ReactNode
}

type IssueTableSelection = {
  selectedIds: ReadonlySet<number>
  onChange: (selectedIds: ReadonlySet<number>) => void
}

type IssueTableProps = {
  /** Prefixes the checkboxes' ids. */
  id: string
  /** Labels the table for screen readers, e.g. "Support issues". */
  label: string
  groups: IssueTableGroup[]
  /** ms since the epoch, for SLA countdowns and "updated" times. */
  now: number
  /** YYYY-MM-DD key of the current day, to flag overdue issues. */
  today: string
  /** Adds a checkbox per row and "select all" in the header. */
  selection?: IssueTableSelection
  /** Shown when every group is empty. */
  emptyMessage?: string
  /** Adds a Department column after Status, for issues from several departments (e.g. a project's). */
  showDepartment?: boolean
  /** Off where every row would name the same project (e.g. a project's own list). */
  showProject?: boolean
  /** Opens an issue (e.g. in a drawer) on a click anywhere on its row, except its checkbox; the title is the keyboard's way in. */
  onOpenIssue?: (issueId: number) => void
}

type IssueTableColumn = "title" | "type" | "status" | "department" | "priority" | "assignee" | "due" | "sla" | "project" | "updated"

const CELL_CLASSES = "px-4 py-2.5 whitespace-nowrap"

/**
 * Issues in a table, split into titled groups (e.g. one per status), with
 * optional row selection. Same look as `Table`; scrolls sideways on narrow screens.
 */
export const IssueTable = ({
  id,
  label,
  groups,
  now,
  today,
  selection,
  emptyMessage,
  showDepartment = false,
  showProject = true,
  onOpenIssue,
}: IssueTableProps) => {
  const t = useTranslations("issueTable")
  const tRow = useTranslations("workItemRow")
  const tPriority = useTranslations("issuePriority")
  const format = useFormatter()
  const visibleGroups = groups.filter((group) => group.issues.length > 0)
  const allIds = visibleGroups.flatMap((group) => group.issues.map((issue) => issue.id))

  if (allIds.length === 0) {
    // Framed like the table it stands in for, so the page keeps its shape.
    return (
      <div data-panel="surface" className="rounded-xl border border-black/8 px-4 py-10 text-center dark:border-line dark:bg-surface">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{emptyMessage ?? t("empty")}</p>
      </div>
    )
  }

  const allSelected = !!selection && allIds.every((issueId) => selection.selectedIds.has(issueId))

  const toggle = (issueId: number, checked: boolean) => {
    if (!selection) {
      return
    }
    const next = new Set(selection.selectedIds)
    if (checked) {
      next.add(issueId)
    } else {
      next.delete(issueId)
    }
    selection.onChange(next)
  }

  const dueCell = (issue: BoardIssue) => {
    if (issue.due === null) {
      return <span className="text-zinc-500 dark:text-zinc-500">—</span>
    }
    const dueDate = fromDateKey(issue.due)
    if (issue.due < today && issue.status.kind !== "DONE") {
      return (
        <span className="text-red-700 dark:text-red-400">
          {format.relativeTime(dueDate, { now: fromDateKey(today), unit: "day" })}
        </span>
      )
    }
    return format.dateTime(dueDate, { day: "numeric", month: "short" })
  }

  const none = <span className="text-zinc-500 dark:text-zinc-500">—</span>

  const columns: IssueTableColumn[] = [
    "title",
    "type",
    "status",
    ...(showDepartment ? (["department"] as const) : []),
    "priority",
    "assignee",
    "due",
    "sla",
    ...(showProject ? (["project"] as const) : []),
    "updated",
  ]

  const cell = (column: IssueTableColumn, issue: BoardIssue) => {
    switch (column) {
      case "title":
        return (
          <>
            {onOpenIssue ? (
              // Without its own handler: the click bubbles up to the row's.
              <button
                type="button"
                className="cursor-pointer rounded-sm text-left text-black hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
              >
                {issue.title}
              </button>
            ) : (
              <span className="text-black dark:text-zinc-50">{issue.title}</span>
            )}
            {issue.sharedWithMe && <span className="ml-2 text-xs text-zinc-500 dark:text-zinc-400">{tRow("sharedWithYou")}</span>}
          </>
        )
      case "type":
        return <IssueTypeBadge color={issue.type.color}>{issue.type.name}</IssueTypeBadge>
      case "status":
        return issue.status.name
      case "department":
        return issue.department.name
      case "priority":
        return (
          <span className="flex items-center gap-2">
            <PriorityBar priority={issue.priority} size="sm" decorative />
            <span className="first-letter:uppercase">{tPriority(`values.${issue.priority}`)}</span>
          </span>
        )
      case "assignee":
        return issue.assignee ? (
          <span className="flex items-center gap-2">
            <Avatar name={issue.assignee.name} decorative />
            {issue.assignee.name}
          </span>
        ) : (
          <span className="text-zinc-500 dark:text-zinc-500">{t("unassigned")}</span>
        )
      case "due":
        return dueCell(issue)
      case "sla":
        return issue.sla ? <SlaLabel sla={issue.sla} now={now} /> : none
      case "project":
        return issue.project?.name ?? none
      case "updated":
        return format.relativeTime(new Date(issue.updatedAt), now)
    }
  }

  const columnCount = columns.length + (selection ? 1 : 0)

  return (
    // The wrapper is the scroll container on both axes, so the header can stick to its top.
    <div data-panel="surface" className="min-h-0 overflow-auto rounded-xl border border-black/8 dark:border-white/[.145]">
      <table
        aria-label={label}
        className="w-full min-w-[960px] text-left text-sm [&>tbody:last-child>tr:last-child]:border-0"
      >
        {/* A collapsed border would scroll away with the rows: the line under the header is an inset shadow. */}
        <thead className="sticky top-0 z-10 bg-zinc-50 dark:bg-black">
          <tr className="text-zinc-500 [&>th]:shadow-[inset_0_-1px_0_rgb(0_0_0/0.08)] dark:[&>th]:shadow-[inset_0_-1px_0_rgb(255_255_255/0.145)]">
            {selection && (
              <th className="w-10 px-4 py-2.5">
                <Checkbox
                  id={`${id}-select-all`}
                  aria-label={t("selectAll")}
                  checked={allSelected}
                  onChange={(event) => selection.onChange(new Set(event.target.checked ? allIds : []))}
                />
              </th>
            )}
            {columns.map((column) => (
              <th key={column} className={`${CELL_CLASSES} font-medium`}>
                {t(`columns.${column}`)}
              </th>
            ))}
          </tr>
        </thead>

        {visibleGroups.map((group) => (
          <tbody key={group.id}>
            <tr className="border-b border-black/8 bg-zinc-50 dark:border-white/[.145] dark:bg-white/[.03]">
              <th colSpan={columnCount} scope="colgroup" className="px-4 py-2 text-xs font-semibold text-black dark:text-zinc-50">
                <span className="flex items-center gap-2">
                  {group.kind && <StatusKindDot kind={group.kind} />}
                  {group.title}
                  <span className="font-mono font-normal text-zinc-500 dark:text-zinc-400">
                    {format.number(group.total ?? group.issues.length)}
                  </span>
                </span>
              </th>
            </tr>

            {group.issues.map((issue) => {
              const selected = selection?.selectedIds.has(issue.id) ?? false
              return (
                <tr
                  key={issue.id}
                  onClick={
                    onOpenIssue &&
                    ((event) => {
                      // Ticking the row's checkbox selects it rather than opening it.
                      if (!(event.target as HTMLElement).closest("label, input")) {
                        onOpenIssue(issue.id)
                      }
                    })
                  }
                  className={`border-b border-black/8 text-zinc-600 transition-colors dark:border-white/[.145] dark:text-zinc-400 ${onOpenIssue ? "cursor-pointer" : ""} ${
                    selected ? "bg-blue-50/70 dark:bg-blue-950/20" : onOpenIssue ? "hover:bg-black/[.02] dark:hover:bg-white/[.03]" : ""
                  }`}
                >
                  {selection && (
                    <td className="px-4 py-2.5">
                      <Checkbox
                        id={`${id}-select-${issue.id}`}
                        aria-label={t("selectRow", { title: issue.title })}
                        checked={selected}
                        onChange={(event) => toggle(issue.id, event.target.checked)}
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={column} className={CELL_CLASSES}>
                      {cell(column, issue)}
                    </td>
                  ))}
                </tr>
              )
            })}
            {group.end && (
              <tr aria-hidden="true">
                <td colSpan={columnCount}>{group.end}</td>
              </tr>
            )}
          </tbody>
        ))}
      </table>
    </div>
  )
}
