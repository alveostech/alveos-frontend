import type { ReactNode } from "react"

type WorkItemMetaTone = "default" | "danger"

const META_TONE_CLASSES: Record<WorkItemMetaTone, string> = {
  default: "text-zinc-500 dark:text-zinc-400",
  danger: "font-medium text-red-700 dark:text-red-400",
}

type WorkItemMetaProps = {
  tone?: WorkItemMetaTone
  children: ReactNode
}

/** One fact at the end of a row — a status, a project, a due date. Long text is truncated. */
export const WorkItemMeta = ({ tone = "default", children }: WorkItemMetaProps) => (
  <span className={`max-w-56 truncate text-xs whitespace-nowrap ${META_TONE_CLASSES[tone]}`}>{children}</span>
)

type WorkItemRowProps = {
  /** A marker before the title: a priority bar, a checkbox, an icon. */
  leading: ReactNode
  title: ReactNode
  badge?: ReactNode
  /** `WorkItemMeta` facts, shown after the badge. */
  meta?: ReactNode
  action?: ReactNode
  /**
   * Opens the item (e.g. its issue in a drawer) on a click anywhere on the row
   * except its own controls (a checkbox, an action button); the title is the keyboard's way in.
   */
  onOpen?: () => void
}

/** The shared layout of a row in a work list (issue, checklist item, source); wraps on narrow screens. */
export const WorkItemRow = ({ leading, title, badge, meta, action, onOpen }: WorkItemRowProps) => (
  <div
    onClick={
      onOpen &&
      ((event) => {
        const control = (event.target as HTMLElement).closest("a, button, input, label")
        if (!control || control.hasAttribute("data-row-title")) {
          onOpen()
        }
      })
    }
    className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2.5 text-sm ${
      onOpen ? "cursor-pointer hover:bg-black/[.02] dark:hover:bg-white/[.03]" : ""
    }`}
  >
    <span className="flex shrink-0 items-center">{leading}</span>
    {onOpen ? (
      // Without its own handler: the click bubbles up to the row's.
      <button
        type="button"
        data-row-title
        className="min-w-48 flex-1 cursor-pointer rounded-sm text-left text-black hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:text-zinc-50 dark:focus-visible:outline-zinc-50"
      >
        {title}
      </button>
    ) : (
      <span className="min-w-48 flex-1 text-black dark:text-zinc-50">{title}</span>
    )}
    {badge}
    {meta}
    {action}
  </div>
)
