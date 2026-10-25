"use client"

import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { IssueDrawer } from "./IssueDrawer"

/** The issue drawer for whatever issue (and source to review) the URL names; render it once on a page whose items open issues. */
export const UrlIssueDrawer = () => {
  const { issueId, sourceId, closeIssue, clearSource } = useIssueDrawerQueryState()
  return <IssueDrawer issueId={issueId} onClose={closeIssue} sourceId={sourceId} onSourceHandled={clearSource} />
}
