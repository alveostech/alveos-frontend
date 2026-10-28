import type { Messages } from "next-intl"
import type client from "@/sdk/client"
import type { IssueStatusKind } from "./types"

/** What a new department's statuses and types start from. */
export type DepartmentTemplate = NonNullable<Parameters<typeof client.departments.createDepartment>[0]["template"]>

type StatusKey = keyof Messages["departmentTemplates"]["statuses"]
type TypeKey = keyof Messages["departmentTemplates"]["types"]

export type DepartmentTemplatePreset = {
  statuses: { key: StatusKey, kind: IssueStatusKind }[]
  /** `customer`: the type the public page creates, with a requester, public replies and SLA. */
  types: { key: TypeKey, customer?: true }[]
}

// Mirrors the API's presets (alveos-api, src/domains/departments/templates.ts), which seed the
// department: keep both in sync. Names are translated here only to preview them.
export const DEPARTMENT_TEMPLATE_PRESETS: Record<DepartmentTemplate, DepartmentTemplatePreset> = {
  SUPPORT: {
    statuses: [
      { key: "new", kind: "OPEN" },
      { key: "workingOnIt", kind: "OPEN" },
      { key: "waitingForCustomer", kind: "WAITING" },
      { key: "fixed", kind: "DONE" },
    ],
    types: [{ key: "customerRequest", customer: true }, { key: "internalQuestion" }],
  },
  DEVELOPMENT: {
    statuses: [
      { key: "backlog", kind: "OPEN" },
      { key: "inProgress", kind: "OPEN" },
      { key: "inReview", kind: "OPEN" },
      { key: "blocked", kind: "WAITING" },
      { key: "released", kind: "DONE" },
    ],
    types: [{ key: "bug" }, { key: "feature" }, { key: "task" }],
  },
  OPERATIONS: {
    statuses: [
      { key: "toDo", kind: "OPEN" },
      { key: "inProgress", kind: "OPEN" },
      { key: "onHold", kind: "WAITING" },
      { key: "completed", kind: "DONE" },
    ],
    types: [{ key: "request" }, { key: "task" }],
  },
  BLANK: {
    statuses: [
      { key: "toDo", kind: "OPEN" },
      { key: "done", kind: "DONE" },
    ],
    types: [{ key: "task" }],
  },
}
