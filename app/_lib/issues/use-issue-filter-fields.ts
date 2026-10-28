"use client"

import { useTranslations } from "next-intl"
import type { FilterField, FilterFieldGroup } from "@/app/_components/add-filter-popover/AddFilterPopover"
import { ANA, JANE, MARCO } from "./department-board-mock"
import { DEPARTMENT_LABELS } from "./issue-detail-mock"
import { BUG, CUSTOMER_REQUEST, DEPARTMENT_STATUSES, FEATURE, INTERNAL_QUESTION, TASK } from "./mock-config"
import { MOCK_PROJECTS } from "./projects-mock"
import { ISSUE_PRIORITIES } from "./types"
import { useDepartmentCustomFields, type CustomField } from "./use-department-issue-types"

// The custom-fields store is keyed by department: without one, its answer is ignored.
const NO_DEPARTMENT = 0

// TODO(phase 2): the department's real types, once the board shows real issues: filters match
// the mock issues' types for now
const MOCK_BOARD_TYPES = [CUSTOMER_REQUEST, INTERNAL_QUESTION]

const customFieldToFilter = (field: CustomField): FilterField =>
  field.kind === "text" || field.kind === "date"
    ? { id: `field-${field.id}`, label: field.name, kind: field.kind }
    : {
        id: `field-${field.id}`,
        label: field.name,
        kind: "select",
        options: field.options.map((option) => ({ id: String(option.id), label: option.name, archived: option.archived })),
      }

const uniqueByName = <T extends { name: string }>(items: T[]) =>
  items.filter((item, index) => items.findIndex((other) => other.name === item.name) === index)

/**
 * The fields "+ Filter" offers: every issue's own fields and, with a department,
 * its active custom fields as a second group. Reads the mocks until the API has them.
 */
export const useIssueFilterFields = (department?: { id: number, name: string }): FilterFieldGroup[] => {
  const t = useTranslations("issueFilterFields")
  const tPriority = useTranslations("issuePriority.values")
  const fields = useDepartmentCustomFields(department?.id ?? NO_DEPARTMENT)

  const types = department ? MOCK_BOARD_TYPES : [CUSTOMER_REQUEST, INTERNAL_QUESTION, BUG, TASK, FEATURE]
  const statuses = department
    ? (DEPARTMENT_STATUSES[department.id] ?? [])
    : uniqueByName(Object.values(DEPARTMENT_STATUSES).flat())

  const groups: FilterFieldGroup[] = [
    {
      id: "issue",
      label: t("allIssues"),
      fields: [
        {
          id: "assignee",
          label: t("assignee"),
          kind: "select",
          options: [JANE, MARCO, ANA].map((person) => ({ id: String(person.id), label: person.name })),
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
          options: DEPARTMENT_LABELS.map((label) => ({ id: label, label })),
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

  const customFields = department ? fields.filter((field) => field.archivedAt === null) : []
  if (department && customFields.length) {
    groups.push({
      id: "department",
      label: t("departmentFields", { department: department.name }),
      fields: customFields.map(customFieldToFilter),
    })
  }

  return groups
}
