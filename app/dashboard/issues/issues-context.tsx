"use client"

import { createContext, useContext, type ReactNode } from "react"
import { IssueCard } from "@/app/_components/issue-card/IssueCard"
import type { ToastAction } from "@/app/_components/toast/Toast"
import type { IssuePrefs } from "@/app/_lib/issues/prefs-store"
import type { QueryContext } from "@/app/_lib/issues/query"
import type { Issue, IssueMeta, IssuePriority, IssueStatus } from "@/app/_lib/issues/types"

/** What every view of the issues page needs, provided once by `Issues`. */
export type IssuesPageContextValue = {
  issues: Issue[]
  meta: IssueMeta
  me: string
  now: number
  prefs: IssuePrefs
  stars: ReadonlySet<number>
  queryContext: QueryContext
  openIssueId: number | null
  /** Opens the issue — in the split pane when the view has one, else in the drawer. */
  openIssue: (id: number) => void
  closeIssue: () => void
  toggleStar: (id: number) => void
  isUnread: (issue: Issue) => boolean
  viewersOf: (id: number) => string[]
  showToast: (text: string, action?: ToastAction) => void
  /** Creates an issue that inherits the current view's filter, so it shows up there. */
  quickCreate: (input: { title: string, status: IssueStatus, priority?: IssuePriority }) => number
  /** Changes the status and says so, with the timeline entry. */
  moveToStatus: (issue: Issue, status: IssueStatus) => void
  setPriority: (issue: Issue, priority: IssuePriority | null) => void
  /** Switches view, optionally with a starting filter. */
  goToView: (viewId: string, options?: { query?: string, segment?: string }) => void
}

const IssuesPageContext = createContext<IssuesPageContextValue | null>(null)

export const IssuesPageProvider = ({ value, children }: { value: IssuesPageContextValue, children: ReactNode }) => (
  <IssuesPageContext.Provider value={value}>{children}</IssuesPageContext.Provider>
)

export const useIssuesPage = () => {
  const value = useContext(IssuesPageContext)
  if (!value) {
    throw new Error("useIssuesPage must be used inside IssuesPageProvider")
  }
  return value
}

/** `IssueCard` wired to the page: open, favourite, viewers. */
export const PageIssueCard = ({
  issue,
  footer,
  draggable = false,
  selected,
  children,
}: {
  issue: Issue
  footer?: ReactNode
  draggable?: boolean
  selected?: boolean
  children?: ReactNode
}) => {
  const page = useIssuesPage()
  return (
    <IssueCard
      issue={issue}
      labels={page.meta.labels}
      now={page.now}
      starred={page.stars.has(issue.id)}
      onToggleStar={() => page.toggleStar(issue.id)}
      onOpen={() => page.openIssue(issue.id)}
      viewers={page.viewersOf(issue.id)}
      footer={footer}
      draggable={draggable}
      selected={selected ?? page.openIssueId === issue.id}
    >
      {children}
    </IssueCard>
  )
}
