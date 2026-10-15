import type { Issue, IssuePriority, IssueStatus } from "./types"
import { authorOf, mentionsName } from "./mentions"

/*
 * The filter syntax typed in the issues search bar: free words, `#123`, and
 * `field:value` terms (`label:bug`, `assignee:@me`, `status:"in progress"`,
 * `due:overdue`…). A leading `-` negates a term, and a comma lists
 * alternatives (`priority:urgent,high`). Every term must match.
 */

export type QueryTerm =
  | { kind: "text", text: string }
  | { kind: "field", negated: boolean, key: string, value: string }

/** What a query needs besides the issue itself. */
export type QueryContext = {
  me: string
  stars: ReadonlySet<number>
  currentDrop: string | null
  /** Epoch ms — passed in so filtering stays pure. */
  now: number
  /** Tickets waiting for a decision the signed-in user can give, for `approval:@me`. */
  awaitingMyApproval?: ReadonlySet<number>
}

const STATUS_ALIASES: Record<IssueStatus, string[]> = {
  todo: ["todo", "to do", "da fare"],
  progress: ["progress", "in progress", "in corso"],
  review: ["review", "in review"],
  done: ["done", "released", "rilasciato"],
}

const PRIORITY_ALIASES: Record<IssuePriority, string[]> = {
  urgent: ["urgent", "urgente"],
  high: ["high", "alta"],
  medium: ["medium", "media"],
  low: ["low", "bassa"],
}

