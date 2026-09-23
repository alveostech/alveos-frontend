import type { ReactNode } from "react"

export type StatusDotTone = "neutral" | "muted" | "accent" | "danger" | "warning" | "success"
export type StatusDotShape = "circle" | "square"

type StatusDotProps = {
  children: ReactNode
  tone?: StatusDotTone
  shape?: StatusDotShape
}

const TEXT_TONE_CLASSES: Record<StatusDotTone, string> = {
  neutral: "text-zinc-700 dark:text-zinc-300",
  muted: "text-zinc-500 dark:text-zinc-400",
  accent: "text-blue-700 dark:text-blue-400",
  danger: "text-red-700 dark:text-red-400",
  warning: "text-amber-700 dark:text-amber-500",
  success: "text-emerald-700 dark:text-emerald-400",
}

const DOT_TONE_CLASSES: Record<StatusDotTone, string> = {
  neutral: "bg-zinc-500",
  muted: "bg-zinc-400 dark:bg-zinc-600",
  accent: "bg-blue-600 dark:bg-blue-400",
  danger: "bg-red-600 dark:bg-red-400",
  warning: "bg-amber-500",
  success: "bg-emerald-600 dark:bg-emerald-400",
}

export const StatusDot = ({ children, tone = "neutral", shape = "circle" }: StatusDotProps) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${TEXT_TONE_CLASSES[tone]}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 shrink-0 ${shape === "circle" ? "rounded-full" : "rounded-[2px]"} ${DOT_TONE_CLASSES[tone]}`}
      />
      {children}
    </span>
  )
}
