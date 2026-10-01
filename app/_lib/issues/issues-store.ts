import { useSyncExternalStore } from "react"
import type {
  ChecklistTask,
  Issue,
  IssueActivity,
  IssueEvent,
  IssueMeta,
  IssueState,
  IssueStatus,
  LabelColor,
} from "./types"
import { LABEL_COLORS } from "./types"
import { seedIssues, seedMeta } from "./mock-data"

/*
 * In-memory stand-in for the issues API, until the backend exists.
 * Module-level, so issues survive client navigation — but not a page reload.
 * Each mutation mirrors a future endpoint: swap its body for an SDK call and
 * keep the signatures, the components won't change.
 */

export type IssuesState = {
  ready: boolean
  issues: Issue[]
  meta: IssueMeta
}

const EMPTY_STATE: IssuesState = {
  ready: false,
  issues: [],
  meta: { team: [], labels: [], drops: { current: null, list: [] } },
}

let state = EMPTY_STATE
let seededFor: string | null = null
const listeners = new Set<() => void>()

const setState = (next: IssuesState) => {
  state = next
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useIssuesState = () =>
  useSyncExternalStore(subscribe, () => state, () => EMPTY_STATE)

let sequence = 0
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(sequence++).toString(36)}`

const eventEntry = (who: string, event: IssueEvent): IssueActivity => ({
  id: newId("event"),
  at: Date.now(),
  who,
  kind: "event",
  event,
})

const mapIssue = (id: number, update: (issue: Issue) => Issue) => {
  setState({
    ...state,
    issues: state.issues.map((issue) => (issue.id === id ? update(issue) : issue)),
  })
}

const labelColorFor = (name: string): LabelColor => {
  let hash = 0
  for (const char of name) {
    hash = (hash * 33 + char.charCodeAt(0)) >>> 0
  }
  return LABEL_COLORS[hash % LABEL_COLORS.length]
}

/** Uses the label's existing spelling when one matches, case-insensitively. */
const canonicalLabel = (name: string) =>
  state.meta.labels.find((label) => label.name.toLowerCase() === name.toLowerCase())?.name ?? name

export type NewIssue = {
  title: string
  status: IssueStatus
  body?: string
  tasks?: string[]
} & Partial<Pick<Issue, "priority" | "labels" | "assignees" | "accepted" | "drop" | "due">>

export const issuesStore = {
  /** Loads the fixtures once per signed-in user. */
  seed: (me: string) => {
    if (seededFor === me) {
      return
    }
    seededFor = me
    setState({ ready: true, issues: seedIssues(me, Date.now()), meta: seedMeta(me) })
  },

  create: (input: NewIssue, who: string): number => {
    const id = state.issues.reduce((max, issue) => Math.max(max, issue.id), 0) + 1
    const now = Date.now()
    const labels = (input.labels ?? []).map(canonicalLabel)
    const issue: Issue = {
      id,
      title: input.title.trim(),
      body: input.body ?? "",
      status: input.status,
      priority: input.priority ?? null,
      labels,
      assignees: input.assignees ?? [],
      accepted: input.accepted ?? [],
      effort: null,
      spent: null,
      state: "open",
      start: null,
      due: input.due ?? null,
      drop: input.drop ?? null,
      tasks: (input.tasks ?? []).map((text) => ({ id: newId("task"), text, done: false })),
      createdAt: now,
      updatedAt: now,
      closedAt: null,
      createdBy: who,
      activity: [eventEntry(who, { type: "created", status: input.status })],
    }
    setState({ ...state, issues: [...state.issues, issue] })
    return id
  },

  /** Applies `patch` and, when given, records `event` in the timeline. */
  update: (id: number, patch: Partial<Issue>, who: string, event?: IssueEvent) => {
    mapIssue(id, (issue) => ({
      ...issue,
      ...patch,
      updatedAt: Date.now(),
      activity: event ? [...issue.activity, eventEntry(who, event)] : issue.activity,
    }))
  },

  /** Opens or closes the issue, stamping when it was closed. */
  setState: (id: number, issueState: IssueState, who: string) => {
    issuesStore.update(
      id,
      { state: issueState, closedAt: issueState === "open" ? null : Date.now() },
      who,
      { type: "state", to: issueState },
    )
  },

  comment: (id: number, who: string, text: string) => {
    mapIssue(id, (issue) => ({
      ...issue,
      updatedAt: Date.now(),
      activity: [...issue.activity, { id: newId("comment"), at: Date.now(), who, kind: "comment", text }],
    }))
  },

  setTasks: (id: number, tasks: ChecklistTask[], who: string, event?: IssueEvent) => {
    issuesStore.update(id, { tasks }, who, event)
  },

  addTasks: (id: number, texts: string[], who: string, event?: IssueEvent) => {
    const issue = state.issues.find((item) => item.id === id)
    if (!issue) {
      return
    }
    const added = texts.map((text) => ({ id: newId("task"), text, done: false }))
    issuesStore.update(id, { tasks: [...issue.tasks, ...added] }, who, event)
  },

  remove: (ids: number[]) => {
    setState({ ...state, issues: state.issues.filter((issue) => !ids.includes(issue.id)) })
  },

  /** Deep copies, to put back later with `restore` (undo). */
  snapshot: (ids: number[]): Issue[] =>
    state.issues.filter((issue) => ids.includes(issue.id)).map((issue) => structuredClone(issue)),

  restore: (snapshot: Issue[]) => {
    const byId = new Map(snapshot.map((issue) => [issue.id, issue]))
    const kept = state.issues.map((issue) => byId.get(issue.id) ?? issue)
    const missing = snapshot.filter((issue) => !state.issues.some((item) => item.id === issue.id))
    setState({ ...state, issues: [...kept, ...missing] })
  },

  accept: (id: number, me: string) => {
    mapIssue(id, (issue) => ({
      ...issue,
      accepted: [...new Set([...issue.accepted, me])],
      updatedAt: Date.now(),
      activity: [...issue.activity, eventEntry(me, { type: "accepted" })],
    }))
  },

  reassign: (id: number, me: string, to: string) => {
    mapIssue(id, (issue) => {
      const assignees = issue.assignees.filter((name) => name !== me)
      if (!assignees.includes(to)) {
        assignees.push(to)
      }
      return {
        ...issue,
        assignees,
        accepted: issue.accepted.filter((name) => name !== me && name !== to),
        updatedAt: Date.now(),
        activity: [...issue.activity, eventEntry(me, { type: "reassigned", name: to })],
      }
    })
  },

  /** Adds a label to the organisation's list if it's new; returns its canonical name. */
  ensureLabel: (name: string): string => {
    const existing = state.meta.labels.find(
      (label) => label.name.toLowerCase() === name.toLowerCase(),
    )
    if (existing) {
      return existing.name
    }
    setState({
      ...state,
      meta: { ...state.meta, labels: [...state.meta.labels, { name, color: labelColorFor(name) }] },
    })
    return name
  },

  createDrop: (name: string, makeCurrent: boolean) => {
    const { drops } = state.meta
    setState({
      ...state,
      meta: {
        ...state.meta,
        drops: {
          current: makeCurrent || !drops.current ? name : drops.current,
          list: [...new Set([...drops.list, name])],
        },
      },
    })
  },

  setCurrentDrop: (name: string) => {
    setState({ ...state, meta: { ...state.meta, drops: { ...state.meta.drops, current: name } } })
  },

  /**
   * Closes the current drop: its unfinished issues move to `nextName`, which
   * becomes current. Returns the moved issues as they were, for undo.
   */
  closeDrop: (nextName: string, who: string): { from: string, moved: Issue[] } | null => {
    const current = state.meta.drops.current
    if (!current) {
      return null
    }
    const movingIds = state.issues
      .filter((issue) => issue.drop === current && issue.status !== "done" && issue.state === "open")
      .map((issue) => issue.id)
    const moved = issuesStore.snapshot(movingIds)
    issuesStore.createDrop(nextName, true)
    const now = Date.now()
    setState({
      ...state,
      issues: state.issues.map((issue) =>
        movingIds.includes(issue.id)
          ? {
              ...issue,
              drop: nextName,
              updatedAt: now,
              activity: [...issue.activity, eventEntry(who, { type: "drop", name: nextName })],
            }
          : issue,
      ),
    })
    return { from: current, moved }
  },
}

/** "Drop 4" after "Drop 3". */
export const nextDropName = (drops: string[]) => {
  const highest = drops.reduce((max, name) => {
    const match = /(\d+)\s*$/.exec(name)
    return match ? Math.max(max, Number(match[1])) : max
  }, 0)
  return `Drop ${highest + 1}`
}
