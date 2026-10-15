import { CREATE_TYPES } from "@/app/_components/new-issue-modal/NewIssueModal"

export type CreateType = (typeof CREATE_TYPES)[number]

export const TYPE_COLORS: Record<CreateType, string> = {
  incident: "#C92A2A",
  service_request: "#2F9E44",
  question: "#7048E8",
}

/** Who answers external tickets — a fixture until the backend serves the teams. */
export const RESPONDING_TEAM = "Customer support"

/*
 * The drawers reuse the issue detail's surfaces (`issue-detail/styles.ts`), so a ticket
 * looks the same while it's being created and once it's open.
 */
export const ERROR_TEXT_CLASSES = "text-xs text-red-600 dark:text-red-400"

/** A field's label above the control, red once the field fails validation. */
export const fieldLabelClasses = (invalid: boolean) =>
  `text-sm font-medium ${invalid ? "text-red-600 dark:text-red-400" : "text-black dark:text-zinc-50"}`