const TERM_PATTERN = /(-?)([a-zA-Z]+):(?:"([^"]*)"|(\S+))|"([^"]*)"|(\S+)/g

export const parseQuery = (query: string): QueryTerm[] => {
  const terms: QueryTerm[] = []
  for (const match of query.matchAll(TERM_PATTERN)) {
    if (match[2]) {
      terms.push({
        kind: "field",
        negated: match[1] === "-",
        key: match[2].toLowerCase(),
        value: (match[3] ?? match[4]).toLowerCase(),
      })
    } else {
      terms.push({ kind: "text", text: (match[5] ?? match[6]).toLowerCase() })
    }
  }
  return terms
}

const DAY_MS = 24 * 60 * 60 * 1000

export const startOfDay = (ms: number) => {
  const date = new Date(ms)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** `YYYY-MM-DD` in local time. */
export const isoDay = (ms: number) => {
  const date = new Date(ms)
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

export const parseDay = (day: string) => new Date(`${day}T00:00`).getTime()

export const addDays = (ms: number, days: number) => ms + days * DAY_MS

export const endOfMonth = (ms: number, monthsAhead = 0) => {
  const date = new Date(ms)
  return new Date(date.getFullYear(), date.getMonth() + 1 + monthsAhead, 0).getTime()
}

/** Matches a due date against `overdue`, `today`, `week`, `month`, `nextmonth`, `none`, `any` or an exact day. */
export const dueMatches = (due: string | null, value: string, now: number) => {
  if (value === "none") {
    return !due
  }
  if (!due) {
    return false
  }
  const day = parseDay(due)
  const today = startOfDay(now)
  const dueDate = new Date(day)
  const todayDate = new Date(today)
  switch (value) {
    case "overdue":
      return day < today
    case "today":
      return day === today
    case "week":
      return day >= today && day < addDays(today, 7)
    case "month":
      return (
        dueDate.getFullYear() === todayDate.getFullYear() &&
        dueDate.getMonth() === todayDate.getMonth()
      )
    case "nextmonth": {
      const next = new Date(todayDate.getFullYear(), todayDate.getMonth() + 1, 1)
      return (
        dueDate.getFullYear() === next.getFullYear() &&
        dueDate.getMonth() === next.getMonth()
      )
    }
    case "any":
      return true
    default:
      return due === value
  }
}

export const isOverdue = (issue: Issue, now: number) =>
  issue.state === "open" && dueMatches(issue.due, "overdue", now)

const matchesText = (issue: Issue, text: string) => {
  const number = text.replace(/^#/, "")
  return (
    issue.title.toLowerCase().includes(text) ||
    String(issue.id) === number ||
    issue.body.toLowerCase().includes(text)
  )
}

const matchesField = (
  issue: Issue,
  key: string,
  value: string,
  context: QueryContext,
): boolean => {
  const me = context.me.toLowerCase()
  switch (key) {
    case "status":
      return STATUS_ALIASES[issue.status].includes(value)
    case "priority":
    case "prio":
      return !!issue.priority && PRIORITY_ALIASES[issue.priority].includes(value)
    case "label":
      return issue.labels.some((label) => label.toLowerCase() === value)
    case "assignee": {
      const name = value === "@me" ? me : value
      return issue.assignees.some((assignee) => assignee.toLowerCase() === name)
    }
    case "author": {
      const name = value === "@me" ? me : value
      return authorOf(issue).toLowerCase() === name
    }
    case "mentions": {
      const name = value === "@me" ? context.me : value.replace(/^@/, "")
      return mentionsName(issue, name)
    }
    case "is":
      switch (value) {
        case "open":
          return issue.state === "open"
        case "closed":
          return issue.state !== "open"
        case "not_planned":
          return issue.state === "not_planned"
        case "starred":
          return context.stars.has(issue.id)
        default:
          return false
      }
    case "no":
      switch (value) {
        case "assignee":
          return issue.assignees.length === 0
        case "label":
          return issue.labels.length === 0
        case "priority":
          return !issue.priority
        case "effort":
          return !(issue.effort && issue.effort > 0)
        case "due":
          return !issue.due
        default:
          return false
      }
    case "stage":
      return issue.ticket.stage === value.replaceAll(" ", "_")
    case "type":
      return issue.ticket.type === value.replaceAll(" ", "_")
    case "approval":
      return value === "@me"
        ? !!context.awaitingMyApproval?.has(issue.id)
        : issue.ticket.stage === "approval" && issue.ticket.approval?.status === value
    case "drop":
      if (value === "current") {
        return !!issue.drop && issue.drop === context.currentDrop
      }
      if (value === "none") {
        return !issue.drop
      }
      return (issue.drop ?? "").toLowerCase() === value
    case "due":
      return dueMatches(issue.due, value, context.now)
    case "created": {
      const match = /^(\d+)([hd])$/.exec(value)
      if (!match) {
        return false
      }
      const unit = match[2] === "h" ? 60 * 60 * 1000 : DAY_MS
      return context.now - issue.createdAt <= Number(match[1]) * unit
    }
    case "effort": {
      const match = /^(>=|<=|>|<)?(\d+(?:\.\d+)?)$/.exec(value)
      if (!match) {
        return true
      }
      const limit = Number(match[2])
      const effort = issue.effort ?? 0
      switch (match[1]) {
        case ">":
          return effort > limit
        case "<":
          return effort < limit
        case ">=":
          return effort >= limit
        case "<=":
          return effort <= limit
        default:
          return effort === limit
      }
    }
    default:
      // Unknown fields don't filter anything out, so a typo shows everything instead of nothing.
      return true
  }
}

const matchesTerm = (issue: Issue, term: QueryTerm, context: QueryContext) => {
  if (term.kind === "text") {
    return matchesText(issue, term.text)
  }
  const matched = term.value
    .split(",")
    .some((value) => matchesField(issue, term.key, value, context))
  return term.negated ? !matched : matched
}

export const filterIssues = (
  issues: Issue[],
  query: string,
  context: QueryContext,
): Issue[] => {
  const terms = parseQuery(query)
  return issues.filter((issue) =>
    terms.every((term) => matchesTerm(issue, term, context)),
  )
}

/** Values a new issue should start with so it shows up in the view it was created from. */
export const defaultsFromQuery = (
  query: string,
  context: QueryContext,
): Partial<Pick<Issue, "labels" | "priority" | "assignees" | "accepted" | "drop" | "due">> => {
  const defaults: ReturnType<typeof defaultsFromQuery> = {}
  const today = startOfDay(context.now)
  for (const term of parseQuery(query)) {
    if (term.kind !== "field" || term.negated) {
      continue
    }
    const value = term.value
    switch (term.key) {
      case "label":
        defaults.labels = [...(defaults.labels ?? []), value]
        break
      case "priority":
      case "prio": {
        const priority = (Object.keys(PRIORITY_ALIASES) as IssuePriority[]).find(
          (id) => PRIORITY_ALIASES[id].includes(value),
        )
        if (priority) {
          defaults.priority = priority
        }
        break
      }
      case "assignee":
        if (value === "@me" && context.me) {
          defaults.assignees = [context.me]
          defaults.accepted = [context.me]
        }
        break
      case "drop":
        if (value === "current" && context.currentDrop) {
          defaults.drop = context.currentDrop
        }
        break
      case "due":
        if (value === "today") {
          defaults.due = isoDay(today)
        } else if (value === "week") {
          defaults.due = isoDay(addDays(today, 6))
        } else if (value === "month") {
          defaults.due = isoDay(endOfMonth(today))
        } else if (value === "nextmonth") {
          defaults.due = isoDay(endOfMonth(today, 1))
        } else if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
          defaults.due = value
        }
        break
    }
  }
  return defaults
}
