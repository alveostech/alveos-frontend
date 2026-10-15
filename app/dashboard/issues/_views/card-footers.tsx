"use client"

import type { ReactNode } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { STATUS_DOT_CLASSES } from "@/app/_components/issue-card/IssueFields"
import type { Issue } from "@/app/_lib/issues/types"
import { useIssuesPage } from "../issues-context"

const Separator = () => (
  <span aria-hidden="true" className="text-zinc-300 dark:text-[#5f5f68]">
    ·
  </span>
)

const StatusLabel = ({ issue }: { issue: Issue }) => {
  const t = useTranslations("issueFields.status")
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-zinc-800 dark:text-[#e4e4e7]">
      <span aria-hidden="true" className={`size-2 rounded-full ${STATUS_DOT_CLASSES[issue.status]}`} />
      {t(issue.status)}
    </span>
  )
}

/** The status, then one more piece of context. */
export const StatusFooter = ({ issue, children }: { issue: Issue, children?: ReactNode }) => (
  <>
    <StatusLabel issue={issue} />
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
