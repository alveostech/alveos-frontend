import client from "@/sdk/client"
import type { IssueSourceSchema } from "@/sdk/api"
import { RECORDING_EXTENSIONS, checkRecording, isRecordingFile } from "@/app/_lib/recordings/recordings"
import { uploadIssueAttachment } from "./issue-attachments"
import type {
  ChangeDecision,
  IssueDetail,
  IssueSource,
  IssueStatus,
  PersonRef,
  ProposedChange,
  SourceFailure,
  SourceKind,
  SourceReview,
} from "./types"

type ApiChange = NonNullable<IssueSourceSchema["review"]>["changes"][number]
type EditOptions = { people: PersonRef[], statuses: IssueStatus[] }

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"]

/** For a file input's `accept`: the documents, images and recordings the review reads. */
export const SOURCE_FILE_ACCEPT = [".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.gif,.webp", ...RECORDING_EXTENSIONS.map((extension) => `.${extension}`)].join(",")

const RECORDING_TYPES = ["audio/", "video/"]

export const sourceKindOf = (mimeType: string): SourceKind => {
  if (IMAGE_TYPES.includes(mimeType)) {
    return "image"
  }
  return RECORDING_TYPES.some((prefix) => mimeType.startsWith(prefix)) ? "recording" : "document"
}

const FAILURES: Record<NonNullable<IssueSourceSchema["failure"]>, SourceFailure> = {
  UNSUPPORTED: "unsupported",
  UNAVAILABLE: "unavailable",
  FAILED: "failed",
}

/** An API source as the issue's list shows it. */
export const toIssueSource = (source: IssueSourceSchema): IssueSource => {
  const base = { id: source.id, title: source.fileName, kind: sourceKindOf(source.mimeType), uploadedBy: source.uploader?.name ?? "", attachmentId: source.attachmentId }
  switch (source.status) {
    case "PROCESSING":
      return { ...base, state: "processing" }
    case "FAILED":
      return { ...base, state: "failed", reason: source.failure ? FAILURES[source.failure] : "failed" }
    case "TO_REVIEW":
      return { ...base, state: "toReview", proposedChanges: source.review?.changes.length ?? 0 }
    case "PROCESSED":
      return { ...base, state: "processed", appliedChanges: source.appliedChanges?.length ?? 0, reviewed: source.review !== null }
  }
}

