"use client"

import { useTranslations } from "next-intl"
import { BOX, LABEL_TEXT, MUTED_TEXT, TITLE_TEXT } from "@/app/_components/issue-detail/styles"
import { slaStatus, type SlaState } from "@/app/_lib/issues/sla"
import type { Issue, SlaMetric } from "@/app/_lib/issues/types"
import { useDuration, useSlaText, useTicketing } from "./use-ticketing"

const METRICS: SlaMetric[] = ["first_response", "resolution"]

// Colour only where it means something: green when kept, yellow when it needs attention.
const TEXT_CLASSES: Record<SlaState, string> = {
  ok: "text-zinc-700 dark:text-zinc-300",
  warning: "text-amber-700 dark:text-[#facc15]",
  breached: "text-amber-700 dark:text-[#facc15]",
  paused: "text-zinc-500 dark:text-[#8b8b95]",
  met: "text-emerald-700 dark:text-[#86efac]",
  missed: "text-amber-700 dark:text-[#facc15]",
}

const BAR_CLASSES: Record<SlaState, string> = {
  ok: "bg-zinc-500 dark:bg-zinc-400",
  warning: "bg-amber-500 dark:bg-[#facc15]",
  breached: "bg-amber-500 dark:bg-[#facc15]",
  // Striped, so a stopped clock reads as stopped without relying on colour.
  paused: "bg-[repeating-linear-gradient(135deg,var(--color-zinc-500)_0_3px,transparent_3px_6px)]",
  met: "bg-emerald-600 dark:bg-[#86efac]",
  missed: "bg-amber-500 dark:bg-[#facc15]",
}

/** Both SLA clocks of a ticket: how much of each target is used, and whether it is running. */
export const SlaPanel = ({ issue, now }: { issue: Issue, now: number }) => {
  const t = useTranslations("ticket.sla")
  const duration = useDuration()
  const slaText = useSlaText()
  const { config } = useTicketing(now)
  const headingId = `issue-${issue.id}-sla`

  return (
    <section aria-labelledby={headingId} className={`${BOX} flex flex-col gap-4 p-4`}>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h2 id={headingId} className={`text-sm font-medium ${TITLE_TEXT}`}>
          {t("title")}
        </h2>
        <span className={`text-[12.5px] ${LABEL_TEXT}`}>{t("calendar", { site: config.calendar.site })}</span>
      </div>
      {!issue.priority ? (
        <p className={`text-sm ${LABEL_TEXT}`}>{t("none")}</p>
      ) : (
        METRICS.map((metric) => {
          const status = slaStatus(issue, metric, config.sla, config.calendar, now)
          if (!status) {
            return null
          }
          const { text } = slaText(status)
          // A paused clock shows a full striped bar: what matters is that it is stopped.
          const used = status.state === "paused" ? 100 : Math.min(100, Math.round((status.elapsed / status.target) * 100))
          const labelId = `${headingId}-${metric}`
          return (
            <div key={metric} className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px]">
                <span id={labelId} className="text-zinc-700 dark:text-zinc-300">
                  {t(`metric.${metric}`)}
                </span>
                <span className={TEXT_CLASSES[status.state]}>{status.state === "paused" ? t("pausedDuring", { stage: issue.ticket.stage }) : text}</span>
              </div>
              <span
                role="progressbar"
                aria-labelledby={labelId}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={used}
                aria-valuetext={text}
                className="h-1 overflow-hidden rounded-full bg-black/8 dark:bg-[#222227]"
              >
                <span className={`block h-full rounded-full ${BAR_CLASSES[status.state]}`} style={{ width: `${used}%` }} />
              </span>
              <span className={`text-xs ${MUTED_TEXT}`}>{t("target", { target: duration(status.target) })}</span>
            </div>
          )
        })
      )}
    </section>
  )
}
