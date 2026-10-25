// Mock fixtures for Needs triage, until the API has issue endpoints: customer
// requests from Support's public page with required fields missing.
import { boardIssue, minutesFromNow } from "./department-board-mock"
import { CUSTOMER_REQUEST, NEW } from "./mock-config"
import type { BoardIssue, TriageIssue } from "./types"

const HOUR = 60

type MockTriageIssue = {
  issue: BoardIssue
  requester: string
  /** Ids of the type's required fields left empty (1: Machine model, 2: Serial number). */
  missingFieldIds: number[]
}

export const MOCK_TRIAGE_ISSUES: MockTriageIssue[] = [
  {
    issue: boardIssue({ id: 140, title: "Machine leaks from the bottom", priority: "high", type: CUSTOMER_REQUEST, status: NEW, updatedAt: minutesFromNow(-2 * HOUR) }),
    requester: "Hotel Miramare",
    missingFieldIds: [2],
  },
  {
    issue: boardIssue({ id: 141, title: "Coffee tastes burnt after cleaning", priority: "medium", type: CUSTOMER_REQUEST, status: NEW, updatedAt: minutesFromNow(-5 * HOUR) }),
    requester: "Caffè Roma",
    missingFieldIds: [1, 2],
  },
  {
    issue: boardIssue({ id: 142, title: "Grinder blocked with beans inside", priority: "medium", type: CUSTOMER_REQUEST, status: NEW, updatedAt: minutesFromNow(-26 * HOUR) }),
    requester: "Pasticceria Dolce",
    missingFieldIds: [2],
  },
]

const FIELD_NAMES: Record<number, string> = { 1: "Machine model", 2: "Serial number" }

/** The triage list's rows. */
export const mockTriageIssues = (): TriageIssue[] =>
  MOCK_TRIAGE_ISSUES.map(({ issue, requester, missingFieldIds }) => ({
    id: issue.id,
    title: issue.title,
    department: issue.department,
    type: issue.type,
    requester,
    submittedAt: issue.updatedAt,
    missingFields: missingFieldIds.map((fieldId) => FIELD_NAMES[fieldId]),
  }))
