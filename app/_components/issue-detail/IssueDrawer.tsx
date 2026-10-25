"use client"

import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react"
import Link from "next/link"
import { Check, ExternalLink, Link2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Drawer } from "@/app/_components/dialog/Drawer"
import { SourceReviewDrawer } from "@/app/_components/source-review/SourceReviewDrawer"
import type { ChecklistEdit, IssueDetail, IssueEdit, IssueEditOptions, IssueSource } from "@/app/_lib/issues/types"
import { useIssueDetail, type IssueDetailData } from "@/app/_lib/issues/use-issue-detail"
import { useLocalIssue } from "@/app/_lib/issues/use-local-issue"
import { IssueChecklist } from "./IssueChecklist"
import { IssueChips } from "./IssueChips"
import { IssueComposer } from "./IssueComposer"
import { IssueConversation } from "./IssueConversation"
import { IssuePropertySummary } from "./IssueProperties"
import { IssueAttachButton, IssueSourceList } from "./IssueSources"
import { IssueVisibilityNote } from "./IssueVisibilityNote"
import { useSourceReviewDrawer } from "./use-source-review-drawer"

/** Sources listed in the drawer, newest first; the page lists them all. */
const RECENT_SOURCES = 3

const COPIED_FOR_MS = 2000

const LINK_CLASSES = "text-xs text-zinc-500 underline-offset-2 hover:text-black hover:underline dark:text-zinc-400 dark:hover:text-zinc-50"

const issueHref = (issueId: number) => `/dashboard/issues/${issueId}`

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
    {children}
  </h3>
)

/** Copies the issue page's URL, confirming it on the button for a moment. */
const CopyLinkButton = ({ issueId }: { issueId: number }) => {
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

type IssueDrawerBodyProps = {
  /** The drawer's local copy of the issue. */
  issue: IssueDetail
  /** What the editable properties can be set to. */
  options: IssueEditOptions
  now: number
  today: string
  onEdit: (edit: IssueEdit) => void
  onChecklistEdit: (edit: ChecklistEdit) => void
  onAttach: (files: File[]) => void
  onOpenSource: (source: IssueSource) => void
}

/** The drawer's body: a short version of the issue's page, with links to the rest. */
const IssueDrawerBody = ({ issue, options, now, today, onEdit, onChecklistEdit, onAttach, onOpenSource }: IssueDrawerBodyProps) => {
  const t = useTranslations("issueDetail")
  const { checklistItems: checklist, sources } = issue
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
        <IssuePropertySummary issue={issue} options={options} onEdit={onEdit} />
        <Link href={href} className={LINK_CLASSES}>
          {t("drawer.allFields")}
        </Link>
      </div>

      <section className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <SectionTitle>
            {t("sources.title")}
            {sources.length > 0 && <span className="font-normal tracking-normal">{sources.length}</span>}
          </SectionTitle>
          <IssueAttachButton compact onAttach={onAttach} />
        </div>
        <IssueSourceList sources={sources} limit={RECENT_SOURCES} onOpenSource={onOpenSource} />
        {sources.length > RECENT_SOURCES && (
          <Link href={href} className={LINK_CLASSES}>
            {t("sources.allSources", { count: sources.length })}
          </Link>
        )}
      </section>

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
        <IssueChecklist
          id={`issue-drawer-${issue.id}-checklist`}
          items={checklist}
          people={options.people}
          onEdit={onChecklistEdit}
          now={now}
          today={today}
          variant="compact"
        />
      </section>

      <section aria-label={t("conversation.label")}>
        <IssueConversation id={`issue-drawer-${issue.id}-conversation`} entries={issue.conversation} now={now} scrollable />
      </section>
    </div>
  )
}

type IssueDrawerProps = {
  /** The issue to show, or `null` when the drawer is closed. */
  issueId: number | null
  onClose: () => void
  /** A source of the issue whose review opens as soon as the issue is loaded (e.g. from My work). */
  sourceId?: number | null
  /** The review of `sourceId` was opened (or the source wasn't found): the parent can forget it. */
  onSourceHandled?: () => void
}

/**
 * An issue at a glance, over the board or list it was opened from. Opens once
 * its data is loaded, and keeps showing it while it slides out. Its changes
 * (messages, checklist, sources and their reviews) stay local.
 * ⌘/Ctrl + Enter opens the full page in a new tab.
 */
export const IssueDrawer = ({ issueId, onClose, sourceId = null, onSourceHandled }: IssueDrawerProps) => {
  const t = useTranslations("issueDetail.drawer")
  const { data } = useIssueDetail(issueId)
  // The last issue shown, kept through the exit animation.
  const [shown, setShown] = useState<IssueDetailData | null>(null)
  if (data && data !== shown) {
    setShown(data)
  }

  const open = issueId !== null && data !== null
  // Lives here rather than in the body: the composer is in the drawer's footer.
  const local = useLocalIssue(shown?.issue ?? null)
  const { issue } = local
  const sourceReview = useSourceReviewDrawer(local)

  // A source asked for in the URL opens its review once the issue is in.
  useEffect(() => {
    if (sourceId === null || !open || !issue) {
      return
    }
    const source = issue.sources.find((item) => item.id === sourceId)
    if (source) {
      sourceReview.openReview(source)
    }
    onSourceHandled?.()
  }, [sourceId, open, issue, sourceReview, onSourceHandled])

  const openFullPage = () => {
    if (issue) {
      window.open(issueHref(issue.id), "_blank", "noopener")
    }
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      openFullPage()
    }
  }

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        title={issue?.title ?? ""}
        description={issue && [issue.department.name, issue.project?.name].filter(Boolean).join(" · ")}
        headerActions={
          issue && (
            <>
              <Button variant="secondary" size="sm" icon={ExternalLink} title={t("openFullPageHint")} onClick={openFullPage}>
                {t("openFullPage")}
              </Button>
              <CopyLinkButton issueId={issue.id} />
            </>
          )
        }
        footer={
          issue && (
            <div className="w-full" onKeyDown={handleKeyDown}>
              <IssueComposer key={issue.id} id="issue-drawer-composer" requester={issue.requester.name} variant="compact" onSend={local.send} />
            </div>
          )
        }
      >
        {/* Catches the shortcut anywhere in the body; the footer has its own handler. */}
        <div onKeyDown={handleKeyDown}>
          {issue && shown && (
            <IssueDrawerBody
              key={issue.id}
              issue={issue}
              options={shown.options}
              now={shown.now}
              today={shown.today}
              onEdit={local.edit}
              onChecklistEdit={local.editChecklist}
              onAttach={local.attach}
              onOpenSource={sourceReview.openReview}
            />
          )}
        </div>
      </Drawer>
      {/* Beside the issue's drawer, not in it, so its events don't reach the drawer's handlers. */}
      <SourceReviewDrawer {...sourceReview.drawerProps} />
    </>
  )
}
