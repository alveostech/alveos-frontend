import { Fragment } from "react"
import { useTranslations } from "next-intl"

export type TableColumn<Row> = {
  key: string
  header: string
  /** A short line under the header, e.g. how many people have that role. */
  caption?: string
  accessor: (row: Row) => React.ReactNode
  sortable?: boolean
}

export type TablePagination = {
  page: number
  totalPages: number
  totalItems: number
  nItems: number
}

export type TableSorter = `${"" | "-"}${string}`

/** `accent` tints the whole row — e.g. a row that is waiting for a decision. */
export type TableRowTone = "default" | "accent"
/** Paints a coloured bar down the row's left edge, for severity. */
export type TableRowMarker = "none" | "urgent" | "high"
export type TableRowAppearance = { tone?: TableRowTone, marker?: TableRowMarker }

type TableProps<Row> = {
  columns: TableColumn<Row>[]
  data: Row[]
  rowKey: (row: Row) => string | number
  sorter?: TableSorter
  onSortChange?: (sorter: TableSorter) => void
  pagination?: TablePagination
  onPageChange?: (page: number) => void
  emptyMessage?: string
  /** What to do about an empty table, under its message — e.g. the button that adds the first row. */
  emptyAction?: React.ReactNode
  loading?: boolean
  /** Extra full-width row rendered under the row — e.g. an explanation with its own actions. */
  rowDetail?: (row: Row) => React.ReactNode
  rowAppearance?: (row: Row) => TableRowAppearance
  onRowClick?: (row: Row) => void
  /** Matched against `rowKey(row)`; the matching row is highlighted. */
  selectedRowKey?: string | number
  /** Groups consecutive rows under a full-width label row, e.g. the area a permission belongs to. */
  rowGroup?: (row: Row) => string
}

const ROW_TONE_CLASSES: Record<TableRowTone, string> = {
  default: "",
  accent: "bg-blue-50/70 dark:bg-blue-950/20",
}

const ROW_MARKER_CLASSES: Record<TableRowMarker, string> = {
  none: "",
  urgent: "shadow-[inset_3px_0_0_var(--color-red-500)]",
  high: "shadow-[inset_3px_0_0_var(--color-amber-500)]",
}

const nextSorter = (columnKey: string, currentSorter?: TableSorter): TableSorter => {
  if (currentSorter === columnKey) {
    return `-${columnKey}`
  }
  return columnKey
}

const SortIcon = ({ active, descending }: { active: boolean, descending: boolean }) => (
  <svg
    width="10"
    height="12"
    viewBox="0 0 10 12"
    fill="none"
    className="shrink-0"
  >
    <path
      d="M5 0L9 4H1L5 0Z"
      className={
        active && !descending
          ? "fill-current"
          : "fill-zinc-500 dark:fill-zinc-600"
      }
    />
    <path
      d="M5 12L1 8H9L5 12Z"
      className={
        active && descending
          ? "fill-current"
          : "fill-zinc-500 dark:fill-zinc-600"
      }
    />
  </svg>
)

