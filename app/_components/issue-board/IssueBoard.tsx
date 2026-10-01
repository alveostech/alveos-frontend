"use client"

import { useState, type DragEvent, type ReactNode } from "react"
import { Plus, X, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Input } from "@/app/_components/input/Input"
import { ISSUE_DRAG_TYPE } from "@/app/_components/issue-card/IssueCard"

const COLUMN_DRAG_TYPE = "application/x-alveos-board-column"

export type IssueBoardColumn = {
  id: string
  title: string
  description?: string
  /** Colour of the dot before the title, e.g. `bg-amber-500`. Ignored when `icon` is set. */
  dotClassName?: string
  icon?: LucideIcon
  count: number
  /** Open estimated hours, shown next to the count. */
  hours?: number
  /** Whether an issue dragged from another column can be dropped here. */
  acceptsDrop?: boolean
  /** Shows a "+" that opens a quick-add field at the bottom of the column. */
  canQuickAdd?: boolean
  /** Shows a "×" that removes the column from the board. */
  canHide?: boolean
  /** Right-aligned in the header, e.g. a "View all" link. */
  headerAction?: ReactNode
  emptyMessage: string
  /** The cards. */
  children: ReactNode
}

type IssueBoardProps = {
  columns: IssueBoardColumn[]
  /** Accessible name of the board. */
  label: string
  onDropIssue?: (columnId: string, issueId: number) => void
  onQuickAdd?: (columnId: string, title: string) => void
  onHideColumn?: (columnId: string) => void
  /** When set, column headers can be dragged to reorder the columns. */
  onReorderColumns?: (columnIds: string[]) => void
  /**
   * Stretches the columns down to the bottom of the viewport; each column then
   * scrolls on its own. Needs an ancestor that sets `--board-top` (see `useDocumentTop`).
   */
  fillHeight?: boolean
}

/**
 * Issue columns side by side (stacked on small screens). Cards dragged
 * between columns call `onDropIssue`; the page decides what that means —
 * a new status, a priority, a favourite.
 */
