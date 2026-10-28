import type { IssueFlowRow } from "@/app/_components/issue-flow-card/IssueFlowCard"

/**
 * Mock overview data, until the API has issue statistics. Shaped like future API
 * responses so swapping in the real calls stays a local change.
 */

export const TOTALS = {
  departments: 3,
  projects: 5,
  people: 26,
  closedLastMonth: 87,
  closedMonthBefore: 78,
}

export const DEPARTMENTS: IssueFlowRow[] = [
  { id: 1, name: "Support", open: 24, closed: 46, people: 12, daysToClose: 2.6 },
  { id: 2, name: "Operations", open: 11, closed: 27, people: 8, daysToClose: 1.6 },
  { id: 3, name: "Development", open: 9, closed: 14, people: 9, daysToClose: 4.6 },
]

export const PROJECTS: IssueFlowRow[] = [
  { id: 1, name: "X200 rollout", open: 12, closed: 18, people: 9, daysToClose: 3.4 },
  { id: 2, name: "Spare parts", open: 8, closed: 11, people: 6, daysToClose: 2.1 },
  { id: 3, name: "Customer portal", open: 5, closed: 7, people: 5, daysToClose: 4.0 },
  { id: 4, name: "Field tablets", open: 3, closed: 9, people: 4, daysToClose: 1.2 },
  { id: 5, name: "Firmware 2.5", open: 2, closed: 3, people: 3, daysToClose: 5.2 },
]

/** The year the monthly chart covers, January to December. */
export const FLOW_YEAR = 2026

/**
 * Issues created and closed per month of `FLOW_YEAR` (1 = January), oldest first.
 * The data stops at the current month, which is still in progress.
 */
export const MONTHLY_FLOW = [
  { month: 1, created: 68, closed: 65 },
  { month: 2, created: 72, closed: 70 },
  { month: 3, created: 79, closed: 74 },
  { month: 4, created: 77, closed: 80 },
  { month: 5, created: 83, closed: 76 },
  { month: 6, created: 80, closed: 82 },
  { month: 7, created: 85, closed: 84 },
  { month: 8, created: 83, closed: 78 },
  { month: 9, created: 94, closed: 87 },
  { month: 10, created: 88, closed: 80 },
]
