"use client"

import { useState, type DragEvent, type ReactNode } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { CornerRemoveButton } from "@/app/_components/corner-remove-button/CornerRemoveButton"
import { Modal } from "@/app/_components/dialog/Modal"
import { isTypingTarget } from "@/app/_lib/shortcuts/is-typing"
import { StatusKindBadge } from "@/app/_components/issue-fields/StatusKindBadge"
import type { IssueStatusKind } from "@/app/_lib/issues/types"

/** The drag data type a draggable `IssueCard` carries: the issue's id. */
export const ISSUE_DRAG_TYPE = "application/x-alveos-issue"

export type IssueBoardColumn = {
  id: string
  title: string
  /** The status's kind, as a badge in the header; omit where the title already is a kind. */
  kind?: IssueStatusKind
  cards: { id: number, content: ReactNode }[]
  /** How many cards the column has in all, when `cards` is only the part loaded so far. */
  total?: number
  /** After the last card, inside the column's scroll: e.g. a scroll-to-load sentinel. */
  end?: ReactNode
}

type IssueBoardProps = {
  /** Labels the board for screen readers, e.g. "Support board". */
  label: string
  columns: IssueBoardColumn[]
  /**
   * A card was dropped on a column — its own one too, to reorder it. `index` is
   * where it lands among that column's cards, not counting the dropped card.
   * Omit it for a read-only board.
   */
  onDropIssue?: (columnId: string, issueId: number, index: number) => void
  /** Adds a close button on each column's corner; not while only one column is left. */
  onHideColumn?: (column: IssueBoardColumn) => void
}

const carriesIssue = (event: DragEvent) => event.dataTransfer.types.includes(ISSUE_DRAG_TYPE)

// Where a card released at `clientY` lands among a column's cards: before the
// first one whose middle is below the pointer. The dragged card is left out.
const dropIndex = (column: HTMLElement, clientY: number, draggedId: number | null) => {
  const cards = [...column.querySelectorAll<HTMLElement>("[data-card-id]")].filter(
    (card) => Number(card.dataset.cardId) !== draggedId,
  )
  const index = cards.findIndex((card) => {
    const { top, height } = card.getBoundingClientRect()
    return clientY < top + height / 2
  })
  return index === -1 ? cards.length : index
}

// A line in the gap above or below a card, drawn as a pseudo-element so the cards don't shift while dragging.
const LINE_BEFORE =
  "before:absolute before:inset-x-1 before:-top-[5px] before:h-0.5 before:rounded-full before:bg-blue-500"
const LINE_AFTER =
  "after:absolute after:inset-x-1 after:-bottom-[5px] after:h-0.5 after:rounded-full after:bg-blue-500"

/**
 * Columns of issue cards side by side, scrolling sideways when they don't fit.
 * Each column header shows its card count and status kind. Cards dragged with
 * `ISSUE_DRAG_TYPE` can be dropped on any column, at any position; a line shows where.
 */