export const Table = <Row,>({
  columns,
  data,
  rowKey,
  sorter,
  onSortChange,
  pagination,
  onPageChange,
  emptyMessage,
  emptyAction,
  loading = false,
  rowDetail,
  rowAppearance,
  onRowClick,
  selectedRowKey,
  rowGroup,
}: TableProps<Row>) => {
  const t = useTranslations("table")

  // Empty, the table keeps its frame and headers: the page doesn't change shape, and the columns say what will be here.
  const empty = data.length === 0

  const showPagination = !!pagination && pagination.totalPages > 1
  // No overflow-hidden on the card (it would clip row menus), so a hovered last row
  // rounds its own bottom corners to stay inside the border.
  const lastRowRounding = showPagination
    ? ""
    : "last:[&>td:first-child]:rounded-bl-[11px] last:[&>td:last-child]:rounded-br-[11px]"

  return (
    <div
      data-panel="surface"
      className={`flex flex-col rounded-xl border border-black/8 transition-opacity duration-150 dark:border-line dark:bg-surface ${
        loading ? "pointer-events-none opacity-50" : ""
      }`}
    >
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-black/8 text-zinc-500 dark:border-line">
            {columns.map((column) => {
              const active =
                sorter === column.key || sorter === `-${column.key}`
              const descending = sorter === `-${column.key}`
              return (
                <th key={column.key} className="px-4 py-2.5 align-bottom font-medium">
                  {column.sortable ? (
                    <button
                      type="button"
                      onClick={() =>
                        onSortChange?.(nextSorter(column.key, sorter))
                      }
                      className={`flex cursor-pointer items-center gap-1 hover:text-black dark:hover:text-zinc-50 ${
                        active ? "text-black dark:text-zinc-50" : ""
                      }`}
                    >
                      {column.header}
                      <SortIcon active={active} descending={descending} />
                    </button>
                  ) : (
                    column.header
                  )}
                  {column.caption && <span className="block text-xs font-normal text-zinc-500 dark:text-zinc-400">{column.caption}</span>}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {empty && (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center">
                <div className="flex flex-col items-center gap-3">
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">{emptyMessage ?? t("empty")}</p>
                  {emptyAction}
                </div>
              </td>
            </tr>
          )}
          {data.map((row, index) => {
            const key = rowKey(row)
            const group = rowGroup?.(row)
            const startsGroup = group !== undefined && (index === 0 || rowGroup?.(data[index - 1]) !== group)
            const { tone = "default", marker = "none" } = rowAppearance?.(row) ?? {}
            const selected = selectedRowKey !== undefined && selectedRowKey === key
            const detail = rowDetail?.(row)

            return (
              <Fragment key={key}>
                {startsGroup && (
                  <tr className="border-b border-black/8 bg-black/[.02] dark:border-line dark:bg-white/[.03]">
                    <th colSpan={columns.length} scope="colgroup" className="px-4 py-1.5 text-xs font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
                      {group}
                    </th>
                  </tr>
                )}
                <tr
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (event) => {
                          // Only the row itself: Enter on a button inside a cell
                          // must stay that button's business.
                          if (event.target !== event.currentTarget) {
                            return
                          }
                          if (event.key !== "Enter" && event.key !== " ") {
                            return
                          }
                          event.preventDefault()
                          onRowClick(row)
                        }
                      : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                  aria-current={selected ? "true" : undefined}
                  className={`transition-colors ${detail ? "" : "border-b border-black/8 last:border-0 dark:border-line"} ${
                    ROW_TONE_CLASSES[tone]
                  } ${
                    onRowClick
                      ? "cursor-pointer hover:bg-black/2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black dark:hover:bg-white/3 dark:focus-visible:outline-zinc-50"
                      : ""
                  } ${selected ? "bg-black/5 dark:bg-white/10" : ""} ${lastRowRounding}`}
                >
                  {columns.map((column, columnIndex) => (
                    <td
                      key={column.key}
                      className={`px-4 py-3 text-zinc-600 dark:text-zinc-400 ${
                        columnIndex === 0 ? ROW_MARKER_CLASSES[marker] : ""
                      }`}
                    >
                      {column.accessor(row)}
                    </td>
                  ))}
                </tr>
                {detail && (
                  <tr
                    className={`border-b border-black/8 last:border-0 dark:border-line ${ROW_TONE_CLASSES[tone]}`}
                  >
                    <td
                      colSpan={columns.length}
                      className={`px-4 pt-0 pb-3 ${ROW_MARKER_CLASSES[marker]}`}
                    >
                      {detail}
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>

      {pagination && showPagination && (
        // Three columns: the range on the left, Prev/Next centred under the table, an empty one balancing the range.
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-black/8 px-4 py-2.5 text-xs text-zinc-500 dark:border-line">
          <span>
            {t("range", {
              from: (pagination.page - 1) * pagination.nItems + 1,
              to: Math.min(pagination.page * pagination.nItems, pagination.totalItems),
              total: pagination.totalItems,
            })}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange?.(pagination.page - 1)}
              className="cursor-pointer rounded px-2 py-1 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"
            >
              {t("previous")}
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange?.(pagination.page + 1)}
              className="cursor-pointer rounded px-2 py-1 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50"
            >
              {t("next")}
            </button>
          </div>
          <span aria-hidden />
        </div>
      )}
    </div>
  )
}
