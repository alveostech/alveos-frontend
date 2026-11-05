"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { Check, ExternalLink, Link2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import type { ChecklistEdit, IssueDetail, IssueEdit, IssueEditOptions, IssueSource } from "@/app/_lib/issues/types"
import { IssueChecklist } from "./IssueChecklist"
import { IssueChips } from "./IssueChips"
import { IssueConversation } from "./IssueConversation"
import { IssuePropertySummary } from "./IssueProperties"
import { IssueAttachButton, IssueSourceList } from "./IssueSources"
import { IssueVisibilityNote } from "./IssueVisibilityNote"

// The short version of an issue's page, shared by the issue drawer and the
// Mentions and shared split view: its body, and the actions in its header.

/** Sources listed, newest first; the page lists them all. */
const RECENT_SOURCES = 3

const COPIED_FOR_MS = 2000

const LINK_CLASSES = "text-xs text-zinc-500 underline-offset-2 hover:text-black hover:underline dark:text-zinc-400 dark:hover:text-zinc-50"

export const issueHref = (issueId: number) => `/dashboard/issues/${issueId}`

/** Opens the issue's full page in a new tab. */
export const openIssuePage = (issueId: number) => window.open(issueHref(issueId), "_blank", "noopener")

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
    {children}
  </h3>
)

/** Copies the issue page's URL, confirming it on the button for a moment. */
export const CopyLinkButton = ({ issueId }: { issueId: number }) => {
  const t = useTranslations("issueDetail.drawer")
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) {
      return
    }
    const timeout = setTimeout(() => setCopied(false), COPIED_FOR_MS)
    return () => clearTimeout(timeout)
  }, [copied])

  const copy = () =>
    void navigator.clipboard.writeText(`${window.location.origin}${issueHref(issueId)}`).then(() => setCopied(true))

  return (
    <Button
      variant="secondary"
      size="sm"
      square
      icon={copied ? Check : Link2}
      aria-label={copied ? t("linkCopied") : t("copyLink")}
      title={copied ? t("linkCopied") : t("copyLink")}
      onClick={copy}
    />
  )
}

/** "Open full page", in a new tab; ⌘/Ctrl + Enter does the same where the view handles it. */
export const OpenFullPageButton = ({ issueId }: { issueId: number }) => {
  const t = useTranslations("issueDetail.drawer")
  return (
    <Button variant="secondary" size="sm" icon={ExternalLink} title={t("openFullPageHint")} onClick={() => openIssuePage(issueId)}>
      {t("openFullPage")}
    </Button>
  )
}

type IssueQuickViewBodyProps = {
  /** The view's local copy of the issue. */
  issue: IssueDetail
  /** What the editable properties can be set to. */
  options: IssueEditOptions
  now: number
  today: string
  onEdit: (edit: IssueEdit) => void
  onChecklistEdit: (edit: ChecklistEdit) => void
  /** Its sources, from `useIssueSources`; not shown to someone it was only shared with. */
  sources: IssueSource[]
  /** How many of the last files attached were refused. */
  sourcesRefused: number
  onAttach: (files: File[]) => void
  onOpenSource: (source: IssueSource) => void
  onRetrySource: (source: IssueSource) => void
  /** Prefixes the controls' ids, e.g. "issue-drawer". */
  idPrefix: string
  /** A message to point out in the conversation, e.g. the one that mentioned the user. */
  highlightEntryId?: number
  /** The last property edit couldn't be saved and was put back. */
  editFailed?: boolean
  /** The issue was shared with the user: they can read it and comment, nothing else. */
  readOnly?: boolean
}

/** A short version of the issue's page: chips, main properties, latest sources, checklist and the conversation, with links to the rest. */
export const IssueQuickViewBody = ({
  issue,
  options,
  now,
  today,
  onEdit,
  onChecklistEdit,
  sources,
  sourcesRefused,
  onAttach,
  onOpenSource,
  onRetrySource,
  idPrefix,
  highlightEntryId,
  editFailed = false,
  readOnly = false,
}: IssueQuickViewBodyProps) => {
  const t = useTranslations("issueDetail")
  const { checklistItems: checklist } = issue
  const openItems = checklist.filter((item) => item.doneAt === null)
  const href = issueHref(issue.id)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-1.5">
          <IssueChips issue={issue} now={now} />
        </div>
        <IssueVisibilityNote issue={issue} variant="inline" />
      </div>

      <div className="flex flex-col gap-2">
        <fieldset disabled={readOnly} className="contents">
          <IssuePropertySummary issue={issue} options={options} onEdit={onEdit} />
        </fieldset>
        {editFailed && <Callout tone="warning">{t("editError")}</Callout>}
        <Link href={href} className={LINK_CLASSES}>
          {t("drawer.allFields")}
        </Link>
      </div>

      {!readOnly && (
        <section className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle>
              {t("sources.title")}
              {sources.length > 0 && <span className="font-normal tracking-normal">{sources.length}</span>}
            </SectionTitle>
            <IssueAttachButton compact onAttach={onAttach} />
          </div>
          <IssueSourceList sources={sources} limit={RECENT_SOURCES} onOpenSource={onOpenSource} onRetrySource={onRetrySource} />
          {sourcesRefused > 0 && <p role="alert" className="text-xs text-red-700 dark:text-red-400">{t("sources.refused", { count: sourcesRefused })}</p>}
          {sources.length > RECENT_SOURCES && (
            <Link href={href} className={LINK_CLASSES}>
              {t("sources.allSources", { count: sources.length })}
            </Link>
          )}
        </section>
      )}

      <section className="flex flex-col gap-1">
        <SectionTitle>
          {t("checklist.title")}
          {checklist.length > 0 && (
            <span className="font-normal tracking-normal normal-case">
              {t("checklist.progressShort", {
                done: checklist.length - openItems.length,
                total: checklist.length,
              })}
            </span>
          )}
        </SectionTitle>
        <fieldset disabled={readOnly} className="contents">
          <IssueChecklist
            id={`${idPrefix}-${issue.id}-checklist`}
            items={checklist}
            people={options.people}
            onEdit={onChecklistEdit}
            now={now}
            today={today}
            variant="compact"
          />
        </fieldset>
      </section>

      <section aria-label={t("conversation.label")}>
        <IssueConversation
          id={`${idPrefix}-${issue.id}-conversation`}
          entries={issue.conversation}
          now={now}
          scrollable
          highlightEntryId={highlightEntryId}
        />
      </section>
    </div>
  )
}
