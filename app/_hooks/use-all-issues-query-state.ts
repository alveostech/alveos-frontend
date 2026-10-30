import { parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs"
import { ISSUE_LAYOUTS, ISSUE_PRIORITIES } from "@/app/_lib/issues/types"

/** The layout and chips picked on All issues, kept in the URL. A table by default: issues from every department share no columns. */
export const useAllIssuesQueryState = () => {
  return useQueryStates(
    {
      layout: parseAsStringLiteral(ISSUE_LAYOUTS).withDefault("list"),
      department: parseAsInteger,
      priority: parseAsStringLiteral(ISSUE_PRIORITIES),
      assignee: parseAsInteger,
      type: parseAsInteger,
    },
    { history: "replace" },
  )
}
