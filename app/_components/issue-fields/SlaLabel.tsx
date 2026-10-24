import { useTranslations } from "next-intl"
import type { IssueSla } from "@/app/_lib/issues/types"

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

// Under an hour left, the countdown turns amber.
const WARNING_BEFORE = HOUR

type SlaLabelProps = {
  sla: IssueSla
  /** ms since the epoch, so every label on a page counts from the same moment. */
  now: number
}

/** An issue's SLA as text: time left on its next target, breached, or paused. */
export const SlaLabel = ({ sla, now }: SlaLabelProps) => {
  const t = useTranslations("sla")

  if (sla.paused) {
    return <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("paused")}</span>
  }

  const left = new Date(sla.dueAt).getTime() - now
  if (left <= 0) {
    return <span className="text-xs font-medium text-red-700 dark:text-red-400">{t("breached")}</span>
  }

  const duration =
    left < HOUR
      ? t("minutes", { count: Math.ceil(left / MINUTE) })
      : left < 2 * DAY
        ? t("hours", { count: Math.round(left / HOUR) })
        : t("days", { count: Math.round(left / DAY) })

  return (
    <span
      className={`text-xs ${
        left < WARNING_BEFORE ? "font-medium text-amber-700 dark:text-amber-400" : "text-zinc-500 dark:text-zinc-400"
      }`}
    >
      {sla.target === "firstResponse" ? t("reply", { duration }) : t("resolve", { duration })}
    </span>
  )
}
