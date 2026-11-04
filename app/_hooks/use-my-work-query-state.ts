import { parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs"
import { ISSUE_LAYOUTS, ISSUE_PRIORITIES } from "@/app/_lib/issues/types"

/** The layout and chips picked on My work, kept in the URL. */
export const useMyWorkQueryState = () => {
  return useQueryStates(
    {
      layout: parseAsStringLiteral(ISSUE_LAYOUTS).withDefault("list"),
      department: parseAsInteger,
      project: parseAsInteger,
      priority: parseAsStringLiteral(ISSUE_PRIORITIES),
    },
    { history: "replace" },
  )
}
