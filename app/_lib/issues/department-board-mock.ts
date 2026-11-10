// Mock fixtures for a department's board (Support's, whatever the department),
// until the API has issue endpoints. SLA times are relative to now.
import {
  CUSTOMER_REQUEST,
  FIXED,
  INTERNAL_QUESTION,
  NEW,
  SUPPORT,
  SUPPORT_STATUSES,
  WAITING_FOR_CUSTOMER,
  WORKING_ON_IT,
  X200_ROLLOUT,
} from "./mock-config"
import { toDateKey } from "./my-work"
import type { BoardIssue, IssueSla } from "./types"

export const minutesFromNow = (minutes: number) => new Date(Date.now() + minutes * 60 * 1000).toISOString()

const HOUR = 60
const DAY = 24 * HOUR

const dayFromToday = (offset: number) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return toDateKey(date)
}

export const sla = (target: IssueSla["target"], minutes: number, paused = false): IssueSla => ({
  target,
  dueAt: minutesFromNow(minutes),
  paused,
})

export const JANE = { id: 1, name: "Jane Cooper" }
export const MARCO = { id: 2, name: "Marco Rossi" }
export const ANA = { id: 3, name: "Ana Lungu" }

export const boardIssue = (issue: Pick<BoardIssue, "id" | "title" | "priority" | "type" | "status"> & Partial<BoardIssue>): BoardIssue => ({
  department: SUPPORT,
  project: null,
  due: null,
  sharedWithMe: false,
  assignee: null,
  creatorId: null,
  sla: null,
  checklist: { done: 0, total: 0 },
  sharedWith: 0,
  updatedAt: minutesFromNow(-3 * HOUR),
  ...issue,
})

// Extra intake, so the New column shows how a long column looks.
const MORE_NEW_TITLES = [
  "Water tank sensor reads empty when full",
  "Steam wand drips after use",
  "Display flickers on cold mornings",
  "Cup warmer doesn't heat up",
  "Wrong language after the firmware update",
  "Bean hopper lid doesn't close",
  "Error E07 during the rinse cycle",
  "Drip tray overflows on long coffees",
  "Request for an X200 user manual in Italian",
  "Machine turns off in the middle of a brew",
  "Strange smell from the brewing unit",
  "Invoice missing for the last service visit",
]

const MORE_NEW_ISSUES = MORE_NEW_TITLES.map((title, index) =>
  boardIssue({
    id: 200 + index,
    title,
    priority: (["MEDIUM", "LOW", "HIGH", "MEDIUM"] as const)[index % 4],
    type: index % 3 === 2 ? INTERNAL_QUESTION : CUSTOMER_REQUEST,
    status: NEW,
    assignee: [null, MARCO, ANA, JANE][index % 4],
    sla: index % 3 === 2 ? null : sla("firstResponse", 40 + index * 35),
    updatedAt: minutesFromNow(-(index + 1) * 45),
  }),
)

export const MOCK_BOARD_STATUSES = SUPPORT_STATUSES

export const MOCK_BOARD_ISSUES: BoardIssue[] = [
  boardIssue({
    id: 108,
    title: "Grinder makes a loud noise at start-up",
    priority: "HIGH",
    type: CUSTOMER_REQUEST,
    status: NEW,
    sla: sla("firstResponse", 25),
    updatedAt: minutesFromNow(-10),
  }),
  boardIssue({
    id: 103,
    title: "Descaling light stays on after the cycle",
    priority: "LOW",
    type: CUSTOMER_REQUEST,
    status: NEW,
    assignee: MARCO,
    sla: sla("firstResponse", -18),
    due: dayFromToday(2),
    updatedAt: minutesFromNow(-HOUR),
  }),
  boardIssue({
    id: 106,
    title: "Which warranty applies to refurbished units?",
    priority: "MEDIUM",
    type: INTERNAL_QUESTION,
    status: NEW,
    assignee: ANA,
    due: dayFromToday(6),
  }),
  ...MORE_NEW_ISSUES,
  boardIssue({
    id: 101,
    title: "Coffee machine leaks after descaling",
    priority: "URGENT",
    type: CUSTOMER_REQUEST,
    status: WORKING_ON_IT,
    assignee: JANE,
    sla: sla("resolution", 3 * HOUR),
    checklist: { done: 1, total: 3 },
    sharedWith: 2,
    due: dayFromToday(-1),
    updatedAt: minutesFromNow(-2 * HOUR),
  }),
  boardIssue({
    id: 105,
    title: "Update the descaling guide for X200",
    priority: "MEDIUM",
    type: INTERNAL_QUESTION,
    status: WORKING_ON_IT,
    project: X200_ROLLOUT,
    assignee: JANE,
    due: dayFromToday(6),
    updatedAt: minutesFromNow(-DAY),
  }),
  boardIssue({
    id: 109,
    title: "Milk frother pressure is low",
    priority: "HIGH",
    type: CUSTOMER_REQUEST,
    status: WAITING_FOR_CUSTOMER,
    assignee: MARCO,
    sla: sla("resolution", 20 * HOUR, true),
    updatedAt: minutesFromNow(-2 * DAY),
  }),
  boardIssue({
    id: 110,
    title: "Replacement water filter request",
    priority: "LOW",
    type: CUSTOMER_REQUEST,
    status: WAITING_FOR_CUSTOMER,
    assignee: ANA,
    sla: sla("resolution", 70 * HOUR, true),
    updatedAt: minutesFromNow(-4 * DAY),
  }),
  boardIssue({
    id: 107,
    title: "App won't pair with the machine",
    priority: "MEDIUM",
    type: CUSTOMER_REQUEST,
    status: FIXED,
    assignee: JANE,
    updatedAt: minutesFromNow(-5 * DAY),
  }),
]

/** Customer issues submitted with required fields missing, kept off the board. */
export const MOCK_NEEDS_TRIAGE_COUNT = 3