export const IssueBoard = ({ label, columns, onDropIssue, onHideColumn }: IssueBoardProps) => {
  const t = useTranslations("issueBoard")
  const format = useFormatter()
  const [draggingId, setDraggingId] = useState<number | null>(null)
  const [drop, setDrop] = useState<{ columnId: string, index: number } | null>(null)
  // The card being moved from the keyboard, and the column it's in: the way to move a card without dragging.
  const [moving, setMoving] = useState<{ issueId: number, columnId: string } | null>(null)

  const endDrag = () => {
    setDraggingId(null)
    setDrop(null)
  }

  return (
    // Given a bounded height (a flex parent with `min-h-0`), each column scrolls its own cards.
    <div
      role="region"
      aria-label={label}
      onDragStart={(event) => {
        const card = (event.target as HTMLElement).closest<HTMLElement>("[data-card-id]")
        setDraggingId(card ? Number(card.dataset.cardId) : null)
      }}
      onDragEnd={endDrag}
      className="flex min-h-0 flex-1 flex-col overflow-x-auto pb-1"
    >
      {/* The padding keeps the columns' close buttons clear of the scroll edge. Every column takes the
          board's full height, so a card dropped below a short column's last card still lands in it. */}
      <div className={`grid min-h-0 flex-1 auto-cols-[minmax(240px,1fr)] grid-flow-col grid-rows-[minmax(0,1fr)] items-stretch gap-3 ${onHideColumn ? "pt-2.5 pr-2.5" : ""}`}>
        {columns.map((column) => {
          const titleId = `issue-board-column-${column.id}`
          const dropHere = drop?.columnId === column.id ? drop.index : null
          const otherCards = column.cards.filter((card) => card.id !== draggingId)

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
                const index = dropIndex(event.currentTarget, event.clientY, draggingId)
                if (dropHere !== index) {
                  setDrop({ columnId: column.id, index })
                }
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setDrop(null)
                }
              }}
              onDrop={(event) => {
                event.preventDefault()
                const issueId = Number(event.dataTransfer.getData(ISSUE_DRAG_TYPE))
                const index = dropIndex(event.currentTarget, event.clientY, issueId)
                endDrag()
                if (onDropIssue && Number.isInteger(issueId)) {
                  onDropIssue(column.id, issueId, index)
                }
              }}
              className={`group/corner relative flex max-h-full min-h-0 flex-col gap-2 rounded-xl bg-zinc-100 p-2.5 outline-2 -outline-offset-2 transition-colors dark:bg-white/[.04] ${
                dropHere !== null ? "outline-solid outline-yellow-400 dark:outline-yellow-500" : "outline-transparent"
              }`}
            >
              {onHideColumn && columns.length > 1 && (
                <CornerRemoveButton size="md" label={t("hideColumn", { column: column.title })} onClick={() => onHideColumn(column)} />
              )}
              <h3 id={titleId} className="flex shrink-0 items-center gap-2 px-1 pt-0.5 pb-1 text-sm font-semibold text-black dark:text-zinc-50">
                {column.title}
                <span className="font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400">
                  {format.number(column.total ?? column.cards.length)}
                </span>
                {column.kind && (
                  <span className="ml-auto">
                    <StatusKindBadge kind={column.kind} />
                  </span>
                )}
              </h3>
              {column.cards.length === 0 ? (
                <p className="px-1 py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">{t("emptyColumn")}</p>
              ) : (
                // The padding keeps the cards' focus ring, shadow and drop line clear of the scroll edge.
                // `relative` makes the list contain its absolutely positioned bits (e.g. `sr-only`
                // text): otherwise they escape its scroll and stretch the page below the board.
                <ul className="relative -mx-1 -my-1.5 flex min-h-0 flex-col gap-2 overflow-y-auto px-1 py-1.5">
                  {column.cards.map((card) => {
                    const dragged = card.id === draggingId
                    const position = otherCards.indexOf(card)
                    const lineBefore = !dragged && dropHere === position
                    const lineAfter = !dragged && dropHere === otherCards.length && position === otherCards.length - 1
                    return (
                      <li
                        key={card.id}
                        data-card-id={card.id}
                        // M on a focused card asks where to move it.
                        onKeyDown={
                          onDropIssue
                            ? (event) => {
                                if (event.key.toLowerCase() !== "m" || event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) {
                                  return
                                }
                                event.preventDefault()
                                setMoving({ issueId: card.id, columnId: column.id })
                              }
                            : undefined
                        }
                        className={`relative transition-opacity ${dragged ? "opacity-40" : ""} ${
                          lineBefore ? LINE_BEFORE : ""
                        } ${lineAfter ? LINE_AFTER : ""}`}
                      >
                        {card.content}
                        {onDropIssue && (
                          // Shown only while it has the keyboard's focus: the same move, for whoever doesn't know the shortcut.
                          <button
                            type="button"
                            onClick={() => setMoving({ issueId: card.id, columnId: column.id })}
                            className="sr-only top-1.5 right-1.5 cursor-pointer rounded-md border border-black/15 bg-white px-2 py-1 text-xs font-medium text-black shadow-sm focus-visible:not-sr-only focus-visible:absolute focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:border-white/20 dark:bg-zinc-900 dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
                          >
                            {t("moveCard")} <kbd className="font-sans text-zinc-500">M</kbd>
                          </button>
                        )}
                      </li>
                    )
                  })}
                  {column.end && <li aria-hidden="true">{column.end}</li>}
                </ul>
              )}
            </section>
          )
        })}
      </div>
      {onDropIssue && (
        <Modal open={moving !== null} onClose={() => setMoving(null)} size="sm" title={t("moveTitle")}>
          <ul className="flex flex-col gap-1">
            {columns.map((column) => {
              const current = column.id === moving?.columnId
              return (
                <li key={column.id}>
                  <button
                    type="button"
                    disabled={current}
                    onClick={() => {
                      if (moving) {
                        // To the top of the column, where a card just moved is easiest to find.
                        onDropIssue(column.id, moving.issueId, 0)
                      }
                      setMoving(null)
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-black hover:bg-black/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black disabled:cursor-default disabled:text-zinc-500 disabled:hover:bg-transparent dark:text-zinc-50 dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50 dark:disabled:text-zinc-500"
                  >
                    <span className="min-w-0 flex-1 truncate">{column.title}</span>
                    {current && <span className="shrink-0 text-xs">{t("moveCurrent")}</span>}
                    {column.kind && <StatusKindBadge kind={column.kind} />}
                  </button>
                </li>
              )
            })}
          </ul>
        </Modal>
      )}
    </div>
  )
}
