"use client"

import { useEffect, useState, type KeyboardEvent } from "react"
import { Drawer } from "@/app/_components/dialog/Drawer"
import { SourceReviewDrawer } from "@/app/_components/source-review/SourceReviewDrawer"
import { draftIssueReply } from "@/app/_lib/issues/issue-ai"
import { uploadIssueAttachment } from "@/app/_lib/issues/issue-attachments"
import type { IssueDetail } from "@/app/_lib/issues/types"
import { useIssueDetail, type IssueDetailData } from "@/app/_lib/issues/use-issue-detail"
import { useIssueSources } from "@/app/_lib/issues/use-issue-sources"
import { useLocalIssue } from "@/app/_lib/issues/use-local-issue"
import { IssueComposer } from "./IssueComposer"
import { CopyLinkButton, IssueQuickViewBody, OpenFullPageButton, openIssuePage } from "./IssueQuickView"
import { PinIssueButton } from "./PinIssueButton"
import { useIssueManageActions } from "./use-issue-manage-actions"
import { useSourceReviewDrawer } from "./use-source-review-drawer"

type IssueDrawerProps = {
  /** The issue to show, or `null` when the drawer is closed. */
  issueId: number | null
  onClose: () => void
  /** A source of the issue whose review opens as soon as the issue is loaded (e.g. from My work). */
  sourceId?: number | null
  /** The review of `sourceId` was opened (or the source wasn't found): the parent can forget it. */
  onSourceHandled?: () => void
  /** Called with the drawer's copy of the issue whenever it changes, e.g. to see its required fields filled in. */
  onIssueChange?: (issue: IssueDetail) => void
}

/**
 * An issue at a glance, over the board or list it was opened from. Opens once
 * its data is loaded, and keeps showing it while it slides out. Property edits,
 * messages, the checklist and sources (reviewed in the background) are saved.
 * Share and move are there with department access; a move closes the drawer.
 * ⌘/Ctrl + Enter opens the full page in a new tab.
 */
export const IssueDrawer = ({ issueId, onClose, sourceId = null, onSourceHandled, onIssueChange }: IssueDrawerProps) => {
  const { data, reload } = useIssueDetail(issueId)
  // The last issue shown, kept through the exit animation.
  const [shown, setShown] = useState<IssueDetailData | null>(null)
  if (data && data !== shown) {
    setShown(data)
  }

  const open = issueId !== null && data !== null
  // Lives here rather than in the body: the composer is in the drawer's footer.
  const local = useLocalIssue(shown?.issue ?? null, true)
  const { issue } = local
  const sources = useIssueSources(shown && !shown.readOnly ? issue : null, reload)
  const sourceReview = useSourceReviewDrawer(issue, sources)
  const actions = useIssueManageActions({
    issue: open && shown?.departmentAccess ? shown.issue : null,
    idPrefix: "issue-drawer",
    compact: true,
    onShared: reload,
    onMoved: onClose,
  })

  // A source asked for in the URL opens its review once the issue and its sources are in.
  const requested = sourceId === null ? undefined : sources.sources.find((item) => item.id === sourceId)
  useEffect(() => {
    if (sourceId === null || !open || !sources.loaded) {
      return
    }
    if (requested) {
      sourceReview.openReview(requested)
    }
    onSourceHandled?.()
  }, [sourceId, open, sources.loaded, requested, sourceReview, onSourceHandled])

  useEffect(() => {
    if (issue) {
      onIssueChange?.(issue)
    }
  }, [issue, onIssueChange])

  const handleKeyDown = (event: KeyboardEvent) => {
    if (issue && event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      openIssuePage(issue.id)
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
              <PinIssueButton issueId={issue.id} title={issue.title} />
              <OpenFullPageButton issueId={issue.id} />
              <CopyLinkButton issueId={issue.id} />
              {actions.buttons}
            </>
          )
        }
        footer={
          issue && (
            <div className="w-full" onKeyDown={handleKeyDown}>
              <IssueComposer
                key={issue.id}
                id="issue-drawer-composer"
                requester={issue.requester.name}
                variant="compact"
                people={shown?.options.people}
                onSend={local.send}
                onUpload={(file) => uploadIssueAttachment(issue.id, file)}
                onDraft={shown?.readOnly ? undefined : () => draftIssueReply(issue.id)}
              />
            </div>
          )
        }
      >
        {/* Catches the shortcut anywhere in the body; the footer has its own handler. */}
        <div onKeyDown={handleKeyDown}>
          {issue && shown && (
            <IssueQuickViewBody
              key={issue.id}
              idPrefix="issue-drawer"
              issue={issue}
              options={shown.options}
              now={shown.now}
              today={shown.today}
              onEdit={local.edit}
              onChecklistEdit={local.editChecklist}
              sources={sources.sources}
              sourcesRefused={sources.refused}
              onAttach={(files) => void sources.attach(files)}
              onOpenSource={sourceReview.openReview}
              onRetrySource={(source) => void sources.retry(source.id)}
              editFailed={local.editFailed}
              readOnly={shown.readOnly}
            />
          )}
        </div>
      </Drawer>
      {/* Beside the issue's drawer, not in it, so its events don't reach the drawer's handlers. */}
      <SourceReviewDrawer {...sourceReview.drawerProps} />
      {actions.modals}
    </>
  )
}
