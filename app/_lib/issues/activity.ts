import type { IssueActivity, IssueEvent } from "./types"

/*
 * How the activity tab reads the log: comments and approval decisions stand on
 * their own, while the changes one person made together collapse into one line.
 * Pure: the log is only read.
 */

export type CommentEntry = Extract<IssueActivity, { kind: "comment" }>
export type EventEntry = Extract<IssueActivity, { kind: "event" }>
export type DecisionEntry = EventEntry & { event: Extract<IssueEvent, { type: "approvalDecision" }> }

export type ActivityItem =
  | { kind: "comment", id: string, at: number, entry: CommentEntry }
  | { kind: "decision", id: string, at: number, entry: DecisionEntry }
  /** One or more changes by the same person, made within `GROUP_WINDOW_MS` of the first. */
  | { kind: "changes", id: string, at: number, who: string, entries: EventEntry[] }

/** Changes this close together count as one edit. */
export const GROUP_WINDOW_MS = 2 * 60 * 1000

/** A change that carries a written note (a hold, a transfer) is shown alone, note and all. */
export const noteOf = (event: IssueEvent) =>
  (event.type === "stage" || event.type === "group" || event.type === "approvalDecision") && event.note ? event.note : null

const isDecision = (entry: EventEntry): entry is DecisionEntry => entry.event.type === "approvalDecision"

/** The log, oldest first, as the activity tab shows it. */
export const groupActivity = (activity: IssueActivity[]): ActivityItem[] => {
  const items: ActivityItem[] = []
  for (const entry of [...activity].sort((a, b) => a.at - b.at)) {
    if (entry.kind === "comment") {
      items.push({ kind: "comment", id: entry.id, at: entry.at, entry })
      continue
    }
    if (isDecision(entry)) {
      items.push({ kind: "decision", id: entry.id, at: entry.at, entry })
      continue
    }
    const last = items.at(-1)
    const joins =
      last?.kind === "changes" &&
      last.who === entry.who &&
      entry.at - last.at <= GROUP_WINDOW_MS &&
      !noteOf(entry.event) &&
      !last.entries.some((item) => noteOf(item.event))
    if (joins) {
      last.entries.push(entry)
    } else {
      items.push({ kind: "changes", id: entry.id, at: entry.at, who: entry.who, entries: [entry] })
    }
  }
  return items
}

/** What one clause of a grouped line says: changes of a kind merge, e.g. every field set becomes "set category and amount". */
export type ChangeClause =
  | { kind: "assigned" | "unassigned" | "labelAdded" | "labelRemoved", names: string[] }
  | { kind: "fields", events: Extract<IssueEvent, { type: "ticketField" }>[] }
  | { kind: "single", event: IssueEvent }

const MERGED_NAMES = ["assigned", "unassigned", "labelAdded", "labelRemoved"] as const
type MergedNames = (typeof MERGED_NAMES)[number]

const isMergedNames = (type: IssueEvent["type"]): type is MergedNames => (MERGED_NAMES as readonly string[]).includes(type)

/** The clauses of a grouped line, in the order their first change happened. */
export const clausesOf = (entries: EventEntry[]): ChangeClause[] => {
  const clauses: ChangeClause[] = []
  for (const { event } of entries) {
    if (isMergedNames(event.type) && "name" in event && event.name) {
      const kind = event.type
      const existing = clauses.find((clause) => clause.kind === kind)
      if (existing && "names" in existing) {
        existing.names.push(event.name)
      } else {
        clauses.push({ kind, names: [event.name] })
      }
    } else if (event.type === "ticketField" && event.value !== null) {
      const existing = clauses.find((clause) => clause.kind === "fields")
      if (existing && existing.kind === "fields") {
        existing.events.push(event)
      } else {
        clauses.push({ kind: "fields", events: [event] })
      }
    } else {
      clauses.push({ kind: "single", event })
    }
  }
  return clauses
}

/** How many changes a grouped line names without their values — what "Show N changes" reveals. */
export const hiddenChanges = (clauses: ChangeClause[]) =>
  clauses.reduce((count, clause) => count + (clause.kind === "fields" && clause.events.length > 1 ? clause.events.length : 0), 0)
