import { parseAsStringLiteral, useQueryStates } from "nuqs"
import { ISSUE_LAYOUTS } from "@/app/_lib/issues/types"

/** How a project's issues from several departments are grouped: by status kind, or one row per department. */
export const PROJECT_ISSUE_GROUPS = ["kind", "department"] as const
export type ProjectIssueGroup = (typeof PROJECT_ISSUE_GROUPS)[number]

/** The layout and grouping picked on a project's Issues tab, kept in the URL. */
export const useProjectIssuesQueryState = () => {
  return useQueryStates(
    {
      layout: parseAsStringLiteral(ISSUE_LAYOUTS).withDefault("board"),
      group: parseAsStringLiteral(PROJECT_ISSUE_GROUPS).withDefault("kind"),
    },
    { history: "replace" },
  )
}
