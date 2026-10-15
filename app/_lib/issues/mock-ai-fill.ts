import type { IssuePriority } from "./types"

/*
 * Stand-in for the AI assistant that fills a new ticket in from its description.
 * A few keyword rules, so the form reacts like it will; the real agent replaces this file.
 */

export type AiFill = {
  priority: IssuePriority
  /** `YYYY-MM-DD`. */
  due: string
  needsApproval: boolean
  tasks: string[]
}

const URGENT = /\b(urgent|asap|outage|down|blocked|critical|urgente|bloccat\w*)\b/i
const HIGH = /\b(today|tomorrow|soon|broken|error|oggi|domani|errore|rott\w*)\b/i
const NEEDS_APPROVAL = /(€|\$|\b(buy|order|purchase|budget|acquist\w*|ordin\w*|compra\w*)\b)/i
const DAYS_TO_DUE: Record<IssuePriority, number> = { urgent: 1, high: 3, medium: 7, low: 14 }
const MAX_TASKS = 5

const localDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`

export const mockAiFill = (title: string, body: string, now: Date): AiFill => {
  const text = `${title}\n${body}`
  const priority: IssuePriority = URGENT.test(text) ? "urgent" : HIGH.test(text) ? "high" : "medium"
  const due = new Date(now)
  due.setDate(due.getDate() + DAYS_TO_DUE[priority])
  // One to-do per line or sentence of the description, without list markers.
  const tasks = body
    .split(/\n+|(?<=[.!?])\s+/)
    .map((part) => part.replace(/^[\s\-*•\d.)]+/, "").replace(/[.!?]+$/, "").trim())
    .filter((part) => part.length > 3)
    .slice(0, MAX_TASKS)
  return { priority, due: localDate(due), needsApproval: NEEDS_APPROVAL.test(text), tasks }
}
