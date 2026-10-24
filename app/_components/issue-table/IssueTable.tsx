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
  kind: IssueStatusKind
  issues: BoardIssue[]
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
}

const COLUMNS = ["title", "type", "status", "priority", "assignee", "due", "sla", "project", "updated"] as const

const CELL_CLASSES = "px-4 py-2.5 whitespace-nowrap"

/**
 * Issues in a table, split into titled groups (e.g. one per status), with
 * optional row selection. Same look as `Table`; scrolls sideways on narrow screens.
 */
export const IssueTable = ({ id, label, groups, now, today, selection, emptyMessage }: IssueTableProps) => {
  const t = useTranslations("issueTable")
  const tPriority = useTranslations("issuePriority")
  const format = useFormatter()
  const visibleGroups = groups.filter((group) => group.issues.length > 0)
  const allIds = visibleGroups.flatMap((group) => group.issues.map((issue) => issue.id))

  if (allIds.length === 0) {
    return <p className="text-sm text-zinc-500">{emptyMessage ?? t("empty")}</p>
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
      return <span className="text-zinc-400 dark:text-zinc-500">—</span>
    }
    const dueDate = fromDateKey(issue.due)
    if (issue.due < today && issue.status.kind !== "done") {
      return (
        <span className="text-red-700 dark:text-red-400">
          {format.relativeTime(dueDate, { now: fromDateKey(today), unit: "day" })}
        </span>
      )
    }
    return format.dateTime(dueDate, { day: "numeric", month: "short" })
  }

  const columnCount = COLUMNS.length + (selection ? 1 : 0)

  return (
    <div className="overflow-x-auto rounded-xl border border-black/8 dark:border-white/[.145]">
      <table
        aria-label={label}
        className="w-full min-w-[960px] text-left text-sm [&>tbody:last-child>tr:last-child]:border-0"
      >
        <thead>
          <tr className="border-b border-black/8 text-zinc-500 dark:border-white/[.145]">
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
            {COLUMNS.map((column) => (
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
                  <StatusKindDot kind={group.kind} />
                  {group.title}
                  <span className="font-mono font-normal text-zinc-500 dark:text-zinc-400">
                    {format.number(group.issues.length)}
                  </span>
                </span>
              </th>
            </tr>

            {group.issues.map((issue) => {
              const selected = selection?.selectedIds.has(issue.id) ?? false
              return (
                <tr
                  key={issue.id}
                  className={`border-b border-black/8 text-zinc-600 transition-colors dark:border-white/[.145] dark:text-zinc-400 ${
                    selected ? "bg-blue-50/70 dark:bg-blue-950/20" : ""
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
                  <td className={`${CELL_CLASSES} text-black dark:text-zinc-50`}>{issue.title}</td>
                  <td className={CELL_CLASSES}>
                    <IssueTypeBadge color={issue.type.color}>{issue.type.name}</IssueTypeBadge>
                  </td>
                  <td className={CELL_CLASSES}>{issue.status.name}</td>
                  <td className={CELL_CLASSES}>
                    <span className="flex items-center gap-2">
                      <PriorityBar priority={issue.priority} size="sm" decorative />
                      <span className="first-letter:uppercase">{tPriority(`values.${issue.priority}`)}</span>
                    </span>
                  </td>
                  <td className={CELL_CLASSES}>
                    {issue.assignee ? (
                      <span className="flex items-center gap-2">
                        <Avatar name={issue.assignee.name} decorative />
                        {issue.assignee.name}
                      </span>
                    ) : (
                      <span className="text-zinc-400 dark:text-zinc-500">{t("unassigned")}</span>
                    )}
                  </td>
                  <td className={CELL_CLASSES}>{dueCell(issue)}</td>
                  <td className={CELL_CLASSES}>
                    {issue.sla ? <SlaLabel sla={issue.sla} now={now} /> : <span className="text-zinc-400 dark:text-zinc-500">—</span>}
                  </td>
                  <td className={CELL_CLASSES}>
                    {issue.project?.name ?? <span className="text-zinc-400 dark:text-zinc-500">—</span>}
                  </td>
                  <td className={CELL_CLASSES}>{format.relativeTime(new Date(issue.updatedAt), now)}</td>
                </tr>
              )
            })}
          </tbody>
        ))}
      </table>
    </div>
  )
}
