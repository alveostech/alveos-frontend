export type TableColumn<Row> = {
  key: string
  header: string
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

type TableProps<Row> = {
  columns: TableColumn<Row>[]
  data: Row[]
  rowKey: (row: Row) => string | number
  sorter?: TableSorter
  onSortChange?: (sorter: TableSorter) => void
  pagination?: TablePagination
  onPageChange?: (page: number) => void
  emptyMessage?: string
  loading?: boolean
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
          : "fill-zinc-400 dark:fill-zinc-600"
      }
    />
    <path
      d="M5 12L1 8H9L5 12Z"
      className={
        active && descending
          ? "fill-current"
          : "fill-zinc-400 dark:fill-zinc-600"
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
  emptyMessage = "No data yet.",
  loading = false,
}: TableProps<Row>) => {
  if (data.length === 0) {
    return <p className="text-sm text-zinc-500">{emptyMessage}</p>
  }

  return (
    <div
      className={`flex flex-col gap-3 transition-opacity duration-150 ${
        loading ? "pointer-events-none opacity-50" : ""
      }`}
    >
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-black/8 text-zinc-500 dark:border-white/[.145]">
            {columns.map((column) => {
              const active =
                sorter === column.key || sorter === `-${column.key}`
              const descending = sorter === `-${column.key}`
              return (
                <th key={column.key} className="py-2 pr-4 font-medium">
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
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr
              key={rowKey(row)}
              className="border-b border-black/8 last:border-0 dark:border-white/[.145]"
            >
              {columns.map((column) => (
                <td
                  key={column.key}
                  className="py-2 pr-4 text-zinc-600 dark:text-zinc-400"
                >
                  {column.accessor(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            {(pagination.page - 1) * pagination.nItems + 1}-
            {Math.min(pagination.page * pagination.nItems, pagination.totalItems)}{" "}
            of {pagination.totalItems}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange?.(pagination.page - 1)}
              className="rounded px-2 py-1 hover:bg-black/5 disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-white/10"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange?.(pagination.page + 1)}
              className="rounded px-2 py-1 hover:bg-black/5 disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-white/10"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
