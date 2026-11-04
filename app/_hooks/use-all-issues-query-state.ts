import { parseAsBoolean, parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs"
import { ISSUE_LAYOUTS, ISSUE_PRIORITIES } from "@/app/_lib/issues/types"

/**
 * The layout and chips picked on All issues, kept in the URL. A table by default: issues from every
 * department share no columns. `status` and `open` narrow a picked department's issues: to one of its
 * statuses, or to those not in a Done status.
 */
export const useAllIssuesQueryState = () => {
  return useQueryStates(
    {
      layout: parseAsStringLiteral(ISSUE_LAYOUTS).withDefault("list"),
      department: parseAsInteger,
      project: parseAsInteger,
      priority: parseAsStringLiteral(ISSUE_PRIORITIES),
      status: parseAsInteger,
      open: parseAsBoolean,
    },
    { history: "replace" },
  )
}
