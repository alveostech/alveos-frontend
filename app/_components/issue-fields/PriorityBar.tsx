import { useTranslations } from "next-intl"
import type { IssuePriority } from "@/app/_lib/issues/types"

const PRIORITY_BAR_CLASSES: Record<IssuePriority, string> = {
  urgent: "bg-orange-500",
  high: "bg-yellow-500 dark:bg-yellow-400",
  medium: "bg-blue-500 dark:bg-blue-400",
  low: "bg-zinc-500",
}

/** `md` starts a row; `sm` sits inline before text, e.g. in a table cell. */
type PriorityBarSize = "sm" | "md"

const SIZE_CLASSES: Record<PriorityBarSize, string> = {
  sm: "h-3.5",
  md: "h-5",
}

type PriorityBarProps = {
  priority: IssuePriority
  size?: PriorityBarSize
  /** The priority's name is already shown next to it: screen readers skip the bar. */
  decorative?: boolean
}

/** A short coloured bar marking an issue's priority, e.g. at the start of a row. */
export const PriorityBar = ({ priority, size = "md", decorative = false }: PriorityBarProps) => {
  const t = useTranslations("issuePriority")
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : t("label", { priority: t(`values.${priority}`) })}
      className={`inline-block w-[3px] shrink-0 rounded-full ${SIZE_CLASSES[size]} ${PRIORITY_BAR_CLASSES[priority]}`}
    />
  )
}
