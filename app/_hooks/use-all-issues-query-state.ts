import { parseAsStringLiteral, useQueryStates } from "nuqs"
import { ISSUE_LAYOUTS } from "@/app/_lib/issues/types"

/** The layout picked on All issues, kept in the URL. A table by default: issues from every department share no columns. */
export const useAllIssuesQueryState = () => {
  return useQueryStates({ layout: parseAsStringLiteral(ISSUE_LAYOUTS).withDefault("list") }, { history: "replace" })
}
