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
  | { type: "stage", from: TicketStage, to: TicketStage, reason?: WaitReason, note?: string }
  | { type: "approvalStarted", rule: string, round: number }
  | {
      type: "approvalDecision"
      level: number
      outcome: ApprovalOutcome
      channel: ApprovalChannel
      note: string
      onBehalfOf: string | null
    }
  | { type: "approvalInvalidated", field: TicketFieldName }
  | { type: "approvalReminder", level: number, names: string[] }
  | { type: "approvalEscalated", level: number, names: string[] }
  | { type: "approvalAutoApproved", level: number }
  | { type: "group", to: string, note: string }
  | { type: "ticketField", field: TicketFieldName, value: string | null }
  | { type: "slaWarning", metric: SlaMetric }
  | { type: "slaBreached", metric: SlaMetric }
  | { type: "linked", id: number }

/** Work someone logged on the issue. */
export type TimeEntry = { id: string, who: string, at: number, hours: number, note: string }

export type IssueActivity = { id: string, at: number, who: string } & (
  /** `internal` comments are notes for the team; the others are replies the requester sees. */
  | { kind: "comment", text: string, internal?: boolean }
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
  /** Hours actually spent: the total of `timeLog`, never typed in by hand. */
  spent: number | null
  timeLog: TimeEntry[]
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
  /** Append-only: the timeline, the SLA timers and the counters all read from it. */
  activity: IssueActivity[]
  ticket: TicketData
}

/** A release batch: issues are allocated to a drop and closed together. */
export type Drops = { current: string | null, list: string[] }

export type IssueMeta = {
  team: string[]
  labels: IssueLabel[]
  drops: Drops
}

/* ---------- help-desk lifecycle ---------- */

export const TICKET_TYPES = ["incident", "service_request", "question", "change", "problem"] as const
export type TicketType = (typeof TICKET_TYPES)[number]

/** `external` tickets come from a customer, who sees them too; `internal` ones stay between colleagues. */
export const TICKET_AUDIENCES = ["internal", "external"] as const
export type TicketAudience = (typeof TICKET_AUDIENCES)[number]

/** Where the ticket is in its lifecycle — who holds it is `group` and `assignees`. */
export const TICKET_STAGES = [
  "new",
  "triage",
  "approval",
  "in_progress",
  "waiting",
  "resolved",
  "closed",
  "rejected",
] as const
export type TicketStage = (typeof TICKET_STAGES)[number]

/** Why a ticket is waiting; `requester` means an approver asked for changes. */
export const WAIT_REASONS = ["customer", "vendor", "planned_change", "requester"] as const
export type WaitReason = (typeof WAIT_REASONS)[number]

export const TICKET_LEVELS = ["high", "medium", "low"] as const
export type TicketLevel = (typeof TICKET_LEVELS)[number]

export type ApprovalOutcome = "approved" | "rejected" | "changes_requested"
export type ApprovalChannel = "web" | "email" | "mobile"
export type ApprovalPolicy = "all" | "any" | "quorum"
export type SlaMetric = "first_response" | "resolution"

/** Who acts in the log when no person did: timers, escalations, automatic moves. */
export const SYSTEM_ACTOR = "system"

export type ApprovalDecision = {
  approver: string
  /** The approver this decision stands in for — a delegation or an escalation. */
  onBehalfOf: string | null
  outcome: ApprovalOutcome
  note: string
  channel: ApprovalChannel
  at: number
}

export type ApprovalLevelStatus = "waiting" | "pending" | ApprovalOutcome

export type ApprovalLevel = {
  name: string
  approvers: string[]
  policy: ApprovalPolicy
  /** Approvals needed to close the level. */
  needed: number
  status: ApprovalLevelStatus
  decisions: ApprovalDecision[]
  startedAt: number | null
  closedAt: number | null
  remindedAt: number | null
  /** People added by an escalation; they can decide for any approver still pending. */
  escalatedTo: string[]
  autoApproved: boolean
}

export type ApprovalChain = {
  ruleId: string
  status: "pending" | ApprovalOutcome
  levels: ApprovalLevel[]
  /** The rule's invalidating fields as they were when the chain started. */
  snapshot: Record<string, string>
  /** 1 on the first run; grows each time the chain restarts. */
  round: number
}

export type TicketFieldName = "type" | "category" | "department" | "impact" | "urgency" | "amount"

export type TicketData = {
  type: TicketType
  audience: TicketAudience
  stage: TicketStage
  waitReason: WaitReason | null
  /** The workflow version the ticket was born with. */
  workflowVersion: number
  requester: string
  department: string | null
  category: string | null
  group: string | null
  impact: TicketLevel | null
  urgency: TicketLevel | null
  amount: number | null
  resolution: { note: string, category: string } | null
  resolvedAt: number | null
  firstResponseAt: number | null
  /** How many times the ticket moved from one group to another. */
  transfers: number
  linked: number[]
  approval: ApprovalChain | null
}
