import { parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs"

export const MENTIONS_FILTERS = ["all", "mentions", "shared"] as const
export type MentionsFilter = (typeof MENTIONS_FILTERS)[number]

/** The tab and the item selected on Mentions and shared, kept in the URL. */
export const useMentionsQueryState = () => {
  return useQueryStates(
    {
      show: parseAsStringLiteral(MENTIONS_FILTERS).withDefault("all"),
      item: parseAsInteger,
    },
    { history: "replace" },
  )
}
