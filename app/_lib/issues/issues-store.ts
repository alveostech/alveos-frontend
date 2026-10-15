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
import type { ApprovalToken, Delegation, TokenCheck } from "./approvals"
import type { TicketingConfig } from "./ticket-config"
import type { TicketEnv, TicketFieldPatch, TicketResult } from "./ticket-engine"
import type { ApprovalChannel, ApprovalOutcome, TicketAudience, TicketStage, TicketType } from "./types"
import type { TransitionValues } from "./workflow"
import { checkToken, consumeToken, createToken } from "./approvals"
import { LABEL_COLORS } from "./types"
import { seedDelegations, seedIssues, seedMeta, seedTicketingConfig } from "./mock-data"
import { DEFAULT_TICKETING_CONFIG } from "./ticket-config"
import {
  awaitsDecisionFrom,
  decideApproval,
  newTicketData,
  registerReply,
  sendReminder,
  tickTicket,
  transferGroup,
  transition,
  updateFields,
} from "./ticket-engine"

/*
 * In-memory stand-in for the issues API, until the backend exists.
 * Module-level, so issues survive client navigation — but not a page reload.
 * Each mutation mirrors a future endpoint: swap its body for an SDK call and
 * keep the signatures, the components won't change.
 */

/** What the help-desk flow needs besides the tickets: its configuration, delegations and approval links. */
export type TicketingState = {
  config: TicketingConfig
  delegations: Delegation[]
  tokens: ApprovalToken[]
}

export type IssuesState = {
  ready: boolean
  issues: Issue[]
  meta: IssueMeta
  ticketing: TicketingState
}

const EMPTY_STATE: IssuesState = {
  ready: false,
  issues: [],
  meta: { team: [], labels: [], drops: { current: null, list: [] } },
  ticketing: { config: DEFAULT_TICKETING_CONFIG, delegations: [], tokens: [] },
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
  /** Plain text for a new to-do; with `done` when it was ticked off while creating. */
  tasks?: (string | { text: string, done: boolean })[]
  type?: TicketType
  audience?: TicketAudience
} & Partial<Pick<Issue, "priority" | "labels" | "assignees" | "accepted" | "drop" | "due">>

/** What the ticket engine needs to judge a ticket as things stand at `now`. */
export const ticketEnv = (current: IssuesState, now: number): TicketEnv => ({
  config: current.ticketing.config,
  delegations: current.ticketing.delegations,
  team: current.meta.team,
  now,
  issues: current.issues,
})

/** Runs one engine action on a ticket and stores what it returns; a refusal changes nothing. */
const runTicket = (id: number, run: (issue: Issue, env: TicketEnv) => TicketResult): TicketResult => {
  const issue = state.issues.find((item) => item.id === id)
  if (!issue) {
    return { ok: false, reason: "noTransition" }
  }
  const now = Date.now()
  const result = run(issue, ticketEnv(state, now))
  if (result.ok && result.issue !== issue) {
    mapIssue(id, () => ({ ...result.issue, updatedAt: now }))
  }
  return result
}

export const hasPendingApproval = (issue: Issue) =>
  issue.ticket.stage === "approval" && issue.ticket.approval?.status === "pending"

/** The link of the seeded demo tickets, so the approval page survives a reload of the mock. */
const demoToken = (id: number) => `demo-${id}`

