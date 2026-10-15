import { parseQuery } from "./query"
import { ISSUE_PRIORITIES, ISSUE_STATUSES, type IssuePriority, type IssueStatus } from "./types"

export const VIEW_DUE_OPTIONS = ["today", "week", "month", "overdue", "none"] as const
export type ViewDue = (typeof VIEW_DUE_OPTIONS)[number]

/** `@me`, `@none` (no one) or a team member's name. */
export type ViewAssignee = string

/**
 * A saved view's filter as the people picking it see it: plain choices,
 * no query syntax. Views still store a query string; these two functions
 * translate between the two.
 */
export type ViewFilter = {
  statuses: IssueStatus[]
  priorities: IssuePriority[]
  labels: string[]
  assignee: ViewAssignee | null
  due: ViewDue | null
  /** Terms the form has no field for (from older views), kept as they are. */
  rest: string
}

export const EMPTY_VIEW_FILTER: ViewFilter = { statuses: [], priorities: [], labels: [], assignee: null, due: null, rest: "" }

const quote = (value: string) => (/[\s,"]/.test(value) ? `"${value.replaceAll('"', "")}"` : value)

export const viewFilterToQuery = (filter: ViewFilter): string =>
  [
    filter.statuses.length > 0 && `status:${filter.statuses.join(",")}`,
    filter.priorities.length > 0 && `priority:${filter.priorities.join(",")}`,
    filter.labels.length > 0 && `label:${filter.labels.map(quote).join(",")}`,
    filter.assignee === "@none" ? "no:assignee" : filter.assignee && `assignee:${quote(filter.assignee)}`,
    filter.due && `due:${filter.due}`,
    filter.rest,
  ]
    .filter(Boolean)
    .join(" ")
    .trim()

const isOneOf = <T extends string>(list: readonly T[], value: string): value is T => (list as readonly string[]).includes(value)

/** Reads a stored query back into form choices. Names are matched case-insensitively against `team` and `labels`. */
export const viewFilterFromQuery = (query: string, team: string[], labels: string[]): ViewFilter => {
  const filter: ViewFilter = { ...EMPTY_VIEW_FILTER, statuses: [], priorities: [], labels: [] }
  const rest: string[] = []
  const byName = (names: string[], value: string) => names.find((name) => name.toLowerCase() === value)
  for (const term of parseQuery(query)) {
    if (term.kind === "field" && !term.negated) {
      const values = term.value.split(",")
      if (term.key === "status" && values.every((value) => isOneOf(ISSUE_STATUSES, value))) {
        filter.statuses.push(...(values as IssueStatus[]))
        continue
      }
      if (term.key === "priority" && values.every((value) => isOneOf(ISSUE_PRIORITIES, value))) {
        filter.priorities.push(...(values as IssuePriority[]))
        continue
      }
      if (term.key === "label" && values.every((value) => byName(labels, value))) {
        filter.labels.push(...values.map((value) => byName(labels, value) as string))
        continue
      }
      if (term.key === "assignee" && values.length === 1 && !filter.assignee) {
        const name = term.value === "@me" ? "@me" : byName(team, term.value)
        if (name) {
          filter.assignee = name
          continue
        }
      }
      if (term.key === "no" && term.value === "assignee" && !filter.assignee) {
        filter.assignee = "@none"
        continue
      }
      if (term.key === "due" && isOneOf(VIEW_DUE_OPTIONS, term.value) && !filter.due) {
        filter.due = term.value
        continue
      }
    }
    rest.push(
      term.kind === "text"
        ? quote(term.text)
        : `${term.negated ? "-" : ""}${term.key}:${quote(term.value)}`,
    )
  }
  return { ...filter, rest: rest.join(" ") }
}