/** An API change as the review drawer shows it: ids resolved to the issue's statuses and people. */
const toProposedChange = (change: ApiChange, issue: IssueDetail, options: EditOptions): ProposedChange | null => {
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
      return change.text
        ? { ...base, kind: "checklistItem", text: change.text, assignee: person(change.assigneeId), due: change.due ?? null, reminder: change.reminder ?? false }
        : null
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

/** A change as the API takes it back, maybe edited in the drawer; `null` for kinds the API doesn't propose. */
const toApiChange = (change: ProposedChange): ApiChange | null => {
  const { id } = change
  switch (change.kind) {
    case "note":
      return { id, kind: "note", body: change.body }
    case "field":
      return { id, kind: "field", fieldId: change.fieldId, name: change.name, from: change.from, value: change.to, optionIds: change.optionIds ?? [] }
    case "checklistItem":
      return { id, kind: "checklistItem", text: change.text, assigneeId: change.assignee?.id ?? null, due: change.due, reminder: change.reminder }
    case "status":
      return { id, kind: "status", statusId: change.to.id }
    case "assignee":
      return { id, kind: "assignee", assigneeId: change.to.id }
    case "priority":
      return { id, kind: "priority", priority: change.to }
    case "newIssue":
      return { id, kind: "newIssue", title: change.title }
    case "otherIssue":
      return null
  }
}

const fileFormat = (fileName: string) => fileName.match(/\.([a-z0-9]{2,4})$/i)?.[1]?.toUpperCase() ?? "FILE"

/** The issue's sources, oldest first; `null` when the API didn't answer. */
export const fetchIssueSources = async(issueId: number): Promise<IssueSourceSchema[] | null> => {
  try {
    const { status, data } = await client.issues.listIssueSources({ handler: { targetIssueId: issueId }, issueId })
    return status === 200 ? data : null
  } catch {
    return null
  }
}

/**
 * A source's review as the drawer shows it, with what an edited change can pick from; `null` before it's reviewed.
 * A source processed without a review (the file a New issue was filled in from) has an empty one: its file and transcript.
 */
export const loadSourceReview = async(issue: IssueDetail, source: IssueSourceSchema): Promise<SourceReview | null> => {
  if (!source.review && source.status !== "PROCESSED") {
    return null
  }
  let options: EditOptions = { people: [], statuses: [] }
  try {
    const { status, data } = await client.issues.getIssueEditOptions({ handler: { targetIssueId: issue.id }, issueId: issue.id })
    if (status === 200) {
      options = { people: data.people, statuses: data.statuses.filter((item) => item.kind !== "DONE") }
    }
  } catch {
    // the drawer still shows the review, with nothing to pick from when editing a change
  }
  const proposed = (changes: ApiChange[]) => changes.flatMap((change) => toProposedChange(change, issue, options) ?? [])
  const { transcript } = source
  return {
    format: fileFormat(source.fileName),
    durationSeconds: source.durationSeconds,
    summary: source.review?.summary ?? "",
    highlights: source.review?.highlights ?? [],
    transcript: transcript?.lines.map((line) => ({ at: line.at, speaker: line.speakerName, text: line.text })) ?? [],
    recording: transcript && { attachmentId: source.attachmentId, placeholder: transcript.provider === "MOCK", speakers: transcript.speakers },
    changes: proposed(source.review?.changes ?? []),
    applied: proposed(source.appliedChanges ?? []),
    draft: source.draft?.flatMap((decision) => {
      const change = toProposedChange(decision.change, issue, options)
      return change ? [{ change, accepted: decision.accepted }] : []
    }) ?? null,
    options,
  }
}

/**
 * Uploads `file` to the issue and makes it a source: the API reviews it in the background (a recording
 * once transcribed). `null` when it's refused, e.g. a recording too long or whose duration can't be read.
 */
export const createIssueSource = async(issueId: number, file: File): Promise<IssueSourceSchema | null> => {
  let durationSeconds: number | undefined
  if (isRecordingFile(file)) {
    const check = await checkRecording(file)
    if ("refusal" in check) {
      return null
    }
    durationSeconds = check.durationSeconds
  }
  const attachment = await uploadIssueAttachment(issueId, file, durationSeconds)
  if (!attachment) {
    return null
  }
  try {
    const { status, data } = await client.issues.createIssueSource({ handler: { targetIssueId: issueId }, issueId, attachmentId: attachment.id })
    return status === 200 ? data : null
  } catch {
    return null
  }
}

type SourceAction = { issueId: number, sourceId: number }

/** The source as the API left it, or `null` when it refused (e.g. already applied by someone else). */
const sourceOrNull = async(request: Promise<{ status: number, data: IssueSourceSchema }>) => {
  try {
    const { status, data } = await request
    return status === 200 ? data : null
  } catch {
    return null
  }
}

export const saveIssueSourceDraft = ({ issueId, sourceId }: SourceAction, decisions: ChangeDecision[]) =>
  sourceOrNull(client.issues.saveIssueSourceDraft({
    handler: { targetIssueId: issueId },
    issueId,
    sourceId,
    decisions: decisions.flatMap(({ change, accepted }) => {
      const apiChange = toApiChange(change)
      return apiChange ? [{ change: apiChange, accepted }] : []
    }),
  }))

/** Applies the accepted changes, all or none. */
export const applyIssueSource = ({ issueId, sourceId }: SourceAction, decisions: ChangeDecision[]) =>
  sourceOrNull(client.issues.applyIssueSource({
    handler: { targetIssueId: issueId },
    issueId,
    sourceId,
    changes: decisions.flatMap(({ change, accepted }) => (accepted ? toApiChange(change) ?? [] : [])),
  }))

export const retryIssueSource = ({ issueId, sourceId }: SourceAction) =>
  sourceOrNull(client.issues.retryIssueSource({ handler: { targetIssueId: issueId }, issueId, sourceId }))

/** Names the speakers of a source's recording (`null`: back to the suggestion). */
export const nameIssueSourceSpeakers = ({ issueId, sourceId }: SourceAction, speakers: { label: string, name: string | null }[]) =>
  sourceOrNull(client.issues.nameIssueSourceSpeakers({ handler: { targetIssueId: issueId }, issueId, sourceId, speakers }))

/** A URL to a source's file (e.g. to play its recording), for a few minutes; `null` when the API doesn't give it. */
export const fetchSourceFileUrl = async(issueId: number, attachmentId: number) => {
  try {
    const { status, data } = await client.issues.getIssueAttachmentDownloadUrl({ handler: { targetIssueId: issueId }, attachmentId })
    return status === 200 ? data.url : null
  } catch {
    return null
  }
}
