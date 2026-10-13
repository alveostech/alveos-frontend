"use client"

import { Check, Pause, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { workflowOf } from "@/app/_lib/issues/ticket-engine"
import type { Issue, TicketStage } from "@/app/_lib/issues/types"
import { useTicketing } from "./use-ticketing"

/** The stages a ticket walks through when nothing goes sideways. */
const MAIN_PATH: TicketStage[] = ["new", "triage", "approval", "in_progress", "resolved", "closed"]

/**
 * The ticket's lifecycle as a row of steps, the current one highlighted.
 * Waiting and Rejected aren't steps of their own: they mark the step the
 * ticket stopped at.
 */
export const StageProgress = ({ issue, now }: { issue: Issue, now: number }) => {
  const t = useTranslations("ticket")
  const { config } = useTicketing(now)
  const { stage, waitReason } = issue.ticket
  const steps = MAIN_PATH.filter((step) => workflowOf(config, issue).stages.includes(step))
  const anchor: TicketStage =
    stage === "rejected" ? "approval" : stage === "waiting" ? (waitReason === "requester" ? "approval" : "in_progress") : stage
  const current = steps.indexOf(anchor)
  const note =
    stage === "waiting" && waitReason
      ? t("progress.waiting", { reason: t(`waitReason.${waitReason}`) })
      : stage === "rejected"
        ? t("progress.rejected")
        : null

  return (
    <div className="flex flex-col gap-2">
      <ol aria-label={t("progress.label")} className="flex flex-wrap items-center gap-x-1 gap-y-2">
        {steps.map((step, index) => {
          const done = index < current || stage === "closed"
          const active = index === current && stage !== "closed"
          const stopped = active && (stage === "waiting" || stage === "rejected")
          return (
            <li key={step} aria-current={active ? "step" : undefined} className="flex items-center gap-1">
              {index > 0 && (
                <span aria-hidden="true" className={`h-px w-3 sm:w-5 ${index <= current ? "bg-black dark:bg-zinc-50" : "bg-black/15 dark:bg-white/20"}`} />
              )}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs whitespace-nowrap ${
                  stage === "rejected" && active
                    ? "border-red-600 bg-red-600 font-semibold text-white dark:border-red-500 dark:bg-red-500"
                    : active
                      ? "border-black bg-black font-semibold text-white dark:border-zinc-50 dark:bg-zinc-50 dark:text-black"
                      : done
                        ? "border-black/20 text-black dark:border-white/30 dark:text-zinc-50"
                        : "border-black/8 text-zinc-500 dark:border-white/[.145] dark:text-zinc-400"
                }`}
              >
                {done && <Check size={12} aria-hidden="true" />}
                {stopped && (stage === "rejected" ? <X size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />)}
                {t(`stage.${step}`)}
                {done && <span className="sr-only">{t("progress.done")}</span>}
              </span>
            </li>
          )
        })}
      </ol>
      {note && <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{note}</p>}
    </div>
  )
}
