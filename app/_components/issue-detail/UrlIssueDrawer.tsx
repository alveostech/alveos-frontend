"use client"

import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import type { IssueDetail } from "@/app/_lib/issues/types"
import { IssueDrawer } from "./IssueDrawer"

type UrlIssueDrawerProps = {
  /** Called with the drawer's copy of the issue whenever it changes. */
  onIssueChange?: (issue: IssueDetail) => void
}

/** The issue drawer for whatever issue (and source to review) the URL names; render it once on a page whose items open issues. */
export const UrlIssueDrawer = ({ onIssueChange }: UrlIssueDrawerProps) => {
  const { issueId, sourceId, closeIssue, clearSource } = useIssueDrawerQueryState()
  return (
    <IssueDrawer
      issueId={issueId}
      onClose={closeIssue}
      sourceId={sourceId}
      onSourceHandled={clearSource}
      onIssueChange={onIssueChange}
    />
  )
}
