// Issue domain types, modelled on the design decisions document. The API has
// no issue endpoints yet: these stand in for the generated SDK types until then.

/** Fixed system field, never customised: SLA and sorting depend on it. */
export const ISSUE_PRIORITIES = ["urgent", "high", "medium", "low"] as const
export type IssuePriority = (typeof ISSUE_PRIORITIES)[number]

/** What a department's status means to the platform, whatever its name. */
export const ISSUE_STATUS_KINDS = ["open", "waiting", "done"] as const
export type IssueStatusKind = (typeof ISSUE_STATUS_KINDS)[number]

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

/**
 * An optional organisation-level grouping of issues, across departments. Its
 * lead department is fixed; its issues are visible to its members only.
 */
export type Project = {
  id: number
  name: string
  leadDepartment: { id: number, name: string }
}

/** How a project is doing: late work, steady progress, no recent activity, or no issues yet. */
export type ProjectHealth = "atRisk" | "onTrack" | "quiet" | "empty"

/** A project as the projects list shows it: what it is, who is in it, how far along it is. */
export type ProjectSummary = Project & {
  description: string
  /** Local calendar date, YYYY-MM-DD. */
  endDate: string | null
  /** The departments its issues come from, lead first. */
  departments: { id: number, name: string }[]
  issueCounts: Record<IssueStatusKind, number>
  members: { id: number, name: string }[]
  health: ProjectHealth
  /** The assistant's one-line note on what needs attention, if anything. */
  insight: string | null
}

type DepartmentRef = { id: number, name: string }

/** Something late in a project: one of its issues, or a checklist item inside one. */
export type ProjectOverdueItem =
  | { kind: "issue", id: number, title: string, priority: IssuePriority, department: DepartmentRef, due: string }
  | { kind: "checklist", id: number, text: string, department: DepartmentRef, due: string }

/** One line of a project's activity log. */
export type ProjectActivity = {
  id: number
  actor: string
  /** ISO date-time. */
  at: string
} & (
  | { kind: "statusChanged", issueTitle: string, status: string }
  | { kind: "changesAccepted", count: number, sourceTitle: string }
  | { kind: "movedIntoProject", issueTitle: string }
  | { kind: "memberAdded", member: string, department: string }
)

/** A knowledge article linked to a project. */
export type LinkedArticle = {
  id: number
  title: string
  status: "published" | "draft"
}

/** What a project's Overview tab shows beyond its summary. */
export type ProjectOverview = {
  /** Local calendar date, YYYY-MM-DD. */
  startDate: string | null
  /** Issue counts per department the project's issues come from. */
  progress: { department: DepartmentRef, counts: Record<IssueStatusKind, number> }[]
  overdue: ProjectOverdueItem[]
  activity: ProjectActivity[]
  articles: LinkedArticle[]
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
