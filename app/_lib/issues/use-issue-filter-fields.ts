"use client"

import { useTranslations } from "next-intl"
import type { FilterFieldGroup } from "@/app/_components/add-filter-popover/AddFilterPopover"
import { ANA, JANE, MARCO } from "./department-board-mock"
import { DEPARTMENT_LABELS } from "./issue-detail-mock"
import { BUG, CUSTOMER_REQUEST, DEPARTMENT_STATUSES, FEATURE, INTERNAL_QUESTION, TASK } from "./mock-config"
import { MOCK_PROJECTS } from "./projects-mock"
import { customFilterId, isApiFilterField } from "./issue-api-filters"
import { ISSUE_PRIORITIES } from "./types"
import { hasOptions, useDepartmentIssueTypes } from "./use-department-issue-types"
import { useDepartmentFilterOptions } from "./use-department-filter-options"
import { useDepartmentStatuses } from "./use-department-statuses"

// The department stores are keyed by department: without one, they load nothing.
const NO_DEPARTMENT = 0

const uniqueByName = <T extends { name: string }>(items: T[]) =>
  items.filter((item, index) => items.findIndex((other) => other.name === item.name) === index)

/**
 * The fields "+ Filter" offers. With a department, its issues come from the API: the options are
 * its real people, types, statuses and labels, and only the fields the API filters by show.
 * Without one (issues across departments, still mock), every field with mock options, plus no
 * custom fields.
 */
export const useIssueFilterFields = (department?: { id: number, name: string }): FilterFieldGroup[] => {
  const t = useTranslations("issueFilterFields")
  const tPriority = useTranslations("issuePriority.values")
  const departmentId = department?.id ?? NO_DEPARTMENT
  const { issueTypes, fields } = useDepartmentIssueTypes(departmentId)
  const { statuses: departmentStatuses } = useDepartmentStatuses(departmentId)
  const { members, labels } = useDepartmentFilterOptions(departmentId)

  const people = department ? members : [JANE, MARCO, ANA]
  const types = department
    ? issueTypes.filter((issueType) => !issueType.archived)
    : [CUSTOMER_REQUEST, INTERNAL_QUESTION, BUG, TASK, FEATURE]
  const statuses = department ? departmentStatuses : uniqueByName(Object.values(DEPARTMENT_STATUSES).flat())
  const labelOptions = department ? labels : DEPARTMENT_LABELS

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
          options: MOCK_PROJECTS.map((project) => ({ id: String(project.id), label: project.name })),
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

  // Issues across departments are still mock: no custom fields there either
  return groups
}
