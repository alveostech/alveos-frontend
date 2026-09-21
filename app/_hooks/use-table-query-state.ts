import { parseAsInteger, parseAsString, useQueryStates } from "nuqs"

export const useTableQueryState = () => {
  return useQueryStates(
    {
      page: parseAsInteger.withDefault(1),
      sorter: parseAsString,
    },
    { history: "replace" },
  )
}
