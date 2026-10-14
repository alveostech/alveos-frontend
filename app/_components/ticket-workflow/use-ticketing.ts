"use client"

import { useTranslations } from "next-intl"
import { ticketEnv, useIssuesState } from "@/app/_lib/issues/issues-store"
import type { SlaStatus } from "@/app/_lib/issues/sla"

/** The help-desk configuration and what the ticket engine needs to judge a ticket at `now`. */
export const useTicketing = (now: number) => {
  const state = useIssuesState()
  return { ...state.ticketing, team: state.meta.team, env: ticketEnv(state, now) }
}

/** Working time in words: "25 min", "3 h 20 min". */
export const useDuration = () => {
  const t = useTranslations("ticket.duration")
  return (totalMinutes: number) => {
    const minutes = Math.abs(Math.round(totalMinutes))
    const hours = Math.floor(minutes / 60)
    return hours === 0 ? t("minutes", { minutes }) : t("hours", { hours, minutes: minutes % 60 })
  }
}

export type SlaTone = "muted" | "ok" | "warning" | "danger"

export const SLA_TONE_CLASSES: Record<SlaTone, string> = {
  muted: "text-zinc-500 dark:text-zinc-400",
  ok: "text-zinc-700 dark:text-zinc-300",
  warning: "font-semibold text-amber-700 dark:text-amber-500",
  danger: "font-semibold text-red-700 dark:text-red-400",
}

/** One SLA timer in plain words: "Due in 25 min", "Breached by 40 min", "Paused". */
export const useSlaText = () => {
  const t = useTranslations("ticket.sla")
  const duration = useDuration()
  return (status: SlaStatus | null): { text: string, tone: SlaTone } => {
    if (!status) {
      return { text: t("none"), tone: "muted" }
    }
    switch (status.state) {
      case "ok":
        return { text: t("dueIn", { duration: duration(status.remaining) }), tone: "ok" }
      case "warning":
        return { text: t("dueIn", { duration: duration(status.remaining) }), tone: "warning" }
      case "breached":
        return { text: t("breachedBy", { duration: duration(status.remaining) }), tone: "danger" }
      case "paused":
        return { text: t("paused"), tone: "muted" }
      case "met":
        return { text: t("met", { duration: duration(status.elapsed) }), tone: "muted" }
      case "missed":
        return { text: t("missed", { duration: duration(status.remaining) }), tone: "danger" }
    }
  }
}

