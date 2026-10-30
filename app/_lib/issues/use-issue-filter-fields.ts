"use client"

import { useTranslations } from "next-intl"
import type { FilterFieldGroup } from "@/app/_components/add-filter-popover/AddFilterPopover"
import { customFilterId, isApiFilterField } from "./issue-api-filters"
import { ISSUE_PRIORITIES } from "./types"
import { hasOptions, useDepartmentIssueTypes } from "./use-department-issue-types"
import { useDepartmentFilterOptions } from "./use-department-filter-options"
import { useDepartmentStatuses } from "./use-department-statuses"
import { useProjects } from "./use-projects"

// The department stores are keyed by department: without one, they load nothing.
const NO_DEPARTMENT = 0

/**
 * The fields "+ Filter" offers, among what the API filters by: a department's people, types,
 * statuses and labels, the user's projects, and the department's custom fields.
 */
export const useIssueFilterFields = (department?: { id: number, name: string }): FilterFieldGroup[] => {
  const t = useTranslations("issueFilterFields")
  const tPriority = useTranslations("issuePriority.values")
  const departmentId = department?.id ?? NO_DEPARTMENT
  const { issueTypes, fields } = useDepartmentIssueTypes(departmentId)
  const { statuses: departmentStatuses } = useDepartmentStatuses(departmentId)
  const { members, labels } = useDepartmentFilterOptions(departmentId)

  const { projects } = useProjects("mine")
  const people = members
  const types = issueTypes.filter((issueType) => !issueType.archived)
  const statuses = departmentStatuses
  const labelOptions = labels

  const groups: FilterFieldGroup[] = [
    {
      id: "issue",
      label: t("allIssues"),
      fields: [
        {
          id: "assignee",
          label: t("assignee"),
          kind: "select",
          options: people.map((person) => ({ id: String(person.id), label: person.name })),
        },
        {
          id: "type",
          label: t("type"),
          kind: "select",
          options: types.map((issueType) => ({ id: String(issueType.id), label: issueType.name })),
        },
        {
          id: "priority",
          label: t("priority"),
          kind: "select",
          options: ISSUE_PRIORITIES.map((priority) => ({ id: priority, label: tPriority(priority) })),
        },
        {
          id: "status",
          label: t("status"),
          kind: "select",
          options: statuses.map((status) => ({ id: String(status.id), label: status.name })),
        },
        {
          id: "label",
          label: t("label"),
          kind: "select",
          options: labelOptions.map((label) => ({ id: label, label })),
        },
        { id: "due", label: t("dueDate"), kind: "date" },
        {
          id: "project",
          label: t("project"),
          kind: "select",
          options: (projects ?? []).map((project) => ({ id: String(project.id), label: project.name })),
        },
      ],
    },
  ]

  if (department) {
    const customFields: FilterFieldGroup["fields"] = fields
      .filter((field) => field.archivedAt === null)
      .map((field) => ({
        id: customFilterId(field.id),
        label: field.name,
        kind: hasOptions(field.kind) ? "select" : field.kind === "date" ? "date" : "text",
        options: field.options.map((option) => ({ id: String(option.id), label: option.name, archived: option.archived })),
      }))
    return [
      ...groups.map((group) => ({ ...group, fields: group.fields.filter((field) => isApiFilterField(field.id)) })),
      ...(customFields.length > 0 ? [{ id: "custom", label: t("departmentFields", { department: department.name }), fields: customFields }] : []),
    ]
  }

  // Without a department: no custom fields
  return groups
}
