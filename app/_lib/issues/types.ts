export const ISSUE_STATUSES = ["todo", "progress", "review", "done"] as const
export type IssueStatus = (typeof ISSUE_STATUSES)[number]

export const ISSUE_PRIORITIES = ["urgent", "high", "medium", "low"] as const
export type IssuePriority = (typeof ISSUE_PRIORITIES)[number]

/** Whether the issue is still being worked on, and how it was closed. */
export type IssueState = "open" | "closed" | "not_planned"

export const LABEL_COLORS = [
  "red",
  "orange",
  "yellow",
  "green",
  "teal",
  "blue",
  "purple",
  "pink",
  "grey",
] as const
export type LabelColor = (typeof LABEL_COLORS)[number]

export type IssueLabel = { name: string, color: LabelColor }

export type ChecklistTask = { id: string, text: string, done: boolean }

export const ISSUE_TEMPLATES = ["bug", "feature", "task"] as const
export type IssueTemplateId = (typeof ISSUE_TEMPLATES)[number]

/** What changed, kept structured so the timeline can be translated at render. */
export type IssueEvent =
  | { type: "created", status: IssueStatus }
  | { type: "status", to: IssueStatus }
  | { type: "priority", to: IssuePriority | null }
  | { type: "assigned", name: string }
  | { type: "unassigned", name: string }
  | { type: "reassigned", name: string }
  | { type: "accepted" }
  | { type: "renamed", title: string }
  | { type: "description" }
  | { type: "state", to: IssueState }
  | { type: "effort", hours: number | null }
  | { type: "spent", hours: number | null }
  | { type: "start", date: string | null }
  | { type: "due", date: string | null }
  | { type: "labelAdded", name: string }
  | { type: "labelRemoved", name: string }
  | { type: "drop", name: string | null }
  | { type: "taskDone", text: string }
  | { type: "tasksAdded", count: number }
  | { type: "template", template: IssueTemplateId }

export type IssueActivity = { id: string, at: number, who: string } & (
  | { kind: "comment", text: string }
  | { kind: "event", event: IssueEvent }
)

export type Issue = {
  /** The issue number shown as `#123` — unique, never reused. */
  id: number
  title: string
  /** Markdown. */
  body: string
  status: IssueStatus
  priority: IssuePriority | null
  labels: string[]
  assignees: string[]
  /** Assignees who took the issue on; the others still have to accept or reassign it. */
  accepted: string[]
  /** Estimated hours. */
  effort: number | null
  /** Hours actually spent. */
  spent: number | null
  state: IssueState
  /** `YYYY-MM-DD`. */
  start: string | null
  /** `YYYY-MM-DD`. */
  due: string | null
  drop: string | null
  tasks: ChecklistTask[]
  createdAt: number
  updatedAt: number
  closedAt: number | null
  createdBy: string
  activity: IssueActivity[]
}

/** A release batch: issues are allocated to a drop and closed together. */
export type Drops = { current: string | null, list: string[] }

export type IssueMeta = {
  team: string[]
  labels: IssueLabel[]
  drops: Drops
}
