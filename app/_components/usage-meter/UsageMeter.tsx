import type { ReactNode } from "react"

type UsageMeterProps = {
  label: string
  used: number
  limit: number
  /** The amounts as text, already translated — e.g. "18 of 25 seats". */
  value: ReactNode
  /** Under the bar — e.g. when the allowance resets. */
  caption?: ReactNode
}

// From 80% the bar warns; at the limit it turns red.
const WARNING_RATIO = 0.8

/** A labelled bar showing how much of an allowance is used. */
export const UsageMeter = ({ label, used, limit, value, caption }: UsageMeterProps) => {
  const ratio = limit > 0 ? used / limit : 1
  const barClass =
    ratio >= 1
      ? "bg-red-500"
      : ratio >= WARNING_RATIO
        ? "bg-amber-500"
        : "bg-blue-600 dark:bg-blue-500"

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-sm font-medium text-black dark:text-zinc-50">{label}</span>
        <span className="text-sm text-zinc-600 tabular-nums dark:text-zinc-400">{value}</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(used, limit)}
        className="h-2 overflow-hidden rounded-full bg-black/[.06] dark:bg-white/10"
      >
        <div
          className={`h-full rounded-full ${barClass}`}
          style={{ width: `${Math.min(ratio, 1) * 100}%` }}
        />
      </div>
      {caption && <p className="text-xs text-zinc-500 dark:text-zinc-400">{caption}</p>}
    </div>
  )
}
