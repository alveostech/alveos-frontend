import type { ReactNode } from "react"

export type ChipTone = "default" | "warning" | "accent" | "solid"

type ChipProps = {
  children: ReactNode
  /** Trailing value shown after a divider — e.g. a confidence percentage. */
  meta?: ReactNode
  tone?: ChipTone
}

const CHIP_TONE_CLASSES: Record<ChipTone, string> = {
  default:
    "border-black/8 bg-black/[.03] text-zinc-700 dark:border-white/[.145] dark:bg-white/[.04] dark:text-zinc-300",
  warning:
    "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-400",
  accent:
    "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300",
  solid:
    "border-transparent bg-blue-600 text-[11px] font-semibold tracking-wider uppercase text-white dark:bg-blue-500 dark:text-white",
}

const META_TONE_CLASSES: Record<ChipTone, string> = {
  default: "border-black/8 text-zinc-500 dark:border-white/[.145] dark:text-zinc-400",
  warning: "border-amber-300 dark:border-amber-900/60",
  accent: "border-blue-300 dark:border-blue-900/60",
  solid: "border-white/40",
}

export const Chip = ({ children, meta, tone = "default" }: ChipProps) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ${CHIP_TONE_CLASSES[tone]}`}
    >
      {children}
      {meta !== undefined && (
        <span className={`border-l pl-1.5 font-mono text-[11px] ${META_TONE_CLASSES[tone]}`}>
          {meta}
        </span>
      )}
    </span>
  )
}
