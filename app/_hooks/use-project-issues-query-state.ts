import { parseAsStringLiteral, useQueryStates } from "nuqs"
import { ISSUE_GROUPINGS, ISSUE_LAYOUTS } from "@/app/_lib/issues/types"

/** The layout and grouping picked on a project's Issues tab, kept in the URL. */
export const useProjectIssuesQueryState = () => {
  return useQueryStates(
    {
      layout: parseAsStringLiteral(ISSUE_LAYOUTS).withDefault("board"),
      group: parseAsStringLiteral(ISSUE_GROUPINGS).withDefault("kind"),
    },
    { history: "replace" },
  )
}
