import type { IssueDetailSchema, IssueMessageSchema } from "@/sdk/api"
import type { IssueConversationEntry, IssueDetail, IssuePriority, IssueRequester } from "./types"
import { toBoardIssue } from "./use-department-issues"

type IssueEvent = IssueDetailSchema["events"][number]

const CHANNELS: Record<IssueDetailSchema["channel"], IssueRequester["channel"]> = {
  INTERNAL: "internal",
  PUBLIC_PAGE: "publicPage",
  EMAIL: "email",
}

/** A message from the API as an entry of its issue's conversation. Keeps the message's id, which mentions point to. */
export const toMessageEntry = (message: IssueMessageSchema, issueId: number): IssueConversationEntry => ({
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

/** One event of the API's activity log as a line of the conversation; `null` for a kind it doesn't know. */
const toEntry = (event: IssueEvent, issue: IssueDetailSchema): IssueConversationEntry | null => {
  const { refs } = issue
  // events and messages are numbered apart: a log line's id is negative, so it never matches a message's
  const base = { id: -event.id, at: String(event.creationTimestamp), actor: event.actor?.name ?? "" }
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
    default:
      return null
  }
}

/**
 * An API issue as its page and drawer show it, its messages and activity log merged oldest first.
 * What the API doesn't have yet starts empty: checklist (phase 4), custom fields (phase 5), sources,
 * SLA, sharing (phase 6).
 */
export const toIssueDetail = (issue: IssueDetailSchema): IssueDetail => ({
  ...toBoardIssue(issue),
  description: issue.description,
  requester: issue.requesterName
    ? { name: issue.requesterName, customer: true, channel: CHANNELS[issue.channel] }
    : { name: issue.creator?.name ?? "", customer: false, channel: CHANNELS[issue.channel] },
  openedAt: String(issue.openedAt),
  labels: issue.labels,
  fields: [],
  checklistItems: [],
  sources: [],
  conversation: [
    ...issue.events.flatMap((event) => toEntry(event, issue) ?? []),
    ...issue.messages.map((message) => toMessageEntry(message, issue.id)),
  ].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()),
  slaDetail: null,
  visibility: { projectMembers: 0, projectMembersOutside: 0, sharedWith: [] },
})
