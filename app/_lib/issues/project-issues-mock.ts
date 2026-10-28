// Mock fixtures for each project's issues, until the API has them. Each issue
// keeps its home department and that department's status.
import { ANA, boardIssue, JANE, MARCO, sla } from "./department-board-mock"
import {
  BACKLOG,
  BLOCKED,
  BUG,
  COMPLETED,
  CUSTOMER_REQUEST,
  DEV_IN_PROGRESS,
  DEVELOPMENT,
  FEATURE,
  FIXED,
  IN_REVIEW,
  INTERNAL_QUESTION,
  NEW,
  ON_HOLD,
  OPERATIONS,
  OPS_IN_PROGRESS,
  OPS_TO_DO,
  RELEASED,
  SUPPORT,
  TASK,
  WAITING_FOR_CUSTOMER,
  WORKING_ON_IT,
  X200_ROLLOUT,
} from "./mock-config"
import type { BoardIssue } from "./types"

const SARA = { id: 4, name: "Sara Kim" }
const TOM = { id: 5, name: "Tom Keller" }

const CUSTOMER_PORTAL = { id: 2, name: "Customer portal" }
const OFFICE_MOVE = { id: 3, name: "Office move" }

const inProject = (project: { id: number, name: string }, issues: BoardIssue[]) =>
  issues.map((issue) => ({ ...issue, project }))

/** Issues by project id; a project missing here has none yet. */
export const MOCK_PROJECT_ISSUES: Record<number, BoardIssue[]> = {
  [X200_ROLLOUT.id]: inProject(X200_ROLLOUT, [
    boardIssue({ id: 101, title: "Coffee machine leaks after descaling", priority: "URGENT", type: CUSTOMER_REQUEST, status: WORKING_ON_IT, assignee: JANE, sla: sla("resolution", 3 * 60), checklist: { done: 1, total: 3 }, sharedWith: 2 }),
    boardIssue({ id: 105, title: "Update the descaling guide for X200", priority: "MEDIUM", type: INTERNAL_QUESTION, status: WORKING_ON_IT, assignee: JANE }),
    boardIssue({ id: 109, title: "Milk frother pressure is low", priority: "HIGH", type: CUSTOMER_REQUEST, status: WAITING_FOR_CUSTOMER, assignee: MARCO, sla: sla("resolution", 20 * 60, true) }),
    boardIssue({ id: 107, title: "App won't pair with the machine", priority: "MEDIUM", type: CUSTOMER_REQUEST, status: FIXED, assignee: JANE }),
    boardIssue({ id: 102, title: "Firmware 2.4 breaks the milk frother", priority: "HIGH", type: BUG, status: IN_REVIEW, department: DEVELOPMENT, assignee: MARCO }),
    boardIssue({ id: 112, title: "Descaling reminder in firmware", priority: "MEDIUM", type: FEATURE, status: DEV_IN_PROGRESS, department: DEVELOPMENT, assignee: SARA }),
    boardIssue({ id: 111, title: "Bluetooth module certification", priority: "LOW", type: TASK, status: BLOCKED, department: DEVELOPMENT, assignee: MARCO }),
    boardIssue({ id: 113, title: "Firmware 2.3", priority: "MEDIUM", type: FEATURE, status: RELEASED, department: DEVELOPMENT, assignee: SARA }),
    boardIssue({ id: 104, title: "Order replacement gaskets for Q4", priority: "MEDIUM", type: TASK, status: OPS_TO_DO, department: OPERATIONS, assignee: TOM, checklist: { done: 0, total: 2 } }),
    boardIssue({ id: 114, title: "Gasket supplier confirms delivery date", priority: "MEDIUM", type: TASK, status: ON_HOLD, department: OPERATIONS, assignee: TOM }),
    boardIssue({ id: 115, title: "Spare-part price list for X200", priority: "LOW", type: TASK, status: COMPLETED, department: OPERATIONS }),
  ]),
  [CUSTOMER_PORTAL.id]: inProject(CUSTOMER_PORTAL, [
    boardIssue({ id: 120, title: "Ticket timeline for customers", priority: "MEDIUM", type: FEATURE, status: BACKLOG, department: DEVELOPMENT }),
    boardIssue({ id: 121, title: "Dark mode for the portal", priority: "LOW", type: FEATURE, status: BACKLOG, department: DEVELOPMENT }),
    boardIssue({ id: 122, title: "Login with a magic link", priority: "HIGH", type: FEATURE, status: DEV_IN_PROGRESS, department: DEVELOPMENT, assignee: MARCO, checklist: { done: 2, total: 4 } }),
    boardIssue({ id: 123, title: "Attachments over 10 MB fail", priority: "URGENT", type: BUG, status: IN_REVIEW, department: DEVELOPMENT, assignee: JANE, sharedWith: 1 }),
    boardIssue({ id: 124, title: "Email provider DNS change", priority: "LOW", type: TASK, status: BLOCKED, department: DEVELOPMENT, assignee: MARCO }),
    boardIssue({ id: 125, title: "Customers see public replies", priority: "MEDIUM", type: FEATURE, status: RELEASED, department: DEVELOPMENT, assignee: MARCO }),
  ]),
  [OFFICE_MOVE.id]: inProject(OFFICE_MOVE, [
    boardIssue({ id: 130, title: "Book the movers", priority: "HIGH", type: TASK, status: OPS_IN_PROGRESS, department: OPERATIONS, assignee: TOM }),
    boardIssue({ id: 131, title: "Pack the spare-parts store", priority: "MEDIUM", type: TASK, status: OPS_TO_DO, department: OPERATIONS, assignee: ANA }),
    boardIssue({ id: 133, title: "Network in the new building", priority: "URGENT", type: TASK, status: ON_HOLD, department: OPERATIONS, assignee: TOM }),
    boardIssue({ id: 132, title: "Tell customers about the new address", priority: "MEDIUM", type: INTERNAL_QUESTION, status: NEW, department: SUPPORT, assignee: ANA }),
  ]),
}
