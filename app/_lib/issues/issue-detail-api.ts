import type { IssueChecklistItemSchema, IssueDetailSchema, IssueFieldSchema, IssueMessageSchema } from "@/sdk/api"
import type { ChecklistItemChange, IssueChecklistEntry, IssueConversationEntry, IssueDetail, IssueEntryOrigin, IssueFieldValue, IssuePriority, IssueRequester } from "./types"
import { toCustomFieldKind } from "./use-department-issue-types"
import { toBoardIssue } from "./use-department-issues"

type IssueEvent = IssueDetailSchema["events"][number]

const CHANNELS: Record<IssueDetailSchema["channel"], IssueRequester["channel"]> = {
  INTERNAL: "internal",
  PUBLIC_PAGE: "publicPage",
  EMAIL: "email",
}

/** A message from the API as an entry of its issue's conversation. Keeps the message's id, which mentions point to. */
type SourceFiles = IssueDetailSchema["sourceFiles"]

const ORIGINS: Record<Exclude<IssueMessageSchema["origin"], "UI">, IssueEntryOrigin> = {
  ALVY: "alvy",
  MCP: "mcp",
  PUBLIC_PAGE: "publicPage",
  EMAIL: "email",
}

/**
 * Where an entry came from: the source a review wrote it from, by its file, and the origin to show.
 * Nothing for an entry made by hand; one written from a source counts as the AI's.
 */
const provenanceOf = ({ sourceId, origin }: Pick<IssueMessageSchema, "sourceId" | "origin">, sourceFiles: SourceFiles) => {
  const file = sourceId === null ? undefined : sourceFiles.find((candidate) => candidate.id === sourceId)
  const shown: IssueEntryOrigin | undefined = origin === "UI" ? (sourceId === null ? undefined : "ai") : ORIGINS[origin]
  return { ...file && { source: { title: file.fileName, at: null } }, ...shown && { origin: shown } }
}

export const toMessageEntry = (message: IssueMessageSchema, issueId: number, sourceFiles: SourceFiles = []): IssueConversationEntry => ({
  ...provenanceOf(message, sourceFiles),
  id: message.id,
  at: String(message.creationTimestamp),
  kind: "message",
  author: message.author?.name ?? "",
  // TODO: customers' own messages, once the public page and email channel exist
  fromCustomer: false,
  internal: message.internal,
  body: message.body,
  attachments: message.attachments.map(({ id, fileName, size }) => ({ id, issueId, fileName, size })),
})

/** An item from the API as an entry of its issue's checklist. */
export const toChecklistEntry = (item: IssueChecklistItemSchema): IssueChecklistEntry => ({
  id: item.id,
  text: item.text,
  assignee: item.assignee && { id: item.assignee.id, name: item.assignee.name },
  due: item.due,
  doneAt: item.doneAt as string | null,
  reminder: item.reminder,
})

/** A field from the API as the issue shows it; a select's picks read as their names. */
export const toIssueField = (field: IssueFieldSchema): IssueFieldValue => {
  const picked = field.options.filter((option) => field.optionIds.includes(option.id)).map((option) => option.name)
  return {
    id: field.id,
    name: field.name,
    required: field.required,
    value: field.value ?? (picked.join(", ") || null),
    definition: { kind: toCustomFieldKind(field.kind), options: field.options, optionIds: field.optionIds, archived: field.archived },
  }
}

/** What a logged field change set the field to, as text. */
const toFieldChange = (payload: Record<string, unknown>, refs: IssueDetailSchema["refs"]) => {
  const field = refs.fields.find((candidate) => candidate.id === payload.fieldId)
  const value = Array.isArray(payload.to)
    ? field?.options.filter((option) => (payload.to as number[]).includes(option.id)).map((option) => option.name).join(", ")
    : (payload.to as string | null)
  return { name: field?.name ?? "", value: value ?? "" }
}

type ChecklistChangesPayload = { text?: string, assigneeId?: number | null, due?: string | null, reminder?: boolean }

/** What a logged save changed on an item; only the fields it changed are in the payload. */
const toChecklistChanges = (changes: ChecklistChangesPayload, people: IssueDetailSchema["refs"]["people"]) => {
  const result: ChecklistItemChange[] = []
  if (changes.text !== undefined) {
    result.push({ kind: "text", text: changes.text })
  }
  if (changes.assigneeId !== undefined) {
    const owner = people.find((person) => person.id === changes.assigneeId)
    result.push({ kind: "owner", owner: owner?.name ?? null })
  }
  if (changes.due !== undefined) {
    result.push({ kind: "due", due: changes.due })
  }
  if (changes.reminder !== undefined) {
    result.push({ kind: "reminder", reminder: changes.reminder })
  }
  return result
}

