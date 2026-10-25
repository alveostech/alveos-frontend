import { parseAsInteger, useQueryStates } from "nuqs"

/**
 * The issue open in the drawer, kept in the URL (`?issue=101`) so the link can
 * be shared, plus a source of it whose review should open right away
 * (`&source=301`). Opening pushes a history entry, so Back closes the drawer.
 */
export const useIssueDrawerQueryState = () => {
  const [{ issue: issueId, source: sourceId }, setQueryState] = useQueryStates({
    issue: parseAsInteger,
    source: parseAsInteger,
  })

  return {
    issueId,
    sourceId,
    openIssue: (id: number, source: number | null = null) => void setQueryState({ issue: id, source }, { history: "push" }),
    closeIssue: () => void setQueryState({ issue: null, source: null }, { history: "replace" }),
    /** Forgets the source once its review is open, so closing it doesn't reopen it. */
    clearSource: () => void setQueryState({ source: null }, { history: "replace" }),
  }
}
