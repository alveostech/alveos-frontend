"use client"

import { useTranslations } from "next-intl"
import type { IssueFilter } from "@/app/_components/issue-filter-bar/IssueFilterBar"
import type client from "@/sdk/client"
import { ISSUE_PRIORITIES, type IssuePriority } from "./types"
import { useDepartmentFilterOptions } from "./use-department-filter-options"
import { useDepartmentIssueTypes } from "./use-department-issue-types"

/** What the chips can narrow every kind of work by; My work's checklist items take these too. */
export type WorkFilter = NonNullable<Parameters<typeof client.issues.listMyChecklistItems>[0]["filters"]>[number]

/** What All issues can be filtered by. */
export type OrganizationIssueFilter = NonNullable<Parameters<typeof client.issues.listOrganizationIssues>[0]["filters"]>[number]

export type IssueChipValues = {
  department: number | null
  priority: IssuePriority | null
  assignee?: number | null
  type?: number | null
}

const isAny = (field: WorkFilter["field"], value: string | number | null): WorkFilter[] =>
  value === null ? [] : [{ field, operator: "IS_ANY_OF", values: [String(value)] }]

// 0 stands for "no department" in the department stores: nothing to load
const NO_DEPARTMENT = 0

/**
 * The chips of a page of issues from several departments, built from what's picked (kept by the
 * page, e.g. in the URL). Assignee and type belong to one department, so with `perDepartment`
 * their chips show once a department is picked (with `alwaysShow`, from the start, offering no
 * choice until then); changing department clears them.
 */
export const useIssueChipFilters = (
  values: IssueChipValues,
  onChange: (next: Partial<IssueChipValues>) => void,
  departments: { id: number, name: string }[],
  { perDepartment = false, alwaysShow = false } = {},
) => {
  const t = useTranslations("issueFilters")
  const tPriority = useTranslations("issuePriority.values")
  const { department, priority, assignee = null, type = null } = values
  const pickedDepartment = departments.find((candidate) => candidate.id === department)
  const optionsOf = perDepartment ? pickedDepartment?.id ?? NO_DEPARTMENT : NO_DEPARTMENT
  const { members } = useDepartmentFilterOptions(optionsOf)
  const { issueTypes } = useDepartmentIssueTypes(optionsOf)
  const types = issueTypes.filter((issueType) => !issueType.archived)
  const pickedAssignee = members.find((member) => member.id === assignee)
  const pickedType = types.find((issueType) => issueType.id === type)

  const filters: IssueFilter[] = [
    {
      id: "department",
      label: pickedDepartment ? t("department", { department: pickedDepartment.name }) : t("departmentAll"),
      items: [
        { id: "all", label: t("departmentAll"), onSelect: () => onChange({ department: null, assignee: null, type: null }) },
        ...departments.map(({ id, name }) => ({
          id: String(id),
          label: name,
          onSelect: () => onChange({ department: id, assignee: null, type: null }),
        })),
      ],
    },
    ...(perDepartment && (pickedDepartment || alwaysShow)
      ? [
          {
            id: "assignee",
            label: pickedAssignee ? t("assignee", { assignee: pickedAssignee.name }) : t("assigneeAnyone"),
            items: [
              { id: "all", label: t("assigneeAnyone"), onSelect: () => onChange({ assignee: null }) },
              ...members.map(({ id, name }) => ({ id: String(id), label: name, onSelect: () => onChange({ assignee: id }) })),
            ],
          },
          {
            id: "type",
            label: pickedType ? t("type", { type: pickedType.name }) : t("typeAll"),
            items: [
              { id: "all", label: t("typeAll"), onSelect: () => onChange({ type: null }) },
              ...types.map(({ id, name }) => ({ id: String(id), label: name, onSelect: () => onChange({ type: id }) })),
            ],
          },
        ]
      : []),
    {
      id: "priority",
      label: priority ? t("priority", { priority: tPriority(priority) }) : t("priorityAny"),
      items: [
        { id: "all", label: t("priorityAny"), onSelect: () => onChange({ priority: null }) },
        ...ISSUE_PRIORITIES.map((value) => ({ id: value, label: tPriority(value), onSelect: () => onChange({ priority: value }) })),
      ],
    },
  ]

  const picked: Record<string, unknown> = { department: pickedDepartment, assignee: pickedAssignee, type: pickedType, priority }
  const activeFilters = filters.filter(({ id }) => picked[id]).map(({ label }) => label)

  const workFilters: WorkFilter[] = [...isAny("department", department), ...isAny("priority", priority)]
  const apiFilters: OrganizationIssueFilter[] = [
    ...workFilters,
    ...(assignee === null ? [] : [{ field: "assignee" as const, operator: "IS_ANY_OF" as const, values: [String(assignee)] }]),
    ...(type === null ? [] : [{ field: "type" as const, operator: "IS_ANY_OF" as const, values: [String(type)] }]),
  ]

  return { filters, activeFilters, workFilters, apiFilters }
}
