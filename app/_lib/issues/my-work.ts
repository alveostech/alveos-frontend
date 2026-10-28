import { ISSUE_PRIORITIES, type ChecklistItem, type Issue, type Source } from "./types"

export type MyWorkItem =
  | { kind: "issue", issue: Issue }
  | { kind: "checklist", item: ChecklistItem }

export type MyWorkGroups = {
  sources: Source[]
  overdue: MyWorkItem[]
  today: MyWorkItem[]
  /** Due later, or with no due date. */
  upcoming: MyWorkItem[]
}

/** A date as a local YYYY-MM-DD key, comparable as a string. */
export const toDateKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-")

/** The local midnight of a YYYY-MM-DD key. */
export const fromDateKey = (key: string) => {
  const [year, month, day] = key.split("-").map(Number)
  return new Date(year, month - 1, day)
}

const dueOf = (entry: MyWorkItem) => (entry.kind === "issue" ? entry.issue.due : entry.item.due)

// Checklist items have no priority: they come after the issues due the same day.
const rankOf = (entry: MyWorkItem) =>
  entry.kind === "issue" ? ISSUE_PRIORITIES.indexOf(entry.issue.priority) : ISSUE_PRIORITIES.length

// Earliest due first, no due date last; then by priority.
const compareItems = (a: MyWorkItem, b: MyWorkItem) => {
  const dueA = dueOf(a)
  const dueB = dueOf(b)
  if (dueA !== dueB) {
    if (dueA === null) {
      return 1
    }
    if (dueB === null) {
      return -1
    }
    return dueA < dueB ? -1 : 1
  }
  return rankOf(a) - rankOf(b)
}

/**
 * Splits what is assigned to the user into My work's groups, by due date
 * against `today` (a YYYY-MM-DD key). Closed issues and done checklist items
 * are left out.
 */
export const groupMyWork = (
  data: { issues: Issue[], checklistItems: ChecklistItem[], sources: Source[] },
  today: string,
): MyWorkGroups => {
  const items: MyWorkItem[] = [
    ...data.issues
      .filter((issue) => issue.status.kind !== "DONE")
      .map((issue): MyWorkItem => ({ kind: "issue", issue })),
    ...data.checklistItems
      .filter((item) => !item.done)
      .map((item): MyWorkItem => ({ kind: "checklist", item })),
  ].sort(compareItems)

  return {
    sources: data.sources,
    overdue: items.filter((entry) => {
      const due = dueOf(entry)
      return due !== null && due < today
    }),
    today: items.filter((entry) => dueOf(entry) === today),
    upcoming: items.filter((entry) => {
      const due = dueOf(entry)
      return due === null || due > today
    }),
  }
}
