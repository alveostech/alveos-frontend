"use client"

import { useFormatter, useTranslations } from "next-intl"
import { slaStatus, type SlaState } from "@/app/_lib/issues/sla"
import type { Issue, SlaMetric } from "@/app/_lib/issues/types"
import { SLA_TONE_CLASSES, useDuration, useSlaText, useTicketing } from "./use-ticketing"

const METRICS: SlaMetric[] = ["first_response", "resolution"]

const BAR_CLASSES: Record<SlaState, string> = {
  ok: "bg-emerald-500",
  warning: "bg-amber-500",
  breached: "bg-red-600 dark:bg-red-500",
  // Striped, so a stopped clock reads as stopped without relying on colour.
  paused: "bg-[repeating-linear-gradient(135deg,var(--color-zinc-400)_0_4px,transparent_4px_8px)]",
  met: "bg-zinc-400 dark:bg-zinc-500",
  missed: "bg-red-600 dark:bg-red-500",
}

/** Both SLA clocks of a ticket: how much of each target is used, and whether it is running. */
export const SlaPanel = ({ issue, now }: { issue: Issue, now: number }) => {
  const t = useTranslations("ticket.sla")
  const format = useFormatter()
  const duration = useDuration()
  const slaText = useSlaText()
  const { config } = useTicketing(now)
  const headingId = `issue-${issue.id}-sla`

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-lg border border-black/8 px-3 py-2.5 dark:border-white/[.145]">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h3 id={headingId} className="text-sm font-semibold">
          {t("title")}
        </h3>
        <span className="text-xs text-zinc-600 dark:text-zinc-400">{t("calendar", { site: config.calendar.site })}</span>
      </div>
      {!issue.priority ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("none")}</p>
      ) : (
        METRICS.map((metric) => {
          const status = slaStatus(issue, metric, config.sla, config.calendar, now)
          if (!status) {
            return null
          }
          const { text, tone } = slaText(status)
          const used = Math.min(100, Math.round((status.elapsed / status.target) * 100))
          const labelId = `${headingId}-${metric}`
          return (
            <div key={metric} className="flex flex-col gap-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                <span id={labelId} className="font-medium">
                  {t(`metric.${metric}`)}
                </span>
                <span className={`text-xs ${SLA_TONE_CLASSES[tone]}`}>{text}</span>
              </div>
              <span
                role="progressbar"
                aria-labelledby={labelId}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={used}
                aria-valuetext={text}
                className="h-1.5 overflow-hidden rounded-full bg-black/8 dark:bg-white/10"
              >
                <span className={`block h-full rounded-full ${BAR_CLASSES[status.state]}`} style={{ width: `${used}%` }} />
              </span>
              <span className="text-xs text-zinc-600 dark:text-zinc-400">
                {status.deadline !== null
                  ? t("targetDeadline", {
                      target: duration(status.target),
                      deadline: format.dateTime(status.deadline, { dateStyle: "medium", timeStyle: "short" }),
                    })
                  : t("target", { target: duration(status.target) })}
              </span>
            </div>
          )
        })
      )}
    </section>
  )
}
