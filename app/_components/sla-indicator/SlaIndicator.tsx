import { Clock } from "lucide-react"
import { useTranslations } from "next-intl"

export type SlaState = "ok" | "risk" | "breached"

type SlaIndicatorProps = {
  /** Minutes until the deadline; negative means the deadline has passed. */
  minutes: number
  /** Below this many minutes left the deadline counts as at risk. */
  riskThresholdMinutes?: number
}

const STATE_CLASSES: Record<SlaState, string> = {
  ok: "text-zinc-600 dark:text-zinc-400",
  risk: "font-semibold text-amber-700 dark:text-amber-500",
  breached: "font-semibold text-red-700 dark:text-red-400",
}

export const slaState = (minutes: number, riskThresholdMinutes = 120): SlaState => {
  if (minutes < 0) {
    return "breached"
  }
  return minutes <= riskThresholdMinutes ? "risk" : "ok"
}

export const SlaIndicator = ({ minutes, riskThresholdMinutes = 120 }: SlaIndicatorProps) => {
  const t = useTranslations("slaIndicator")
  const state = slaState(minutes, riskThresholdMinutes)

  const formatDuration = (totalMinutes: number): string => {
    const hours = Math.floor(totalMinutes / 60)
    const rest = totalMinutes % 60
    if (hours === 0) {
      return t("minutes", { minutes: rest })
    }
    return t("hoursMinutes", { hours, minutes: String(rest).padStart(2, "0") })
  }

  const label =
    state === "breached"
      ? t("overdue", { duration: formatDuration(Math.abs(minutes)) })
      : t("dueIn", { duration: formatDuration(minutes) })

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-xs tabular-nums whitespace-nowrap ${STATE_CLASSES[state]}`}
    >
      {state === "breached" && <Clock className="size-3 shrink-0" />}
      {label}
    </span>
  )
}
