import type { FollowersValue } from "@/app/_components/followers-field/FollowersField"
import type { IssueChecklistEntry, IssuePriority, PersonRef } from "@/app/_lib/issues/types"
import { hasOptions, type CustomField, type IssueTypeConfig } from "@/app/_lib/issues/use-department-issue-types"
import type client from "@/sdk/client"

type CreateIssueBody = Parameters<typeof client.issues.createIssue>[0]

type Ref = { id: number, name: string }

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
  /** MOCK: UI only until `createIssue` takes a checklist; never sent. The ids are local to the draft. */
  checklist: IssueChecklistEntry[]
  /** By field id. */
  fields: Record<number, DraftFieldValue>
  /** Picked from the computer: uploaded as the issue's first source once it's created. Not in the `createIssue` body. */
  sourceFile: File | null
}

export const emptyDraft = (project: Ref | null): IssueDraft => ({
  title: "",
  description: "",
  requester: "",
  assignees: [],
  priority: "MEDIUM",
  due: "",
  projectId: project ? String(project.id) : "",
  labels: [],
  followers: { personIds: [], departmentIds: [] },
  checklist: [],
  fields: {},
  sourceFile: null,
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
 * The `createIssue` body for a draft. With no status the issue starts in the department's first
 * Open one.
 */
export const toCreateIssueBody = (draft: IssueDraft, type: IssueTypeConfig, typeFields: TypeField[], departmentId: number): CreateIssueBody => ({
  handler: { targetDepartmentId: departmentId },
  title: draft.title.trim(),
  description: draft.description.trim() || undefined,
  typeId: type.id,
  priority: draft.priority,
  assigneeId: draft.assignees[0]?.id ?? null,
  projectId: draft.projectId ? Number(draft.projectId) : null,
  due: draft.due || null,
  labels: draft.labels,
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
