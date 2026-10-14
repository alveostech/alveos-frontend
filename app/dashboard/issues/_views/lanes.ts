"use client"

import { useTranslations } from "next-intl"
import { PRIORITY_DOT_CLASSES, STATUS_DOT_CLASSES } from "@/app/_components/issue-card/IssueFields"
import type { IssuePriority } from "@/app/_lib/issues/types"
import { isStatusLane, type LaneId, type SmartLaneId } from "@/app/_lib/issues/views"

export type LaneInfo = { title: string, description: string, dotClassName: string }

const SMART_LANE_KEYS: Record<SmartLaneId, "approve" | "new" | "urgent" | "late" | "fav"> = {
  _approve: "approve",
  _new: "new",
  _urgent: "urgent",
  _late: "late",
  _fav: "fav",
}

const SMART_LANE_DOTS: Record<SmartLaneId, string> = {
  _approve: "bg-amber-500",
  _new: "bg-sky-500",
  _urgent: "bg-red-600 dark:bg-red-400",
  _late: "bg-rose-500",
  _fav: "bg-pink-500",
}

/** Title, description and colour of a board lane. */
export const useLaneInfo = () => {
  const t = useTranslations("issues.lanes")
  const tStatus = useTranslations("issueFields.status")
  const tStatusDescription = useTranslations("issueFields.statusDescription")
  return (lane: LaneId): LaneInfo => {
    if (isStatusLane(lane)) {
      return { title: tStatus(lane), description: tStatusDescription(lane), dotClassName: STATUS_DOT_CLASSES[lane] }
    }
    const key = SMART_LANE_KEYS[lane]
    return { title: t(`${key}.title`), description: t(`${key}.description`), dotClassName: SMART_LANE_DOTS[lane] }
  }
}

export const usePriorityColumnInfo = () => {
  const t = useTranslations("issues.priorityColumns")
  const tPriority = useTranslations("issueFields.priority")
  return (priority: IssuePriority | null): LaneInfo =>
    priority
      ? { title: tPriority(priority), description: t(priority), dotClassName: PRIORITY_DOT_CLASSES[priority] }
      : { title: t("noneTitle"), description: t("none"), dotClassName: "bg-zinc-300 dark:bg-zinc-600" }
}