export const IssueBoard = ({
  columns,
  label,
  onDropIssue,
  onQuickAdd,
  onHideColumn,
  onReorderColumns,
  fillHeight = false,
}: IssueBoardProps) => {
  const t = useTranslations("issueBoard")
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  const [draggedColumn, setDraggedColumn] = useState<string | null>(null)
  const [insertBefore, setInsertBefore] = useState<string | null>(null)
  const [quickAddFor, setQuickAddFor] = useState<string | null>(null)
  const [quickTitle, setQuickTitle] = useState("")

  const handleColumnDragOver = (event: DragEvent<HTMLElement>, column: IssueBoardColumn) => {
    const types = event.dataTransfer.types
    if (draggedColumn && types.includes(COLUMN_DRAG_TYPE)) {
      event.preventDefault()
      const rect = event.currentTarget.getBoundingClientRect()
      const before = event.clientX < rect.left + rect.width / 2
      const index = columns.findIndex((item) => item.id === column.id)
      setInsertBefore(before ? column.id : (columns[index + 1]?.id ?? "__end"))
      return
    }
    if (column.acceptsDrop && types.includes(ISSUE_DRAG_TYPE)) {
      event.preventDefault()
      event.dataTransfer.dropEffect = "move"
      setDropTarget(column.id)
    }
  }

  const handleColumnDrop = (event: DragEvent<HTMLElement>, column: IssueBoardColumn) => {
    event.preventDefault()
    if (draggedColumn && insertBefore) {
      const ids = columns.map((item) => item.id).filter((id) => id !== draggedColumn)
      const index = insertBefore === "__end" ? ids.length : ids.indexOf(insertBefore)
      ids.splice(index < 0 ? ids.length : index, 0, draggedColumn)
      onReorderColumns?.(ids)
    } else {
      const issueId = Number(event.dataTransfer.getData(ISSUE_DRAG_TYPE))
      if (column.acceptsDrop && issueId) {
        onDropIssue?.(column.id, issueId)
      }
    }
    setDropTarget(null)
    setDraggedColumn(null)
    setInsertBefore(null)
  }

  const submitQuickAdd = (columnId: string) => {
    const title = quickTitle.trim()
    if (title) {
      onQuickAdd?.(columnId, title)
      setQuickTitle("")
    }
  }

  return (
    <div
      role="region"
      aria-label={label}
      className="relative flex flex-col gap-3 md:flex-row md:overflow-x-auto md:pb-2"
      onDragEnd={() => {
        setDropTarget(null)
        setDraggedColumn(null)
        setInsertBefore(null)
      }}
    >
      {columns.map((column) => {
        const Icon = column.icon
        const reorderable = !!onReorderColumns && columns.length > 1
        return (
          <section
            key={column.id}
            aria-label={column.title}
            onDragOver={(event) => handleColumnDragOver(event, column)}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setDropTarget((current) => (current === column.id ? null : current))
              }
            }}
            onDrop={(event) => handleColumnDrop(event, column)}
            className={`flex min-w-0 flex-col rounded-xl border bg-zinc-100/60 transition-[border-color,box-shadow,opacity] md:w-90 md:shrink-0 dark:bg-white/[.03] ${
              fillHeight ? "md:h-[calc(100dvh-var(--board-top)-2rem)]" : ""
            } ${
              dropTarget === column.id
                ? "border-black/40 shadow-[0_0_0_3px_rgb(0_0_0/0.06)] dark:border-white/40"
                : "border-black/8 dark:border-white/[.145]"
            } ${draggedColumn === column.id ? "opacity-40" : ""} ${
              insertBefore === column.id ? "shadow-[-5px_0_0_-1px_var(--color-zinc-900)] dark:shadow-[-5px_0_0_-1px_var(--color-zinc-100)]" : ""
            } ${
              insertBefore === "__end" && column === columns[columns.length - 1]
                ? "shadow-[5px_0_0_-1px_var(--color-zinc-900)] dark:shadow-[5px_0_0_-1px_var(--color-zinc-100)]"
                : ""
            }`}
          >
            <header
              draggable={reorderable}
              onDragStart={
                reorderable
                  ? (event) => {
                      event.dataTransfer.effectAllowed = "move"
                      event.dataTransfer.setData(COLUMN_DRAG_TYPE, column.id)
                      setDraggedColumn(column.id)
                    }
                  : undefined
              }
              title={reorderable ? t("dragColumn") : undefined}
              className={`border-b border-black/8 px-3 pt-2.5 pb-2 dark:border-white/[.145] ${reorderable ? "cursor-grab active:cursor-grabbing" : ""}`}
            >
              <div className="flex min-h-7 items-center gap-2">
                {Icon ? (
                  <Icon size={15} className="shrink-0 text-zinc-500" aria-hidden="true" />
                ) : (
                  <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${column.dotClassName ?? "bg-zinc-400"}`} />
                )}
                <h2 className="truncate text-sm font-semibold text-black dark:text-zinc-50">{column.title}</h2>
                <span className="rounded-full border border-black/8 px-1.5 text-[11px] text-zinc-500 tabular-nums dark:border-white/[.145] dark:text-zinc-400">
                  {column.count}
                </span>
                {column.hours !== undefined && (
                  <span className="text-[11px] whitespace-nowrap text-zinc-500 tabular-nums dark:text-zinc-400" title={t("openHours")}>
                    {t("hours", { hours: column.hours })}
                  </span>
                )}
                <span className="ml-auto flex items-center">
                  {column.headerAction}
                  {column.canQuickAdd && onQuickAdd && (
                    <Button
                      variant="ghost"
                      size="sm"
                      square
                      icon={Plus}
                      aria-label={t("addTo", { column: column.title })}
                      title={t("addTo", { column: column.title })}
                      onClick={() => {
                        setQuickAddFor(column.id)
                        setQuickTitle("")
                      }}
                      className="size-7!"
                    />
                  )}
                  {column.canHide && onHideColumn && (
                    <Button
                      variant="ghost"
                      size="sm"
                      square
                      icon={X}
                      aria-label={t("hideColumn", { column: column.title })}
                      title={t("hideColumn", { column: column.title })}
                      onClick={() => onHideColumn(column.id)}
                      className="size-7!"
                    />
                  )}
                </span>
              </div>
              {column.description && (
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{column.description}</p>
              )}
            </header>

            <div
              className={`relative flex flex-col gap-2 p-2 md:overflow-y-auto ${
                fillHeight ? "md:min-h-0 md:flex-1" : "md:max-h-[calc(100dvh-19rem)] md:min-h-24"
              }`}
            >
              {column.count > 0 ? (
                column.children
              ) : (
                <p className="rounded-lg border border-dashed border-black/15 px-2 py-4 text-center text-xs text-zinc-500 dark:border-white/20 dark:text-zinc-400">
                  {column.emptyMessage}
                </p>
              )}
            </div>

            {quickAddFor === column.id && (
              <div className="px-2 pb-2">
                <Input
                  id={`quick-add-${column.id}`}
                  size="sm"
                  autoFocus
                  aria-label={t("addTo", { column: column.title })}
                  placeholder={t("quickAddPlaceholder")}
                  value={quickTitle}
                  onChange={(event) => setQuickTitle(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault()
                      submitQuickAdd(column.id)
                    }
                    if (event.key === "Escape") {
                      event.stopPropagation()
                      setQuickAddFor(null)
                    }
                  }}
                  onBlur={() => {
                    if (!quickTitle.trim()) {
                      setQuickAddFor(null)
                    }
                  }}
                />
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
