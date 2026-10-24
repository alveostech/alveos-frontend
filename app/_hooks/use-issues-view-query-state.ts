import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs"
import { ISSUE_LAYOUTS } from "@/app/_lib/issues/types"

/** Id of the unfiltered view, shown before the saved ones. */
export const ALL_ISSUES_VIEW = "all"

/** The issue view (a saved view's id) and layout picked on an issues page, kept in the URL. */
export const useIssuesViewQueryState = () => {
  return useQueryStates(
    {
      view: parseAsString.withDefault(ALL_ISSUES_VIEW),
      layout: parseAsStringLiteral(ISSUE_LAYOUTS).withDefault("board"),
    },
    { history: "replace" },
  )
}
