import type { ReactNode } from "react"
import type { IssueTypeColor } from "@/app/_lib/issues/types"

const COLOR_CLASSES: Record<IssueTypeColor, string> = {
  zinc: "bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-300",
  red: "bg-red-50 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  orange: "bg-orange-50 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300",
  amber: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  green: "bg-green-50 text-green-800 dark:bg-green-500/15 dark:text-green-300",
  cyan: "bg-cyan-50 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-300",
  blue: "bg-blue-50 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  violet: "bg-violet-50 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300",
}

type IssueTypeBadgeProps = {
  /** The type's badge colour, set by the department's admins. */
  color: IssueTypeColor
  /** The type's name, or a label for a non-issue row (e.g. "Checklist item"). */
  children: ReactNode
}

/** An issue type as a coloured pill. */
export const IssueTypeBadge = ({ color, children }: IssueTypeBadgeProps) => (
  <span className={`rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${COLOR_CLASSES[color]}`}>
    {children}
  </span>
)
