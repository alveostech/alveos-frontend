import { parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs"
import { ISSUE_GROUPINGS, ISSUE_LAYOUTS, ISSUE_PRIORITIES } from "@/app/_lib/issues/types"

/** The layout, grouping and chips picked on a project's Issues tab, kept in the URL. */
export const useProjectIssuesQueryState = () => {
  return useQueryStates(
    {
      layout: parseAsStringLiteral(ISSUE_LAYOUTS).withDefault("board"),
      group: parseAsStringLiteral(ISSUE_GROUPINGS).withDefault("kind"),
      department: parseAsInteger,
      priority: parseAsStringLiteral(ISSUE_PRIORITIES),
      assignee: parseAsInteger,
      type: parseAsInteger,
    },
    { history: "replace" },
  )
}
