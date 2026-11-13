// Issue domain types, modelled on the design decisions document. Enums come from the
// generated SDK; the API has no issue endpoints yet, so the rest stands in for them until then.
import type { ReactNode } from "react"
import type { RecordingSpeaker } from "@/app/_lib/recordings/recordings"
import type { IssueStatusSchema, IssueTypeSchema, ProjectSummarySchema, UserPublicSchema } from "@/sdk/api"
import type client from "@/sdk/client"

/** Fixed system field, never customised: SLA and sorting depend on it. */
export const ISSUE_PRIORITIES = ["URGENT", "HIGH", "MEDIUM", "LOW"] as const satisfies (keyof IssueTypeSchema["slaTargets"])[]
export type IssuePriority = (typeof ISSUE_PRIORITIES)[number]

/** What a department's status means to the platform, whatever its name. */
export const ISSUE_STATUS_KINDS = ["OPEN", "WAITING", "DONE"] as const satisfies IssueStatusSchema["kind"][]
export type IssueStatusKind = IssueStatusSchema["kind"]

export type IssueStatus = {
  id: number
  name: string
  kind: IssueStatusKind
}

export type IssueTypeColor = IssueTypeSchema["color"]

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
 * Counted 24/7, paused while the issue is in a Waiting status. None once it's Done.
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
  /** Who created it: one of those who can reopen it once closed. */
  creatorId: number | null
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
  /** An email reminder is set for the due date. */
  reminder: boolean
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

/** Whether a project is going on, done (still listed, members keep access) or archived (hidden, restorable). */
export type ProjectStatus = ProjectSummarySchema["status"]

/** How a project is doing: late work, steady progress, no recent activity, or no issues yet. */
export type ProjectHealth = "atRisk" | "onTrack" | "quiet" | "empty"

/** A project as the projects list shows it: what it is, who is in it, how far along it is. */
export type ProjectSummary = Project & {
  status: ProjectStatus
  /** ISO date-time it was archived; null unless archived. */
  archivedAt: string | null
  description: string
  /** Local calendar date the project was created, YYYY-MM-DD. */
  createdAt: string
  /** Local calendar date, YYYY-MM-DD; none means it starts on the day it was created. */
  startDate: string | null
  /** Local calendar date, YYYY-MM-DD. */
  endDate: string | null
  /** The departments its issues come from, lead first. */
  departments: { id: number, name: string }[]
  issueCounts: Record<IssueStatusKind, number>
  members: ProjectSummarySchema["members"]
  /** The signed-in user's role in the project; null when they see it without being in it (e.g. as an org admin). */
  myRole: ProjectRole | null
  /** Who created the project; `null` once their account is gone. */
  createdBy: Pick<MockPerson, "name" | "avatarColor"> | null
  health: ProjectHealth
  /** The assistant's one-line note on what needs attention, if anything. */
  insight: string | null
  access: ProjectAccess
}

/** Someone in the organisation, as the mock people know them. */
export type MockPerson = {
  id: number
  name: string
  email: string
  avatarColor: UserPublicSchema["avatarColor"]
  /** The department they belong to. */
  department: DepartmentRef
  blocked: boolean
  /** False while they haven't finished their account from the invite link. */
  accountCompleted: boolean
  /** Admin of the organisation: sees every project. */
  orgAdmin?: boolean
  /** Admin of their department: sees the projects their department leads. */
  departmentAdmin?: boolean
}

/** Someone in a project, with their role in it. */
export type ProjectMember = Pick<MockPerson, "id" | "name" | "email" | "avatarColor" | "blocked" | "accountCompleted"> & {
  departments: DepartmentRef[]
  role: ProjectRole
  /** Local calendar date they joined the project, YYYY-MM-DD. */
  joinedAt: string
  /** The project's issues assigned to them, by status kind. */
  issues: Record<IssueStatusKind, number>
  /** How many of those are past due. */
  late: number
}

/** Who can manage a project's members: its admins only, or every member. */
export const PROJECT_MEMBER_MANAGERS = ["ADMINS", "MEMBERS"] as const
export type ProjectMemberManagers = (typeof PROJECT_MEMBER_MANAGERS)[number]

/** Admin manages the project, like a department admin; Member edits issues. */
export const PROJECT_ROLES = ["ADMIN", "MEMBER"] as const
export type ProjectRole = (typeof PROJECT_ROLES)[number]

/** Who can share a single issue of the project with someone outside it. */
export const PROJECT_ISSUE_SHARERS = ["ADMINS", "MEMBERS", "EVERYONE"] as const
export type ProjectIssueSharers = (typeof PROJECT_ISSUE_SHARERS)[number]

