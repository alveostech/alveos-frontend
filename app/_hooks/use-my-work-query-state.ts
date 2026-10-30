import { parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs"
import { ISSUE_PRIORITIES } from "@/app/_lib/issues/types"

/** The chips picked on My work, kept in the URL. */
export const useMyWorkQueryState = () => {
  return useQueryStates(
    { department: parseAsInteger, priority: parseAsStringLiteral(ISSUE_PRIORITIES) },
    { history: "replace" },
  )
}
