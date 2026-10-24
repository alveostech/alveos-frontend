// Mock fixtures for My work, until the API has issue endpoints. Dates are
// relative to the current day, so every group has something to show.
import {
  BUG,
  CUSTOMER_REQUEST,
  DEVELOPMENT,
  FIXED,
  IN_REVIEW,
  INTERNAL_QUESTION,
  NEW,
  OPERATIONS,
  SUPPORT,
  TASK,
  WAITING_FOR_CUSTOMER,
  WORKING_ON_IT,
  X200_ROLLOUT,
} from "./mock-config"
import { toDateKey } from "./my-work"
import type { ChecklistItem, Issue, Source } from "./types"

const dayFromToday = (offset: number) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return toDateKey(date)
}

const todayAt = (hours: number, minutes = 0) => {
  const date = new Date()
  date.setHours(hours, minutes, 0, 0)
  return date.toISOString()
}

const COFFEE_MACHINE_LEAKS = { id: 101, title: "Coffee machine leaks after descaling" }
const REPLACEMENT_GASKETS = { id: 104, title: "Order replacement gaskets for Q4" }

export const MOCK_MY_ISSUES: Issue[] = [
  {
    ...COFFEE_MACHINE_LEAKS,
    priority: "urgent",
    type: CUSTOMER_REQUEST,
    status: WORKING_ON_IT,
    department: SUPPORT,
    project: null,
    due: dayFromToday(-1),
    sharedWithMe: false,
  },
  {
    id: 102,
    title: "Firmware 2.4 breaks the milk frother",
    priority: "high",
    type: BUG,
    status: IN_REVIEW,
    department: DEVELOPMENT,
    project: X200_ROLLOUT,
    due: dayFromToday(0),
    sharedWithMe: false,
  },
  {
    id: 103,
    title: "Descaling light stays on after the cycle",
    priority: "low",
    type: CUSTOMER_REQUEST,
    status: WAITING_FOR_CUSTOMER,
    department: SUPPORT,
    project: null,
    due: dayFromToday(-3),
    sharedWithMe: false,
  },
  {
    ...REPLACEMENT_GASKETS,
    priority: "medium",
    type: TASK,
    status: NEW,
    department: OPERATIONS,
    project: null,
    due: dayFromToday(0),
    sharedWithMe: true,
  },
  {
    id: 105,
    title: "Update the descaling guide for X200",
    priority: "medium",
    type: INTERNAL_QUESTION,
    status: WORKING_ON_IT,
    department: SUPPORT,
    project: X200_ROLLOUT,
    due: dayFromToday(4),
    sharedWithMe: false,
  },
  {
    id: 106,
    title: "Which warranty applies to refurbished units?",
    priority: "low",
    type: INTERNAL_QUESTION,
    status: NEW,
    department: SUPPORT,
    project: null,
    due: null,
    sharedWithMe: false,
  },
  {
    id: 107,
    title: "App won't pair with the machine",
    priority: "medium",
    type: CUSTOMER_REQUEST,
    status: FIXED,
    department: SUPPORT,
    project: null,
    due: dayFromToday(-2),
    sharedWithMe: false,
  },
]

// Assigned to the user inside issues they may not own.
export const MOCK_MY_CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: 201,
    text: "Call the customer back with the spare-part date",
    done: false,
    due: dayFromToday(0),
    reminderAt: todayAt(9),
    issue: COFFEE_MACHINE_LEAKS,
  },
  {
    id: 202,
    text: "Confirm the supplier's delivery window",
    done: false,
    due: dayFromToday(0),
    reminderAt: null,
    issue: { id: 108, title: "Grinder makes a loud noise at start-up" },
  },
  {
    id: 203,
    text: "Sign off the gasket order",
    done: false,
    due: dayFromToday(2),
    reminderAt: null,
    issue: REPLACEMENT_GASKETS,
  },
]

export const MOCK_MY_SOURCES: Source[] = [
  {
    id: 301,
    title: "Call with the customer, 18 min",
    kind: "video",
    proposedChanges: 6,
    issue: COFFEE_MACHINE_LEAKS,
  },
  {
    id: 302,
    title: "Email thread from the distributor",
    kind: "document",
    proposedChanges: 2,
    issue: REPLACEMENT_GASKETS,
  },
]
