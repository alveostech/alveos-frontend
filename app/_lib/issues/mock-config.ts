// Mock department configuration (departments, types, statuses), shared by the
// issue mock fixtures until the API has them.
import type { IssueStatus, IssueType } from "./types"

export const SUPPORT = { id: 1, name: "Support" }
export const DEVELOPMENT = { id: 2, name: "Development" }
export const OPERATIONS = { id: 3, name: "Operations" }

export const X200_ROLLOUT = { id: 1, name: "X200 rollout" }

export const CUSTOMER_REQUEST: IssueType = { id: 1, name: "Customer request", color: "cyan" }
export const INTERNAL_QUESTION: IssueType = { id: 2, name: "Internal question", color: "violet" }
export const BUG: IssueType = { id: 3, name: "Bug", color: "red" }
export const TASK: IssueType = { id: 4, name: "Task", color: "zinc" }

export const NEW: IssueStatus = { id: 1, name: "New", kind: "open" }
export const WORKING_ON_IT: IssueStatus = { id: 2, name: "Working on it", kind: "open" }
export const WAITING_FOR_CUSTOMER: IssueStatus = { id: 3, name: "Waiting for the customer", kind: "waiting" }
export const IN_REVIEW: IssueStatus = { id: 4, name: "In review", kind: "open" }
export const FIXED: IssueStatus = { id: 5, name: "Fixed", kind: "done" }

/** Support's status list, in board order. */
export const SUPPORT_STATUSES: IssueStatus[] = [NEW, WORKING_ON_IT, WAITING_FOR_CUSTOMER, FIXED]
