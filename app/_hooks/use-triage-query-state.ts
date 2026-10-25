import { parseAsInteger, useQueryStates } from "nuqs"

/** The department Needs triage is narrowed to (e.g. from a department's triage banner), kept in the URL. */
export const useTriageQueryState = () => {
  return useQueryStates({ department: parseAsInteger }, { history: "replace" })
}
