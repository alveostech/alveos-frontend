"use client"

import type { KeyboardEvent } from "react"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { SourceReviewDrawer } from "@/app/_components/source-review/SourceReviewDrawer"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { draftIssueReply } from "@/app/_lib/issues/issue-ai"
import { uploadIssueAttachment } from "@/app/_lib/issues/issue-attachments"
import { useIssueDetail } from "@/app/_lib/issues/use-issue-detail"
import { useIssueSources } from "@/app/_lib/issues/use-issue-sources"
import { useLocalIssue } from "@/app/_lib/issues/use-local-issue"
import { IssueComposer } from "./IssueComposer"
import { CopyLinkButton, IssueQuickViewBody, OpenFullPageButton, openIssuePage } from "./IssueQuickView"
import { useIssueManageActions } from "./use-issue-manage-actions"
import { useSourceReviewDrawer } from "./use-source-review-drawer"

type IssueQuickViewPanelProps = {
  issueId: number
  /** A message to point out in the conversation, e.g. the one that mentioned the user. */
  highlightEntryId?: number
}

/**
 * The issue drawer's content as a panel in the page, e.g. the right side of a
 * split view: header with the issue's actions, scrolling body, composer at the
 * bottom. Like the drawer: everything is saved, sources included, and share and move
 * are there with department access. ⌘/Ctrl + Enter opens the full page in a new tab.
 */
export const IssueQuickViewPanel = ({ issueId, highlightEntryId }: IssueQuickViewPanelProps) => {
  const { data, loading, reload } = useIssueDetail(issueId)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const local = useLocalIssue(data?.issue ?? null, true)
  const { issue } = local
  const sources = useIssueSources(data && !data.readOnly ? issue : null, reload)
  const sourceReview = useSourceReviewDrawer(issue, sources)
  const actions = useIssueManageActions({
    issue: data?.departmentAccess ? data.issue : null,
    idPrefix: "issue-panel",
    compact: true,
    onShared: reload,
    // It may now be out of reach: the reload says so.
    onMoved: reload,
  })

  if (!data || !issue) {
    return showLoadingSkeleton ? (
      <div className="p-5">
        <Skeleton count={6} />
      </div>
    ) : null
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      openIssuePage(issue.id)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col" onKeyDown={handleKeyDown}>
      <header className="flex shrink-0 flex-wrap items-start gap-2.5 border-b border-black/8 px-5 py-3.5 dark:border-white/[.145]">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold break-words">{issue.title}</h2>
          <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
            {[issue.department.name, issue.project?.name].filter(Boolean).join(" · ")}
          </p>
        </div>
        <OpenFullPageButton issueId={issue.id} />
        <CopyLinkButton issueId={issue.id} />
        {actions.buttons}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <IssueQuickViewBody
          key={issue.id}
          idPrefix="issue-panel"
          issue={issue}
          options={data.options}
          now={data.now}
          today={data.today}
          onEdit={local.edit}
          onChecklistEdit={local.editChecklist}
          sources={sources.sources}
          sourcesRefused={sources.refused}
          onAttach={(files) => void sources.attach(files)}
          onOpenSource={sourceReview.openReview}
          onRetrySource={(source) => void sources.retry(source.id)}
          highlightEntryId={highlightEntryId}
          editFailed={local.editFailed}
          readOnly={data.readOnly}
        />
      </div>
      <footer className="shrink-0 border-t border-black/8 px-5 py-3 dark:border-white/[.145]">
        <IssueComposer
          key={issue.id}
          id="issue-panel-composer"
          requester={issue.requester.name}
          variant="compact"
          people={data.options.people}
          onSend={local.send}
          onUpload={(file) => uploadIssueAttachment(issue.id, file)}
          onDraft={data.readOnly ? undefined : () => draftIssueReply(issue.id)}
        />
      </footer>
      <SourceReviewDrawer {...sourceReview.drawerProps} />
      {actions.modals}
    </div>
  )
}
