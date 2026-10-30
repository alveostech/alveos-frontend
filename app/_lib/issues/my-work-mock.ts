// Mock fixtures for My work's checklist items and sources, until the API has them. Dates are
// relative to the current day, so every group has something to show.
import { toDateKey } from "./my-work"
import type { ChecklistItem, Source } from "./types"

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
    title: "Call with the customer",
    kind: "video",
    proposedChanges: 6,
    issue: COFFEE_MACHINE_LEAKS,
  },
  {
    id: 302,
    title: "Email thread from the distributor",
    kind: "document",
    proposedChanges: 3,
    issue: REPLACEMENT_GASKETS,
  },
]
