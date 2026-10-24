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
}

/** The shared layout of a row in a work list (issue, checklist item, source); wraps on narrow screens. */
export const WorkItemRow = ({ leading, title, badge, meta, action }: WorkItemRowProps) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2.5 text-sm">
    <span className="flex shrink-0 items-center">{leading}</span>
    <span className="min-w-48 flex-1 text-black dark:text-zinc-50">{title}</span>
    {badge}
    {meta}
    {action}
  </div>
)
