import type { IssuePriority, IssueStatus, NewIssue, PersonRef } from "@/app/_lib/issues/types"
import type { CustomField, IssueTypeConfig } from "@/app/_lib/issues/use-department-issue-types"

type Ref = { id: number, name: string }

/** A custom field's value while typing: option ids for selects, several for a multi-select. */
export type DraftFieldValue = string | string[]

/** What the form holds before the issue is created. Empty strings mean "none". */
export type IssueDraft = {
  title: string
  description: string
  requester: string
  assignee: PersonRef | null
  priority: IssuePriority
  /** Local calendar date, YYYY-MM-DD. */
  due: string
  /** The project's id. */
  projectId: string
  labels: string[]
  /** By field id. */
  fields: Record<number, DraftFieldValue>
}

export const emptyDraft = (project: Ref | null): IssueDraft => ({
  title: "",
  description: "",
  requester: "",
  assignee: null,
  priority: "medium",
  due: "",
  projectId: project ? String(project.id) : "",
  labels: [],
  fields: {},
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
  ...(type.requester && !draft.requester ? (["requester"] as const) : []),
  ...typeFields.filter(({ field, required }) => required && isEmpty(draft.fields[field.id])).map(({ field }) => field.id),
]

/** A field's value as the issue shows it: option names for selects, `null` when empty. */
const fieldText = (field: CustomField, value: DraftFieldValue | undefined): string | null => {
  if (value === undefined || isEmpty(value)) {
    return null
  }
  const ids = Array.isArray(value) ? value : [value]
  if (field.kind === "singleSelect" || field.kind === "multiSelect") {
    return field.options
      .filter((option) => ids.includes(String(option.id)))
      .map((option) => option.name)
      .join(", ")
  }
  return ids.join(", ").trim()
}

type ToNewIssueContext = {
  department: Ref
  type: IssueTypeConfig
  typeFields: TypeField[]
  /** Where new issues start: the department's first Open status. */
  status: IssueStatus
  projects: Ref[]
}

export const toNewIssue = (draft: IssueDraft, { department, type, typeFields, status, projects }: ToNewIssueContext): NewIssue => {
  const project = projects.find((candidate) => String(candidate.id) === draft.projectId)
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    priority: draft.priority,
    type: { id: type.id, name: type.name, color: type.color },
    status,
    department,
    project: project ? { id: project.id, name: project.name } : null,
    due: draft.due || null,
    assignee: draft.assignee,
    labels: draft.labels,
    fields: typeFields.map(({ field, required }) => ({
      id: field.id,
      name: field.name,
      required,
      value: fieldText(field, draft.fields[field.id]),
    })),
    requester: type.requester ? draft.requester || null : null,
  }
}