/** One event of the API's activity log as a line of the conversation; `null` for a kind it doesn't know. */
const toEntry = (event: IssueEvent, issue: IssueDetailSchema): IssueConversationEntry | null => {
  const { refs } = issue
  // events and messages are numbered apart: a log line's id is negative, so it never matches a message's
  const base = { id: -event.id, at: String(event.creationTimestamp), actor: event.actor?.name ?? "", ...provenanceOf(event, issue.sourceFiles) }
  const payload = event.payload as Record<string, unknown>
  switch (event.kind) {
    case "CREATED":
      return { ...base, kind: "issueCreated", title: issue.title, type: issue.type.name, department: issue.department.name }
    case "STATUS_CHANGED": {
      const status = refs.statuses.find((candidate) => candidate.id === payload.toStatusId)
      return { ...base, kind: "statusChanged", status: status?.name ?? "" }
    }
    case "ASSIGNEE_CHANGED": {
      const person = refs.people.find((candidate) => candidate.id === payload.toUserId)
      return { ...base, kind: "assigneeChanged", assignee: person?.name ?? null }
    }
    case "PRIORITY_CHANGED":
      return { ...base, kind: "priorityChanged", priority: payload.to as IssuePriority }
    case "DUE_CHANGED":
      return { ...base, kind: "dueChanged", due: (payload.to as string | null) ?? null }
    case "LABELS_CHANGED":
      return { ...base, kind: "labelsChanged", labels: (payload.to as string[] | undefined) ?? [] }
    case "CHECKLIST_ITEM_ADDED":
      return { ...base, kind: "checklistItemAdded", text: payload.text as string }
    case "CHECKLIST_ITEM_UPDATED":
      return {
        ...base,
        kind: "checklistItemUpdated",
        text: payload.text as string,
        changes: toChecklistChanges(payload.changes as ChecklistChangesPayload, refs.people),
      }
    case "SHARED":
    case "UNSHARED": {
      const person = refs.people.find((candidate) => candidate.id === payload.userId)
      return { ...base, kind: event.kind === "SHARED" ? "shared" : "unshared", person: person?.name ?? "" }
    }
    case "DEPARTMENT_CHANGED": {
      const nameOf = (id: unknown) => refs.departments.find((candidate) => candidate.id === id)?.name ?? ""
      return { ...base, kind: "departmentChanged", from: nameOf(payload.fromDepartmentId), to: nameOf(payload.toDepartmentId) }
    }
    case "PROJECT_CHANGED": {
      const nameOf = (id: unknown) => refs.projects.find((candidate) => candidate.id === id)?.name ?? ""
      return payload.toProjectId === null
        ? { ...base, kind: "movedOutOfProject", project: nameOf(payload.fromProjectId) }
        : { ...base, kind: "movedIntoProject", project: nameOf(payload.toProjectId) }
    }
    case "FIELD_VALUE_CHANGED":
      return { ...base, kind: "fieldsSet", fields: [toFieldChange(payload, refs)] }
    default:
      return null
  }
}

/**
 * An API issue as its page and drawer show it, its messages and activity log merged oldest first.
 * Its sources come apart, from `useIssueSources`.
 */
export const toIssueDetail = (issue: IssueDetailSchema): IssueDetail => ({
  ...toBoardIssue(issue),
  description: issue.description,
  requester: issue.requesterName
    ? { name: issue.requesterName, customer: true, channel: CHANNELS[issue.channel] }
    : { name: issue.creator?.name ?? "", customer: false, channel: CHANNELS[issue.channel] },
  openedAt: String(issue.openedAt),
  labels: issue.labels,
  fields: issue.fields.map(toIssueField),
  checklistItems: issue.checklistItems.map(toChecklistEntry),
  conversation: [
    ...issue.events.flatMap((event) => toEntry(event, issue) ?? []),
    ...issue.messages.map((message) => toMessageEntry(message, issue.id, issue.sourceFiles)),
  ].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()),
  slaDetail: issue.slaDetail,
  visibility: {
    projectMembers: issue.projectMembers,
    projectMembersOutside: issue.projectMembersOutside,
    sharedWith: issue.sharedWithPeople.map(({ id, name }) => ({ id, name })),
  },
})
