// Mock department configuration (departments, types, statuses), shared by the
// issue mock fixtures until the API has them.
import type { IssueStatus, IssueType } from "./types"

export const SUPPORT = { id: 1, name: "Support" }
export const DEVELOPMENT = { id: 2, name: "Development" }
export const OPERATIONS = { id: 3, name: "Operations" }

export const X200_ROLLOUT = { id: 1, name: "X200 rollout" }

/** The organisation's customers, until the API has customer accounts. */
export const MOCK_CUSTOMERS = ["Bar Centrale", "Hotel Miramare", "Caffè Roma", "Pasticceria Dolce"]

export const CUSTOMER_REQUEST: IssueType = { id: 1, name: "Customer request", color: "CYAN" }
export const INTERNAL_QUESTION: IssueType = { id: 2, name: "Internal question", color: "VIOLET" }
export const BUG: IssueType = { id: 3, name: "Bug", color: "RED" }
export const TASK: IssueType = { id: 4, name: "Task", color: "ZINC" }
export const FEATURE: IssueType = { id: 5, name: "Feature", color: "GREEN" }

export const NEW: IssueStatus = { id: 1, name: "New", kind: "OPEN" }
export const WORKING_ON_IT: IssueStatus = { id: 2, name: "Working on it", kind: "OPEN" }
export const WAITING_FOR_CUSTOMER: IssueStatus = { id: 3, name: "Waiting for the customer", kind: "WAITING" }
export const IN_REVIEW: IssueStatus = { id: 4, name: "In review", kind: "OPEN" }
export const FIXED: IssueStatus = { id: 5, name: "Fixed", kind: "DONE" }

export const BACKLOG: IssueStatus = { id: 6, name: "Backlog", kind: "OPEN" }
export const DEV_IN_PROGRESS: IssueStatus = { id: 7, name: "In progress", kind: "OPEN" }
export const BLOCKED: IssueStatus = { id: 8, name: "Blocked", kind: "WAITING" }
export const RELEASED: IssueStatus = { id: 9, name: "Released", kind: "DONE" }

export const OPS_TO_DO: IssueStatus = { id: 10, name: "To do", kind: "OPEN" }
export const OPS_IN_PROGRESS: IssueStatus = { id: 11, name: "In progress", kind: "OPEN" }
export const ON_HOLD: IssueStatus = { id: 12, name: "On hold", kind: "WAITING" }
export const COMPLETED: IssueStatus = { id: 13, name: "Completed", kind: "DONE" }

/** Support's status list, in board order. */
export const SUPPORT_STATUSES: IssueStatus[] = [NEW, WORKING_ON_IT, WAITING_FOR_CUSTOMER, FIXED]

/** Each department's status list, in board order, by department id. */
export const DEPARTMENT_STATUSES: Record<number, IssueStatus[]> = {
  [SUPPORT.id]: SUPPORT_STATUSES,
  [DEVELOPMENT.id]: [BACKLOG, DEV_IN_PROGRESS, IN_REVIEW, BLOCKED, RELEASED],
  [OPERATIONS.id]: [OPS_TO_DO, OPS_IN_PROGRESS, ON_HOLD, COMPLETED],
}
