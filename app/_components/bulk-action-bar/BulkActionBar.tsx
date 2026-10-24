import { X } from "lucide-react"
import { useTranslations } from "next-intl"

export type BulkAction = {
  id: string
  label: string
  onClick?: () => void
}

type BulkActionBarProps = {
  /** How many rows are selected; the bar is meant to show only above zero. */
  count: number
  actions: BulkAction[]
  onClear: () => void
}

/** A dark toolbar above a list with selected rows: the count, actions on them, and "clear". */
export const BulkActionBar = ({ count, actions, onClear }: BulkActionBarProps) => {
  const t = useTranslations("bulkActionBar")
  return (
    <div
      role="toolbar"
      aria-label={t("label")}
      className="flex flex-wrap items-center gap-2 rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white dark:bg-zinc-100 dark:text-black"
    >
      <span aria-live="polite" className="mr-2 font-medium">
        {t("selected", { count })}
      </span>
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          onClick={action.onClick}
          className="h-7 cursor-pointer rounded-md border border-white/25 px-2.5 text-xs font-medium transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white dark:border-black/20 dark:hover:bg-black/5 dark:focus-visible:outline-black"
        >
          {action.label}
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        aria-label={t("clear")}
        title={t("clear")}
        className="ml-auto flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white dark:hover:bg-black/5 dark:focus-visible:outline-black"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  )
}
