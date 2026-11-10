import type { FollowersValue } from "@/app/_components/followers-field/FollowersField"
import type { IssueChecklistEntry, IssuePriority, PersonRef } from "@/app/_lib/issues/types"
import { hasOptions, type CustomField, type IssueTypeConfig } from "@/app/_lib/issues/use-department-issue-types"
import type { IssueProposal } from "@/app/_lib/creation-drafts/issue-drafts"
import type client from "@/sdk/client"

export type CreateIssueBody = Parameters<typeof client.issues.createIssue>[0]

/** A custom field's value while typing: option ids for selects, several for a multi-select. */
export type DraftFieldValue = string | string[]

/** What the form holds before the issue is created. Empty strings mean "none". */
export type IssueDraft = {
  title: string
  description: string
  requester: string
  /** MOCK: the API takes one assignee, so only the first picked is saved. */
  assignees: PersonRef[]
  priority: IssuePriority
  /** Local calendar date, YYYY-MM-DD. */
  due: string
  /** The project's id. */
  projectId: string
  labels: string[]
  /** MOCK: UI only until the API has followers; never sent. */
  followers: FollowersValue
  /** The items its checklist starts with; the ids are local to the draft, and `doneAt` stays null. */
  checklist: IssueChecklistEntry[]
  /** By field id. */
  fields: Record<number, DraftFieldValue>
}

export const emptyDraft = (projectId: number | null): IssueDraft => ({
  title: "",
  description: "",
  requester: "",
  assignees: [],
  priority: "MEDIUM",
  due: "",
  projectId: projectId === null ? "" : String(projectId),
  labels: [],
  followers: { personIds: [], departmentIds: [] },
  checklist: [],
  fields: {},
})

/** What a proposed issue fills in: `createIssue`'s values, with its assignee's name for the form. */
export type ProposedIssue = {
  title: string
  description: string
  priority: IssuePriority
  assignee: PersonRef | null
  due?: string | null
  labels?: string[]
  requesterName: string | null
  projectId: number | null
}

/** The form's draft for an issue proposed elsewhere (e.g. by Alvy), for the person to edit. */
export const draftFromProposal = (proposal: ProposedIssue): IssueDraft => ({
  ...emptyDraft(null),
  title: proposal.title,
  description: proposal.description,
  priority: proposal.priority,
  assignees: proposal.assignee ? [proposal.assignee] : [],
  due: proposal.due ?? "",
  labels: proposal.labels ?? [],
  requester: proposal.requesterName ?? "",
  projectId: proposal.projectId === null ? "" : String(proposal.projectId),
})

/** A field the type uses, and whether the type requires it. */
export type TypeField = { field: CustomField, required: boolean }

/** The type's active fields, in the order the type shows them. */
export const typeFieldsOf = (type: IssueTypeConfig, fields: CustomField[]): TypeField[] =>
  type.fields.flatMap((config) => {
    const field = fields.find((candidate) => candidate.id === config.fieldId && candidate.archivedAt === null)
    return config.used && field ? [{ field, required: config.required }] : []
  })

/** A required value left empty: the title, the requester, or a custom field by id. */
export type MissingValue = "title" | "requester" | number

const isEmpty = (value: DraftFieldValue | undefined) =>
  value === undefined || (Array.isArray(value) ? value.length === 0 : value.trim() === "")

export const missingValuesOf = (draft: IssueDraft, type: IssueTypeConfig, typeFields: TypeField[]): MissingValue[] => [
  ...(draft.title.trim() ? [] : (["title"] as const)),
  ...(type.requester && !draft.requester.trim() ? (["requester"] as const) : []),
  ...typeFields.filter(({ field, required }) => required && isEmpty(draft.fields[field.id])).map(({ field }) => field.id),
]

/**
 * What the model read in a file, put in the form's fields still empty: what the person already wrote stays.
 * The priority counts as empty while it's the default, the checklist while it has no items; an assignee, an item's
 * owner or a field value the form can't offer is skipped.
 */
export const applyIssueProposal = (draft: IssueDraft, proposal: IssueProposal, type: IssueTypeConfig, typeFields: TypeField[], people: PersonRef[]): IssueDraft => {
  const assignee = people.find((person) => person.id === proposal.assigneeId)
  const fields = { ...draft.fields }
  for (const value of proposal.fields) {
    const typeField = typeFields.find(({ field }) => field.id === value.fieldId)
    if (!typeField || !isEmpty(fields[value.fieldId])) {
      continue
    }
    const { kind } = typeField.field
    if (hasOptions(kind)) {
      const optionIds = value.optionIds.map(String)
      if (optionIds.length > 0) {
        fields[value.fieldId] = kind === "multiSelect" ? optionIds : optionIds[0] ?? ""
      }
    } else if (value.value) {
      fields[value.fieldId] = value.value
    }
  }
  return {
    ...draft,
    title: draft.title.trim() ? draft.title : proposal.title ?? draft.title,
    description: draft.description.trim() ? draft.description : proposal.description || draft.description,
    priority: draft.priority === emptyDraft(null).priority && proposal.priority ? proposal.priority : draft.priority,
    due: draft.due || (proposal.due ?? ""),
    labels: draft.labels.length > 0 ? draft.labels : proposal.labels,
    requester: !type.requester || draft.requester.trim() ? draft.requester : proposal.requesterName ?? draft.requester,
    assignees: draft.assignees.length > 0 || !assignee ? draft.assignees : [assignee],
    checklist: draft.checklist.length > 0
      ? draft.checklist
      : (proposal.checklist ?? []).map((item, index) => ({
        id: index + 1,
        text: item.text,
        // an owner the form can't offer stays out
        assignee: people.find((person) => person.id === item.assigneeId) ?? null,
        due: item.due,
        doneAt: null,
        reminder: false,
      })),
    fields,
  }
}

/**
 * The `createIssue` body for a draft. With no status the issue starts in the department's first
 * Open one. `issueDraftId`: the file picked to fill it in, which becomes the issue's first source.
 */
export const toCreateIssueBody = (draft: IssueDraft, type: IssueTypeConfig, typeFields: TypeField[], departmentId: number, issueDraftId: number | null = null): CreateIssueBody => ({
  handler: { targetDepartmentId: departmentId },
  draftId: issueDraftId,
  title: draft.title.trim(),
  description: draft.description.trim() || undefined,
  typeId: type.id,
  priority: draft.priority,
  assigneeId: draft.assignees[0]?.id ?? null,
  projectId: draft.projectId ? Number(draft.projectId) : null,
  due: draft.due || null,
  labels: draft.labels,
  checklist: draft.checklist.map(({ text, assignee, due, reminder }) => ({ text, assigneeId: assignee?.id ?? null, due, reminder })),
  requesterName: type.requester ? draft.requester.trim() || null : null,
  fields: typeFields.flatMap(({ field }): NonNullable<CreateIssueBody["fields"]> => {
    const value = draft.fields[field.id]
    if (isEmpty(value)) {
      return []
    }
    return hasOptions(field.kind)
      ? [{ fieldId: field.id, optionIds: [value ?? []].flat().map(Number) }]
      : [{ fieldId: field.id, value: String(value) }]
  }),
})
