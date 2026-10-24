"use client"

import { useState, type DragEvent, type ReactNode } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { StatusKindBadge } from "@/app/_components/issue-fields/StatusKindBadge"
import type { IssueStatusKind } from "@/app/_lib/issues/types"

/** The drag data type a draggable `IssueCard` carries: the issue's id. */
export const ISSUE_DRAG_TYPE = "application/x-alveos-issue"

export type IssueBoardColumn = {
  id: string
  title: string
  kind: IssueStatusKind
  cards: { id: number, content: ReactNode }[]
}

type IssueBoardProps = {
  /** Labels the board for screen readers, e.g. "Support board". */
  label: string
  columns: IssueBoardColumn[]
  /** A card was dropped on a column; omit it for a read-only board. */
  onDropIssue?: (columnId: string, issueId: number) => void
}

const carriesIssue = (event: DragEvent) => event.dataTransfer.types.includes(ISSUE_DRAG_TYPE)

/**
 * Columns of issue cards side by side, scrolling sideways when they don't fit.
 * Each column header shows its card count and status kind; cards dragged with
 * `ISSUE_DRAG_TYPE` can be dropped on any column.
 */
export const IssueBoard = ({ label, columns, onDropIssue }: IssueBoardProps) => {
  const t = useTranslations("issueBoard")
  const format = useFormatter()
  const [dropTarget, setDropTarget] = useState<string | null>(null)

  return (
    // Given a bounded height (a flex parent with `min-h-0`), each column scrolls its own cards.
    <div
      role="region"
      aria-label={label}
      onDragEnd={() => setDropTarget(null)}
      className="flex min-h-0 flex-1 flex-col overflow-x-auto pb-1"
    >
      <div className="grid min-h-0 flex-1 auto-cols-[minmax(240px,1fr)] grid-flow-col grid-rows-[minmax(0,1fr)] items-start gap-3">
        {columns.map((column) => {
          const titleId = `issue-board-column-${column.id}`
          return (
            <section
              key={column.id}
              aria-labelledby={titleId}
              onDragOver={(event) => {
                if (!onDropIssue || !carriesIssue(event)) {
                  return
                }
                event.preventDefault()
                event.dataTransfer.dropEffect = "move"
                setDropTarget(column.id)
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setDropTarget(null)
                }
              }}
              onDrop={(event) => {
                event.preventDefault()
                setDropTarget(null)
                const issueId = Number(event.dataTransfer.getData(ISSUE_DRAG_TYPE))
                if (onDropIssue && Number.isInteger(issueId)) {
                  onDropIssue(column.id, issueId)
                }
              }}
              className={`flex max-h-full min-h-0 flex-col gap-2 rounded-xl bg-zinc-100 p-2.5 outline-2 -outline-offset-2 transition-colors dark:bg-white/[.04] ${
                dropTarget === column.id ? "outline-dashed outline-zinc-400 dark:outline-zinc-500" : "outline-transparent"
              }`}
            >
              <h3 id={titleId} className="flex shrink-0 items-center gap-2 px-1 pt-0.5 pb-1 text-sm font-semibold text-black dark:text-zinc-50">
                {column.title}
                <span className="font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400">
                  {format.number(column.cards.length)}
                </span>
                <span className="ml-auto">
                  <StatusKindBadge kind={column.kind} />
                </span>
              </h3>
              {column.cards.length === 0 ? (
                <p className="px-1 py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">{t("emptyColumn")}</p>
              ) : (
                // The side padding keeps the cards' focus ring and shadow clear of the scroll edge.
                // `relative` makes the list contain its absolutely positioned bits (e.g. `sr-only`
                // text): otherwise they escape its scroll and stretch the page below the board.
                <ul className="relative -mx-1 flex min-h-0 flex-col gap-2 overflow-y-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {column.cards.map((card) => (
                    <li key={card.id}>{card.content}</li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
