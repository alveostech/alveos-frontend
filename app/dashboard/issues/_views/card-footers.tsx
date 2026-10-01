"use client"

import type { ReactNode } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { StatusBadge } from "@/app/_components/issue-card/IssueFields"
import { parseDay } from "@/app/_lib/issues/query"
import type { Issue } from "@/app/_lib/issues/types"
import { useIssuesPage } from "../issues-context"

const Separator = () => <span aria-hidden="true">·</span>

/** The status, then one more piece of context. */
export const StatusFooter = ({ issue, children }: { issue: Issue, children?: ReactNode }) => (
  <>
    <StatusBadge status={issue.status} />
    {children && (
      <>
        <Separator />
        <span className="min-w-0 truncate">{children}</span>
      </>
    )}
  </>
)

export const UpdatedFooter = ({ issue, withStatus = true }: { issue: Issue, withStatus?: boolean }) => {
  const t = useTranslations("issues.card")
  const format = useFormatter()
  const { now } = useIssuesPage()
  const text = t("updated", { time: format.relativeTime(issue.updatedAt, now) })
  if (!withStatus) {
    return <span className="truncate">{text}</span>
  }
  return <StatusFooter issue={issue}>{text}</StatusFooter>
}

export const UpdatedByFooter = ({ issue }: { issue: Issue }) => {
  const t = useTranslations("issues.card")
  const format = useFormatter()
  const { now } = useIssuesPage()
  return (
    <span className="truncate">
      {t("updatedCreatedBy", {
        time: format.relativeTime(issue.updatedAt, now),
        name: issue.createdBy.split(" ")[0],
      })}
    </span>
  )
}

export const OpenedFooter = ({ issue, withAuthor = false }: { issue: Issue, withAuthor?: boolean }) => {
  const t = useTranslations("issues.card")
  const format = useFormatter()
  const { now } = useIssuesPage()
  const time = format.relativeTime(issue.createdAt, now)
  return (
    <StatusFooter issue={issue}>
      {withAuthor ? t("openedBy", { time, name: issue.createdBy.split(" ")[0] }) : t("opened", { time })}
    </StatusFooter>
  )
}

export const OverdueFooter = ({ issue }: { issue: Issue }) => {
  const t = useTranslations("issues.card")
  const format = useFormatter()
  if (!issue.due) {
    return <StatusFooter issue={issue} />
  }
  return (
    <StatusFooter issue={issue}>
      <span className="text-red-600 dark:text-red-400">
        {t("overdueSince", { date: format.dateTime(parseDay(issue.due), { day: "numeric", month: "short" }) })}
      </span>
    </StatusFooter>
  )
}