/** Who sees a project and how its members and issues are shared. */
export type ProjectAccess = {
  manageMembers: ProjectMemberManagers
  defaultRole: ProjectRole
  /** Whether "Add whole department" is offered when adding members. */
  wholeDepartment: boolean
  shareIssues: ProjectIssueSharers
  /** Whether someone with a shared issue sees which project it's in. */
  showProjectName: boolean
}

export type DepartmentRef = { id: number, name: string }

/** Something late in a project: one of its issues, or a checklist item inside one. */
export type ProjectOverdueItem =
  | { kind: "issue", id: number, title: string, priority: IssuePriority, department: DepartmentRef, due: string }
  | { kind: "checklist", id: number, issueId: number, text: string, department: DepartmentRef, due: string }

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

/** What a project's Overview tab shows beyond its summary. */
export type ProjectOverview = {
  /** Issue counts per department the project's issues come from. */
  progress: { department: DepartmentRef, counts: Record<IssueStatusKind, number> }[]
  overdue: ProjectOverdueItem[]
  activity: ProjectActivity[]
  /** What's waiting on the current user in the project, the most urgent first. */
  attention: ProjectAttentionItem[]
  /** Items beyond the ones listed. */
  moreAttention: number
}

/** Something in a project waiting on the current user today. Dates are ISO date-times, `due` a YYYY-MM-DD key. */
export type ProjectAttentionItem = { id: string, issueId: number } & (
  | { kind: "overdue", title: string, department: DepartmentRef, due: string }
  | { kind: "mention", title: string, actor: string, at: string }
  | { kind: "assigned", title: string, actor: string, at: string }
  | { kind: "checklist", text: string, department: DepartmentRef }
)

/** How issues from several departments are grouped: by status kind, or one row per department. */
export const ISSUE_GROUPINGS = ["kind", "department"] as const
export type IssueGrouping = (typeof ISSUE_GROUPINGS)[number]

/** A department with its own statuses, in board order. */
export type DepartmentStatuses = {
  department: { id: number, name: string }
  statuses: IssueStatus[]
}

/** How far one status kind's issues have loaded, where they load page by page. */
export type KindPaging = Record<IssueStatusKind, {
  /** Every issue of the kind that matches the filters, loaded or not. */
  total: number
  /** After the last issue: e.g. a scroll-to-load sentinel. */
  end: ReactNode
}>

/** Issues from one or more departments, each with its own statuses (e.g. a project's, or every issue I can access). */
export type MultiDepartmentIssues = {
  /** The departments the issues come from, each with its statuses. */
  departments: DepartmentStatuses[]
  issues: BoardIssue[]
  /** When the data was read, for SLA countdowns and "updated" times; ms since the epoch. */
  now: number
  /** The YYYY-MM-DD key of that day, for due dates. */
  today: string
}

export const ISSUE_LAYOUTS = ["board", "list"] as const
export type IssueLayout = (typeof ISSUE_LAYOUTS)[number]

/** Saved filters on a department's issues: personal, or shared by its admins with the department. */
/** What a source is: a document read as text (PDF, Word, text), or an image (a screenshot, a photo). */
export type SourceKind = "document" | "image" | "recording"

/** Evidence uploaded to an issue (a document, a screenshot), whose change set awaits review. */
export type Source = {
  id: number
  title: string
  kind: SourceKind
  proposedChanges: number
  issue: IssueRef
}

export type PersonRef = { id: number, name: string }

/** Who an issue is for: a customer (from the public page or email) or a colleague. */
export type IssueRequester = {
  name: string
  customer: boolean
  /** Where the issue came from. */
  channel: "publicPage" | "email" | "internal"
}

/** A field of the issue's type, defined by its department's admins. */
export type IssueFieldValue = {
  id: number
  name: string
  required: boolean
  /** What it holds as text: a select's picks by name. `null` while it's empty. */
  value: string | null
  /** What picks its control; only on issues from the API. */
  definition?: {
    kind: "text" | "singleSelect" | "multiSelect" | "date"
    options: { id: number, name: string, archived: boolean }[]
    optionIds: number[]
    /** Read-only: the field was archived, and the issue keeps its value. */
    archived: boolean
  }
}

/** A follow-up inside an issue, as the issue itself lists it. */
export type IssueChecklistEntry = {
  id: number
  text: string
  assignee: PersonRef | null
  /** Local calendar date, YYYY-MM-DD. */
  due: string | null
  /** ISO date-time it was ticked off, or `null` while open. */
  doneAt: string | null
  /** An email reminder is set for the due date. */
  reminder: boolean
}

/** Why a source couldn't be processed: a file it can't read (e.g. a scanned PDF), the language model off, or anything else. */
export type SourceFailure = "unsupported" | "unavailable" | "failed"

/**
 * Evidence attached to an issue, reviewed by the language model in the background: still being
 * processed, its change set waiting for review, already processed, or failed.
 */
