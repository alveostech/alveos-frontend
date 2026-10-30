import type { AppliedFilter, FilterOperator } from "@/app/_components/add-filter-popover/AddFilterPopover"
import type client from "@/sdk/client"

/** A structured filter as the issue listings take it. */
export type IssueApiFilter = NonNullable<Parameters<typeof client.issues.listDepartmentIssues>[0]["filters"]>[number]

type IssueApiField = IssueApiFilter["field"]

// The "+ Filter" fields the API can filter by, under the same ids. Projects aren't there yet:
// they're left out rather than refused by the API.
const API_FIELDS: readonly IssueApiField[] = ["assignee", "type", "priority", "status", "label", "due"]

/** A custom field's id in "+ Filter" and in the API's filters; only a department's listing takes them. */
export const customFilterId = (fieldId: number) => `custom:${fieldId}`

const API_OPERATORS: Record<FilterOperator, IssueApiFilter["operator"]> = {
  isAnyOf: "IS_ANY_OF",
  isNoneOf: "IS_NONE_OF",
  contains: "CONTAINS",
  before: "BEFORE",
  after: "AFTER",
  between: "BETWEEN",
}

const isApiField = (id: string): id is IssueApiField => (API_FIELDS as readonly string[]).includes(id) || id.startsWith("custom:")

/** The filters added with "+ Filter", as the API takes them: same field ids, option ids as values. */
export const toApiFilters = (applied: AppliedFilter[]): IssueApiFilter[] =>
  applied.flatMap(({ field, operator, values }) =>
    isApiField(field.id) ? [{ field: field.id, operator: API_OPERATORS[operator], values }] : [])

/** Whether a "+ Filter" field can be sent to the API: the others are hidden where issues come from it. */
export const isApiFilterField = isApiField
