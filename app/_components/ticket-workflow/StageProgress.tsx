"use client"

import { Check, Pause, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { workflowOf } from "@/app/_lib/issues/ticket-engine"
import type { Issue, TicketStage } from "@/app/_lib/issues/types"
import { useTicketing } from "./use-ticketing"

/** The stages a ticket walks through when nothing goes sideways. */
const MAIN_PATH: TicketStage[] = ["new", "triage", "approval", "in_progress", "resolved", "closed"]

/**
 * The ticket's lifecycle as a row of steps: done ones ticked, the current one
 * filled in, the ones ahead dashed. Waiting and Rejected aren't steps of their
 * own: they mark the step the ticket stopped at.
 */
export const StageProgress = ({ issue, now }: { issue: Issue, now: number }) => {
  const t = useTranslations("ticket")
  const { config } = useTicketing(now)
  const { stage, waitReason } = issue.ticket
  const steps = MAIN_PATH.filter((step) => workflowOf(config, issue).stages.includes(step))
  const anchor: TicketStage =
    stage === "rejected" ? "approval" : stage === "waiting" ? (waitReason === "requester" ? "approval" : "in_progress") : stage
  const current = steps.indexOf(anchor)

  return (
    <ol aria-label={t("progress.label")} className="flex flex-wrap items-center gap-y-2">
      {steps.map((step, index) => {
        const done = index < current || stage === "closed"
        const active = index === current && stage !== "closed"
        const stopped = active && (stage === "waiting" || stage === "rejected")
        return (
          <li key={step} aria-current={active ? "step" : undefined} className="flex items-center">
            {index > 0 && <span aria-hidden="true" className="h-px w-4 bg-black/15 dark:bg-[#2a2a31]" />}
            <span
              className={`inline-flex h-[30px] items-center gap-1.5 rounded-full border px-3 text-xs whitespace-nowrap ${
                active && stage === "rejected"
                  ? "border-red-600 bg-red-600 font-medium text-white dark:border-[#7f1d1d] dark:bg-[#7f1d1d] dark:text-[#fca5a5]"
                  : active
                    ? "border-black bg-black font-medium text-white dark:border-[#f4f4f5] dark:bg-[#f4f4f5] dark:text-[#141417]"
                    : done
                      ? "border-black/15 text-zinc-600 dark:border-[#2a2a31] dark:text-[#a1a1aa]"
                      : "border-dashed border-black/15 text-zinc-400 dark:border-[#2a2a31] dark:text-[#6b6b74]"
              }`}
            >
              {done && <Check size={13} strokeWidth={2} aria-hidden="true" />}
              {stopped && (stage === "rejected" ? <X size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />)}
              {t(`stage.${step}`)}
              {done && <span className="sr-only">{t("progress.done")}</span>}
              {stopped && <span className="sr-only">{t(`stage.${stage}`)}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