export type IssueSource = {
  id: number
  title: string
  kind: SourceKind
  /** Empty once their account is deleted. */
  uploadedBy: string
  /** Its file, to open with `fetchSourceFileUrl`. */
  attachmentId: number
} & (
  | { state: "processing" }
  | { state: "failed", reason: SourceFailure }
  | { state: "toReview", proposedChanges: number }
  /**
   * How many changes its review applied; `SourceReview.applied` has them. Not `reviewed`: the file a New issue
   * was filled in from, already read for the form, which only opens as a file.
   */
  | { state: "processed", appliedChanges: number, reviewed: boolean }
)

/** The source a change came from, and the moment in it (seconds), if it has a timeline (e.g. not an email). */
export type SourceRef = {
  title: string
  at: number | null
}

/** A file sent with a message, downloaded through its issue. */
export type MessageAttachment = {
  id: number
  issueId: number
  fileName: string
  /** Bytes. */
  size: number
}

/** A message being sent: the people named with "@" in the body are the ones mentioned. */
export type OutgoingMessage = {
  body: string
  internal: boolean
  mentionedUserIds: number[]
  attachments: MessageAttachment[]
}

/**
 * Where an entry that wasn't made by hand in the app came from: the AI (`ai` from a source's review,
 * `alvy` an action Alvy proposed, `mcp` an AI app connected to Alveos), or a customer's channel.
 */
export type IssueEntryOrigin = "ai" | "alvy" | "mcp" | "publicPage" | "email"

/** One entry of an issue's conversation: a message, or a line of its activity log. */
export type IssueConversationEntry = {
  id: number
  /** ISO date-time. */
  at: string
  /** Set when the entry comes from an accepted change of a source's review. */
  source?: SourceRef
  /** Unset for an entry made by hand in the app. */
  origin?: IssueEntryOrigin
} & (
  /** `body` is Markdown. */
  | { kind: "message", author: string, fromCustomer: boolean, internal: boolean, body: string, attachments?: MessageAttachment[] }
  | { kind: "fieldsSet", actor: string, fields: { name: string, value: string }[] }
  /** `department` is the person's, in fixtures: the API doesn't record it. */
  | { kind: "shared", actor: string, person: string, department?: string }
  | { kind: "unshared", actor: string, person: string }
  | { kind: "departmentChanged", actor: string, from: string, to: string }
  | { kind: "movedIntoProject", actor: string, project: string }
  | { kind: "movedOutOfProject", actor: string, project: string }
  | { kind: "statusChanged", actor: string, status: string }
  /** `null` once nobody is assigned. */
  | { kind: "assigneeChanged", actor: string, assignee: string | null }
  | { kind: "priorityChanged", actor: string, priority: IssuePriority }
  | { kind: "checklistItemAdded", actor: string, text: string }
  /** One save of a checklist item's details: `text` is its wording before the save. */
  | { kind: "checklistItemUpdated", actor: string, text: string, changes: ChecklistItemChange[] }
  /** `due` is a local calendar date, YYYY-MM-DD, or `null` once cleared. */
  | { kind: "dueChanged", actor: string, due: string | null }
  | { kind: "labelsChanged", actor: string, labels: string[] }
  | { kind: "otherIssueUpdated", actor: string, issueTitle: string, department: string }
  | { kind: "issueCreated", actor: string, title: string, type: string, department: string }
)

/** Where the issue stands against its type's SLA targets. */
export type IssueSlaDetail = {
  firstResponse: { targetMinutes: number, metInMinutes: number | null }
  /** `resolvedInMinutes` once it's Done. */
  resolution: { targetMinutes: number, dueAt: string, resolvedInMinutes: number | null }
  /** Time spent in Waiting statuses, when the clock stops. */
  pausedMinutes: number
}

/** Everything the issue page and drawer show beyond the board's fields. */
export type IssueDetail = BoardIssue & {
  description: string
  requester: IssueRequester
  /** ISO date-time. */
  openedAt: string
  labels: string[]
  /** The type's custom fields, in the order its form shows them. */
  fields: IssueFieldValue[]
  checklistItems: IssueChecklistEntry[]
  /** Oldest first. */
  conversation: IssueConversationEntry[]
  slaDetail: IssueSlaDetail | null
  /** Who can see the issue besides its home department. */
  visibility: {
    /** Members of the issue's project; 0 without a project. */
    projectMembers: number
    /** Of those, the ones from other departments. */
    projectMembersOutside: number
    sharedWith: PersonRef[]
  }
}

