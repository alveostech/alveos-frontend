// Issue domain types, modelled on the design decisions document. The API has
// no issue endpoints yet: these stand in for the generated SDK types until then.

/** Fixed system field, never customised: SLA and sorting depend on it. */
export const ISSUE_PRIORITIES = ["urgent", "high", "medium", "low"] as const
export type IssuePriority = (typeof ISSUE_PRIORITIES)[number]

/** What a department's status means to the platform, whatever its name. */
export type IssueStatusKind = "open" | "waiting" | "done"

export type IssueStatus = {
  id: number
  name: string
  kind: IssueStatusKind
}

export type IssueTypeColor = "zinc" | "red" | "orange" | "amber" | "green" | "cyan" | "blue" | "violet"

/** Defined per department by its admins; shown as a coloured badge. */
export type IssueType = {
  id: number
  name: string
  color: IssueTypeColor
}

export type IssueRef = {
  id: number
  title: string
}

export type Issue = IssueRef & {
  priority: IssuePriority
  type: IssueType
  status: IssueStatus
  /** The home department, fixed at creation. */
  department: { id: number, name: string }
  project: { id: number, name: string } | null
  /** Local calendar date, YYYY-MM-DD. */
  due: string | null
  /** Shared with the current user from outside their access. */
  sharedWithMe: boolean
}

/**
 * The clock of a type with SLA switched on: the next target and when it is due.
 * Counted 24/7, paused while the issue is in a Waiting status.
 */
export type IssueSla = {
  target: "firstResponse" | "resolution"
  /** ISO date-time the target is due; past it, the SLA is breached. */
  dueAt: string
  paused: boolean
}

/** An issue as a department's board and list show it: who works on it, its SLA and follow-ups. */
export type BoardIssue = Issue & {
  assignee: { id: number, name: string } | null
  sla: IssueSla | null
  checklist: { done: number, total: number }
  /** People the issue was shared with from outside its department. */
  sharedWith: number
  /** ISO date-time of the last change. */
  updatedAt: string
}

/** A follow-up inside an issue, with an owner, a due date and a reminder. */
export type ChecklistItem = {
  id: number
  text: string
  done: boolean
  /** Local calendar date, YYYY-MM-DD. */
  due: string | null
  /** ISO date-time of the reminder email. */
  reminderAt: string | null
  issue: IssueRef
}

export const ISSUE_LAYOUTS = ["board", "list"] as const
export type IssueLayout = (typeof ISSUE_LAYOUTS)[number]

/** Saved filters on a department's issues: personal, or shared by its admins with the department. */
export type SavedView = {
  /** URL-safe, used in the `view` query parameter. */
  id: string
  name: string
  sharedWithDepartment: boolean
}

export type SourceKind = "video" | "audio" | "document"

/** Evidence uploaded to an issue (a call, an email thread), whose change set awaits review. */
export type Source = {
  id: number
  title: string
  kind: SourceKind
  proposedChanges: number
  issue: IssueRef
}
