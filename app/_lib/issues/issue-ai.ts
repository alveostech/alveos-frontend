import { uploadIssueAttachment } from "./issue-attachments"
import type { IssueDetail, IssueStatus, PersonRef, ProposedChange, SourceFailure, SourceReview } from "./types"
import client from "@/sdk/client"

type ReviewedChange = Awaited<ReturnType<typeof client.issues.reviewIssueSource>>["data"]["changes"][number]

/** A reply drafted by the language model for the issue's requester; `null` when it couldn't be drafted. */
export const draftIssueReply = async(issueId: number): Promise<string | null> => {
  try {
    const { status, data } = await client.issues.draftIssueReply({ handler: { targetIssueId: issueId }, issueId })
    return status === 200 && data.body ? data.body : null
  } catch {
    return null
  }
}

const fileFormat = (file: File) => file.name.match(/\.([a-z0-9]{2,4})$/i)?.[1]?.toUpperCase() ?? "FILE"

/** The API's proposals as the review drawer shows them: ids resolved to the issue's statuses and people. */
const toProposedChange = (
  change: ReviewedChange,
  issue: IssueDetail,
  options: { statuses: IssueStatus[], people: PersonRef[] },
): ProposedChange | null => {
  const base = { id: change.id, at: 0 }
  const person = (id: number | null | undefined) => options.people.find((candidate) => candidate.id === id) ?? null
  switch (change.kind) {
    case "note":
      return change.body ? { ...base, kind: "note", body: change.body } : null
    case "field":
      return change.fieldId !== undefined && change.value !== undefined
        ? { ...base, kind: "field", fieldId: change.fieldId, name: change.name ?? "", from: change.from ?? null, to: change.value, optionIds: change.optionIds?.length ? change.optionIds : undefined }
        : null
    case "checklistItem":
      return change.text ? { ...base, kind: "checklistItem", text: change.text, assignee: person(change.assigneeId), due: change.due ?? null, reminder: false } : null
    case "status": {
      const to = options.statuses.find((status) => status.id === change.statusId)
      return to ? { ...base, kind: "status", from: issue.status, to } : null
    }
    case "assignee": {
      const to = person(change.assigneeId)
      return to ? { ...base, kind: "assignee", from: issue.assignee, to } : null
    }
    case "priority":
      return change.priority ? { ...base, kind: "priority", from: issue.priority, to: change.priority } : null
    case "newIssue":
      return change.title ? { ...base, kind: "newIssue", type: issue.type.name, department: issue.department.name, title: change.title } : null
  }
}

export type SourceReviewResult = { attachmentId: number, review: SourceReview } | { failure: SourceFailure }

/**
 * Uploads `file` to the issue and has the language model propose the changes it justifies. Recordings
 * and emails aren't read yet: they fail as `unsupported` without uploading.
 */
export const reviewIssueSource = async(issue: IssueDetail, file: File): Promise<SourceReviewResult> => {
  if (file.type.startsWith("audio/") || file.type.startsWith("video/") || file.name.toLowerCase().endsWith(".eml")) {
    return { failure: "unsupported" }
  }
  const attachment = await uploadIssueAttachment(issue.id, file)
  if (!attachment) {
    return { failure: "unsupported" }
  }
  const handler = { targetIssueId: issue.id }
  try {
    const [reviewed, options] = await Promise.all([
      client.issues.reviewIssueSource({ handler, issueId: issue.id, attachmentId: attachment.id }),
      client.issues.getIssueEditOptions({ handler, issueId: issue.id }),
    ])
    if (reviewed.status !== 200) {
      return { failure: reviewed.status === 503 ? "unavailable" : reviewed.status === 400 ? "unsupported" : "failed" }
    }
    const people = options.status === 200 ? options.data.people : []
    const statuses = options.status === 200 ? options.data.statuses.filter((status) => status.kind !== "DONE") : []
    return {
      attachmentId: attachment.id,
      review: {
        format: fileFormat(file),
        durationSeconds: null,
        summary: reviewed.data.summary,
        transcript: [],
        changes: reviewed.data.changes.flatMap((change) => toProposedChange(change, issue, { statuses, people }) ?? []),
        options: { people, statuses },
      },
    }
  } catch {
    return { failure: "failed" }
  }
}