/** A change a source's review proposes, at a moment of the source (seconds). Nothing happens until it's accepted. */
export type ProposedChange = {
  id: number
  at: number
} & (
  /** The summary, added as an internal note. */
  | { kind: "note", body: string }
  /** `optionIds` for a select field, as proposed: `to` holds their names. */
  | { kind: "field", fieldId: number, name: string, from: string | null, to: string, optionIds?: number[] }
  | { kind: "checklistItem", text: string, assignee: PersonRef | null, due: string | null, reminder: boolean }
  /** Never to a Done status: closing stays a deliberate action of the home department. */
  | { kind: "status", from: IssueStatus, to: IssueStatus }
  | { kind: "assignee", from: PersonRef | null, to: PersonRef }
  | { kind: "priority", from: IssuePriority, to: IssuePriority }
  /** A note on another issue the reviewer can access. */
  | { kind: "otherIssue", issue: IssueRef, department: string, note: string }
  | { kind: "newIssue", type: string, department: string, title: string }
)

/** What processing a source produced: its summary and transcript, and the change set to review. */
export type SourceReview = {
  /** The file's format, e.g. "MP4". */
  format: string
  /** `null` without a timeline, e.g. an email or a document. */
  durationSeconds: number | null
  summary: string
  /** Short quotes from the source that back the changes. */
  highlights: string[]
  /** A recording's lines, each with the name its speaker goes by. */
  transcript: { at: number, speaker: string, text: string }[]
  /**
   * A recording's: its attachment (to play it), its speakers to name, and whether its transcript is only
   * example lines (real transcription is off). `null` for documents and images.
   */
  recording: { attachmentId: number, placeholder: boolean, speakers: RecordingSpeaker[] } | null
  changes: ProposedChange[]
  /** A processed source's: the changes it applied, as accepted (and maybe edited). */
  applied: ProposedChange[]
  /** Decisions saved for later, to pick the review up where it was left. */
  draft: ChangeDecision[] | null
  /** What an edited change can pick from: the department's people, and its statuses that aren't Done. */
  options: { people: PersonRef[], statuses: IssueStatus[] }
}

/** A reviewer's call on one proposed change, possibly edited first. */
export type ChangeDecision = {
  change: ProposedChange
  accepted: boolean
}

/** A change made by hand from an issue's properties; one property at a time. */
export type IssueEdit =
  /** `reopenReason`: required to move a closed issue out of Done. */
  | { kind: "status", status: IssueStatus, reopenReason?: string }
  | { kind: "priority", priority: IssuePriority }
  | { kind: "assignee", assignee: PersonRef | null }
  /** Local calendar date, YYYY-MM-DD, or `null` to clear it. */
  | { kind: "due", due: string | null }
  | { kind: "labels", labels: string[] }
  /** `null` takes it out of its project. */
  | { kind: "project", project: { id: number, name: string } | null }
  /** `optionIds` for a select field: `value` then holds their names. */
  | { kind: "field", fieldId: number, value: string | null, optionIds?: number[] }

/** What an issue's editable properties can be set to. */
export type IssueEditOptions = {
  /** The home department's statuses, in board order. */
  statuses: IssueStatus[]
  people: PersonRef[]
  /** Labels already in use in the department. */
  labels: string[]
}

/** What one save changed on a checklist item, for the activity log. */
export type ChecklistItemChange =
  | { kind: "text", text: string }
  /** The owner's name, or `null` for none. */
  | { kind: "owner", owner: string | null }
  /** Local calendar date, YYYY-MM-DD, or `null` for none. */
  | { kind: "due", due: string | null }
  | { kind: "reminder", reminder: boolean }

/** A checklist item's editable details, saved together. */
export type ChecklistItemDetails = Pick<IssueChecklistEntry, "text" | "assignee" | "due" | "reminder">

/** A change to an issue's checklist, made by hand. */
export type ChecklistEdit =
  | { kind: "add", text: string, assignee: PersonRef | null, due: string | null }
  | { kind: "toggle", itemId: number, done: boolean }
  /** Saves the item's details at once. A reminder needs a due date: it's sent the morning the item is due. */
  | { kind: "update", itemId: number, details: ChecklistItemDetails }

/** A customer issue submitted with required fields missing: kept off the board until they're filled in. */
export type TriageIssue = IssueRef & {
  department: { id: number, name: string }
  type: IssueType
  requester: string
  /** ISO date-time. */
  submittedAt: string
  /** The required fields left empty, by name. */
  missingFields: string[]
}

/** Something in Mentions and shared: a message that mentioned the user, or an issue shared with them. */
export type InboxItem = {
  id: number
  issue: IssueRef & { department: { id: number, name: string } }
  /** Who mentioned the user, or shared the issue with them. */
  actor: string
  /** ISO date-time. */
  at: string
  read: boolean
} & (
  /** `entryId` is the message in the issue's conversation; `excerpt`, its text. */
  | { kind: "mention", entryId: number, excerpt: string }
  | { kind: "shared" }
)

/** An issue found similar to another, or to one being written: enough to recognize it and see whether it was solved. */
export type SimilarIssue = Awaited<ReturnType<typeof client.issues.listSimilarIssues>>["data"]["items"][number]