const newToken = () => `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll("-", "")

export const issuesStore = {
  /** Loads the fixtures once per signed-in user. */
  seed: (me: string) => {
    if (seededFor === me) {
      return
    }
    seededFor = me
    const now = Date.now()
    const config = seedTicketingConfig(me)
    const seeded: IssuesState = {
      ready: true,
      issues: seedIssues(me, now, config),
      meta: seedMeta(me),
      ticketing: { config, delegations: seedDelegations(me, now), tokens: [] },
    }
    const env = ticketEnv(seeded, now)
    const tokens = seeded.issues
      .filter((issue) => awaitsDecisionFrom(issue, me, env))
      .map((issue) => createToken(demoToken(issue.id), issue.id, me, now, config.tokenTtlHours))
    setState({ ...seeded, ticketing: { ...seeded.ticketing, tokens } })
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
      timeLog: [],
      state: "open",
      start: null,
      due: input.due ?? null,
      drop: input.drop ?? null,
      tasks: (input.tasks ?? []).map((task) =>
        typeof task === "string" ? { id: newId("task"), text: task, done: false } : { id: newId("task"), ...task },
      ),
      createdAt: now,
      updatedAt: now,
      closedAt: null,
      createdBy: who,
      activity: [eventEntry(who, { type: "created", status: input.status })],
      ticket: newTicketData(input.type ?? "service_request", who, state.ticketing.config, input.audience),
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

  /** Opens or closes the issue, stamping when it was closed. A ticket with approvals pending stays open. */
  setState: (id: number, issueState: IssueState, who: string) => {
    const issue = state.issues.find((item) => item.id === id)
    if (issueState !== "open" && issue && hasPendingApproval(issue)) {
      return
    }
    issuesStore.update(
      id,
      { state: issueState, closedAt: issueState === "open" ? null : Date.now() },
      who,
      { type: "state", to: issueState },
    )
  },

  /** `internal` comments stay with the team; the others are replies the requester sees. */
  comment: (id: number, who: string, text: string, internal = true) => {
    const now = Date.now()
    mapIssue(id, (issue) => ({
      ...registerReply(issue, who, internal, now),
      updatedAt: now,
      activity: [...issue.activity, { id: newId("comment"), at: now, who, kind: "comment", text, internal }],
    }))
  },

  /** Adds a time entry; the hours spent are its total, never typed in by hand. */
  logTime: (id: number, who: string, hours: number, note: string) => {
    const at = Date.now()
    mapIssue(id, (issue) => {
      const timeLog = [...issue.timeLog, { id: newId("time"), who, at, hours, note }]
      return {
        ...issue,
        timeLog,
        spent: timeLog.reduce((total, entry) => total + entry.hours, 0),
        updatedAt: at,
        activity: [...issue.activity, eventEntry(who, { type: "spent", hours })],
      }
    })
  },

  /* ---------- help-desk flow: every change goes through the ticket engine ---------- */

  transition: (id: number, to: TicketStage, who: string, values?: TransitionValues) =>
    runTicket(id, (issue, env) => transition(issue, to, who, env, values)),

  decide: (id: number, who: string, outcome: ApprovalOutcome, note: string, channel: ApprovalChannel = "web") =>
    runTicket(id, (issue, env) => decideApproval(issue, who, outcome, note, channel, env)),

  updateTicket: (id: number, patch: TicketFieldPatch, who: string) =>
    runTicket(id, (issue, env) => updateFields(issue, patch, who, env)),

  transferGroup: (id: number, group: string, note: string, who: string) =>
    runTicket(id, (issue, env) => transferGroup(issue, group, note, who, env)),

  remind: (id: number, who: string) => runTicket(id, (issue, env) => sendReminder(issue, who, env)),

  /**
   * The background job: reminders, escalations, SLA warnings, automatic
   * closure. Called on a timer, never from inside another change.
   */
  tick: (now: number) => {
    const env = ticketEnv(state, now)
    const issues = state.issues.map((issue) => tickTicket(issue, env))
    if (issues.some((issue, index) => issue !== state.issues[index])) {
      setState({ ...state, issues })
    }
  },

  /** Opens a follow-up for a closed ticket, which can't be reopened; returns its number. */
  createFollowUp: (id: number, who: string): number | null => {
    const source = state.issues.find((issue) => issue.id === id)
    if (!source) {
      return null
    }
    const followUp = issuesStore.create({ title: source.title, status: "todo", type: source.ticket.type }, who)
    const { category, department } = source.ticket
    issuesStore.updateTicket(followUp, { category, department }, who)
    const link = (issue: Issue, other: number): Issue => ({
      ...issue,
      ticket: { ...issue.ticket, linked: [...issue.ticket.linked, other] },
      activity: [...issue.activity, eventEntry(who, { type: "linked", id: other })],
    })
    mapIssue(id, (issue) => link(issue, followUp))
    mapIssue(followUp, (issue) => link(issue, id))
    return followUp
  },

  addDelegation: (from: string, to: string, start: number, end: number) => {
    const delegation: Delegation = { id: newId("delegation"), from, to, start, end }
    setState({
      ...state,
      ticketing: { ...state.ticketing, delegations: [...state.ticketing.delegations, delegation] },
    })
  },

  removeDelegation: (id: string) => {
    setState({
      ...state,
      ticketing: {
        ...state.ticketing,
        delegations: state.ticketing.delegations.filter((delegation) => delegation.id !== id),
      },
    })
  },

  /** A personal, single-use link to decide on a ticket without opening the app. */
  approvalLink: (id: number, approver: string): string => {
    const now = Date.now()
    const demo = checkToken(state.ticketing.tokens, demoToken(id), now)
    if (demo.ok && demo.record.approver === approver) {
      return demoToken(id)
    }
    const token = newToken()
    const record = createToken(token, id, approver, now, state.ticketing.config.tokenTtlHours)
    setState({ ...state, ticketing: { ...state.ticketing, tokens: [...state.ticketing.tokens, record] } })
    return token
  },

  checkApprovalLink: (token: string): TokenCheck => checkToken(state.ticketing.tokens, token, Date.now()),

  /** Decides as the link's approver; the link is spent only when the decision is accepted. */
  decideWithLink: (token: string, outcome: ApprovalOutcome, note: string): TicketResult => {
    const check = checkToken(state.ticketing.tokens, token, Date.now())
    if (!check.ok) {
      return { ok: false, reason: "approvalNotPending" }
    }
    const result = issuesStore.decide(check.record.issueId, check.record.approver, outcome, note, "mobile")
    if (result.ok) {
      setState({
        ...state,
        ticketing: { ...state.ticketing, tokens: consumeToken(state.ticketing.tokens, token, Date.now()) },
      })
    }
    return result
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
