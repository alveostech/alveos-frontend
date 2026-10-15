import type { Delegation } from "./approvals.ts"
import type { TicketingConfig } from "./ticket-config.ts"
import type {
  ApprovalChannel,
  ApprovalOutcome,
  Issue,
  IssueEvent,
  SlaMetric,
  TicketAudience,
  TicketData,
  TicketFieldName,
  TicketLevel,
  TicketStage,
  TicketType,
} from "./types.ts"
import type { BlockReason, TransitionContext, TransitionOption, TransitionValues } from "./workflow.ts"
import {
  canDecide,
  changedInvalidatingField,
  decide,
  hasDecisions,
  matchRule,
  remind,
  startChain,
  tickChain,
} from "./approvals.ts"
import { pickAssignee, routeFor } from "./routing.ts"
import { priorityFor, slaStatus } from "./sla.ts"
import { SYSTEM_ACTOR, TICKET_LEVELS } from "./types.ts"
import { checkTransition, findWorkflow, latestWorkflow, rolesOf, transitionOptions } from "./workflow.ts"

/*
 * The only way a ticket's stage, approvals or routing change. Every function
 * takes the ticket and returns a new one with the matching entries appended to
 * its log — or the reason it refused. Pure: the store calls it today, and an
 * API would run the same rules server-side.
 */

export type TicketEnv = {
  config: TicketingConfig
  delegations: Delegation[]
  /** The operators. */
  team: string[]
  now: number
  /** Every ticket, to weigh workloads when routing. */
  issues: Issue[]
}

export type TicketResult = { ok: true, issue: Issue } | { ok: false, reason: BlockReason }

const DAY_MS = 24 * 60 * 60 * 1000

const ok = (issue: Issue): TicketResult => ({ ok: true, issue })
const refuse = (reason: BlockReason): TicketResult => ({ ok: false, reason })

let sequence = 0

const record = (issue: Issue, who: string, event: IssueEvent, at: number): Issue => ({
  ...issue,
  activity: [
    ...issue.activity,
    { id: `ticket-${at.toString(36)}-${(sequence++).toString(36)}`, at, who, kind: "event", event },
  ],
})

const patchTicket = (issue: Issue, patch: Partial<TicketData>): Issue => ({
  ...issue,
  ticket: { ...issue.ticket, ...patch },
})

export const newTicketData = (
  type: TicketType,
  requester: string,
  config: TicketingConfig,
  audience: TicketAudience = "internal",
): TicketData => ({
  type,
  audience,
  stage: "new",
  waitReason: null,
  workflowVersion: latestWorkflow(config.workflows, type)?.version ?? 1,
  requester,
  department: null,
  category: null,
  group: null,
  impact: null,
  urgency: null,
  amount: null,
  resolution: null,
  resolvedAt: null,
  firstResponseAt: null,
  transfers: 0,
  linked: [],
  approval: null,
})

/** The workflow version the ticket was born with. */
export const workflowOf = (config: TicketingConfig, issue: Issue) => {
  const workflow =
    findWorkflow(config.workflows, issue.ticket.type, issue.ticket.workflowVersion) ??
    latestWorkflow(config.workflows, issue.ticket.type)
  if (!workflow) {
    throw new Error(`No workflow for ticket type "${issue.ticket.type}"`)
  }
  return workflow
}

/** The approval rule the ticket falls under — none when its workflow has no approval stage. */
export const approvalRuleFor = (config: TicketingConfig, issue: Issue) =>
  workflowOf(config, issue).stages.includes("approval") ? matchRule(config.approvalRules, issue) : null

const contextFor = (issue: Issue, user: string, env: TicketEnv): TransitionContext => ({
  roles: user === SYSTEM_ACTOR ? ["system"] : rolesOf(issue, user, env.team),
  now: env.now,
  ruleApplies: !!approvalRuleFor(env.config, issue),
})

/**
 * The moves `user` could make now, each with the reason it is blocked. Ending
 * triage is one move: where it leads depends on whether an approval rule applies.
 */
export const optionsFor = (issue: Issue, user: string, env: TicketEnv): TransitionOption[] => {
  const context = contextFor(issue, user, env)
  const workflow = workflowOf(env.config, issue)
  if (issue.ticket.stage === "triage" && context.ruleApplies) {
    return [{ to: "approval", blocked: context.roles.includes("operator") ? null : "actor", requires: [] }]
  }
  // A hold ends one of two ways, depending on who it waits for: never offer the other.
  const resubmits = issue.ticket.waitReason === "requester"
  return transitionOptions(workflow, issue, context).filter(
    (option) => issue.ticket.stage !== "waiting" || (option.to === "approval") === resubmits,
  )
}

const routeToGroup = (issue: Issue, env: TicketEnv): Issue => {
  const route = issue.ticket.group ? null : routeFor(env.config.routing, issue)
  if (!route || !issue.ticket.category) {
    return issue
  }
  return record(patchTicket(issue, { group: route.group }), SYSTEM_ACTOR, { type: "group", to: route.group, note: "" }, env.now)
}

const autoAssign = (issue: Issue, env: TicketEnv): Issue => {
  const group = env.config.groups.find((item) => item.name === issue.ticket.group)
  if (issue.assignees.length > 0 || !group) {
    return issue
  }
  const strategy = routeFor(env.config.routing, issue)?.strategy ?? "least_loaded"
  // Every ticket the group has already handed out moves the round-robin on by one.
  const cursor = env.issues.filter(
    (item) => item.id !== issue.id && item.ticket.group === group.name && item.assignees.length > 0,
  ).length
  const name = pickAssignee(strategy, group, issue, env.issues, cursor)
  return name ? record({ ...issue, assignees: [name] }, SYSTEM_ACTOR, { type: "assigned", name }, env.now) : issue
}

const applyStage = (issue: Issue, to: TicketStage, who: string, env: TicketEnv, values: TransitionValues = {}): Issue => {
  const { ticket } = issue
  const note = values.note?.trim() || undefined
  let next = patchTicket(issue, {
    stage: to,
    waitReason: to === "waiting" ? (values.waitReason ?? null) : null,
    resolution: to === "resolved" ? { note: note ?? "", category: values.closureCategory ?? "" } : ticket.resolution,
    resolvedAt: to === "resolved" ? env.now : to === "in_progress" ? null : ticket.resolvedAt,
  })
  next = record(
    next,
    who,
    { type: "stage", from: ticket.stage, to, ...(to === "waiting" && values.waitReason ? { reason: values.waitReason } : {}), ...(note ? { note } : {}) },
    env.now,
  )
  if (to === "triage") {
    next = routeToGroup(next, env)
  }
  return to === "in_progress" ? autoAssign(next, env) : next
}

/** Moves the ticket where the outcome of its approval chain sends it. */
const settleApproval = (issue: Issue, env: TicketEnv): Issue => {
  const chain = issue.ticket.approval
  if (issue.ticket.stage !== "approval" || !chain || chain.status === "pending") {
    return issue
  }
  if (chain.status === "approved") {
    return applyStage(issue, "in_progress", SYSTEM_ACTOR, env)
  }
  const note = chain.levels.flatMap((level) => level.decisions).find((decision) => decision.outcome === chain.status)?.note
  return chain.status === "rejected"
    ? applyStage(issue, "rejected", SYSTEM_ACTOR, env, { note })
    : applyStage(issue, "waiting", SYSTEM_ACTOR, env, { waitReason: "requester", note })
}

/** Sends the ticket to its approvers; every run starts again from the first level. */
const startApproval = (issue: Issue, env: TicketEnv): Issue => {
  const rule = approvalRuleFor(env.config, issue)
  if (!rule) {
    return applyStage(issue, "in_progress", SYSTEM_ACTOR, env)
  }
  const round = (issue.ticket.approval?.round ?? 0) + 1
  const chain = startChain(rule, issue, env.config.directory, env.now, round)
  let next = issue.ticket.stage === "approval" ? issue : applyStage(issue, "approval", SYSTEM_ACTOR, env)
  next = patchTicket(next, { approval: chain })
  next = record(next, SYSTEM_ACTOR, { type: "approvalStarted", rule: rule.name, round }, env.now)
  return settleApproval(next, env)
}

export const transition = (
  issue: Issue,
  to: TicketStage,
  user: string,
  env: TicketEnv,
  values: TransitionValues = {},
): TicketResult => {
  const context = contextFor(issue, user, env)
  if (issue.ticket.stage === "triage" && to === "approval") {
    // The system opens the approval, but only an operator can end triage.
    if (!context.ruleApplies) {
      return refuse("approvalRuleApplies")
    }
    return context.roles.includes("operator") ? ok(startApproval(issue, env)) : refuse("actor")
  }
  const blocked = checkTransition(workflowOf(env.config, issue), issue, to, context, values)
  if (blocked) {
    return refuse(blocked)
  }
  return ok(to === "approval" ? startApproval(issue, env) : applyStage(issue, to, user, env, values))
}

export const decideApproval = (
  issue: Issue,
  user: string,
  outcome: ApprovalOutcome,
  note: string,
  channel: ApprovalChannel,
  env: TicketEnv,
): TicketResult => {
  if (issue.ticket.stage !== "approval") {
    return refuse("approvalNotPending")
  }
  const result = decide(issue.ticket.approval, { user, outcome, note, channel, now: env.now }, issue.ticket.requester, env.delegations)
  if (!result.ok) {
    return refuse(result.reason)
  }
  const { decision } = result
  const next = record(
    patchTicket(issue, { approval: result.chain }),
    user,
    { type: "approvalDecision", level: result.level, outcome, channel, note: decision.note, onBehalfOf: decision.onBehalfOf },
    env.now,
  )
  return ok(settleApproval(next, env))
}

/** Whether the ticket is waiting for a decision `user` can give right now. */
export const awaitsDecisionFrom = (issue: Issue, user: string, env: TicketEnv) =>
  issue.ticket.stage === "approval" &&
  canDecide(issue.ticket.approval, user, issue.ticket.requester, env.delegations, env.now).ok

export const sendReminder = (issue: Issue, user: string, env: TicketEnv): TicketResult => {
  const chain = issue.ticket.approval
  if (issue.ticket.stage !== "approval" || chain?.status !== "pending") {
    return refuse("approvalNotPending")
  }
  const reminded = remind(chain, env.now)
  const level = chain.levels.findIndex((item) => item.status === "pending")
  return ok(
    record(patchTicket(issue, { approval: reminded.chain }), user, { type: "approvalReminder", level, names: reminded.names }, env.now),
  )
}

export type TicketFieldPatch = Partial<Pick<TicketData, TicketFieldName>>

const FIELDS: TicketFieldName[] = ["type", "category", "department", "impact", "urgency", "amount"]

/** Edits the ticket's own fields, and everything that follows from them: priority, routing, approvals. */
export const updateFields = (issue: Issue, patch: TicketFieldPatch, user: string, env: TicketEnv): TicketResult => {
  const { ticket } = issue
  const changed = FIELDS.filter((field) => field in patch && patch[field] !== ticket[field])
  if (changed.length === 0) {
    return ok(issue)
  }
  const early = ticket.stage === "new" || ticket.stage === "triage"
  // The type picks the workflow, so it is settled once triage is over.
  if (changed.includes("type") && !early) {
    return refuse("fieldLocked")
  }
  let next = patchTicket(issue, patch)
  if (changed.includes("type")) {
    next = patchTicket(next, { workflowVersion: latestWorkflow(env.config.workflows, next.ticket.type)?.version ?? 1 })
  }
  for (const field of changed) {
    const value = next.ticket[field]
    next = record(next, user, { type: "ticketField", field, value: value === null ? null : String(value) }, env.now)
  }

  const priority = priorityFor(env.config.priorityMatrix, next.ticket.impact, next.ticket.urgency)
  if (priority && priority !== next.priority) {
    next = record({ ...next, priority }, SYSTEM_ACTOR, { type: "priority", to: priority }, env.now)
  }
  if (early) {
    next = routeToGroup(next, env)
  }

  const chain = next.ticket.approval
  const rule = env.config.approvalRules.find((item) => item.id === chain?.ruleId)
  if (next.ticket.stage === "approval" && chain?.status === "pending" && rule) {
    const field = changedInvalidatingField(chain, rule, next)
    if (field && hasDecisions(chain)) {
      // What the approvers signed off no longer matches the ticket: start over.
      next = record(next, SYSTEM_ACTOR, { type: "approvalInvalidated", field }, env.now)
      next = startApproval(next, env)
    } else if (field) {
      next = patchTicket(next, { approval: startChain(rule, next, env.config.directory, env.now, chain.round) })
    }
  }
  return ok(next)
}

/** Hands the ticket to another group. Moving it between groups needs a note, and is counted. */
export const transferGroup = (issue: Issue, group: string, note: string, user: string, env: TicketEnv): TicketResult => {
  const from = issue.ticket.group
  if (group === from) {
    return ok(issue)
  }
  const roles = rolesOf(issue, user, env.team)
  if (!roles.includes("operator") && !roles.includes("assignee")) {
    return refuse("actor")
  }
  if (from && !note.trim()) {
    return refuse("missingNote")
  }
  return ok(
    record(
      patchTicket(issue, { group, transfers: issue.ticket.transfers + (from ? 1 : 0) }),
      user,
      { type: "group", to: group, note: note.trim() },
      env.now,
    ),
  )
}

/** A reply the requester can see from someone else stops the first-response clock. */
export const registerReply = (issue: Issue, user: string, internal: boolean, now: number): Issue =>
  internal || user === issue.ticket.requester || issue.ticket.firstResponseAt !== null
    ? issue
    : patchTicket(issue, { firstResponseAt: now })

const hasSlaEvent = (issue: Issue, type: "slaWarning" | "slaBreached", metric: SlaMetric) =>
  issue.activity.some((entry) => entry.kind === "event" && entry.event.type === type && entry.event.metric === metric)

const afterBreach = (issue: Issue, env: TicketEnv): Issue => {
  const { sla, directory, priorityMatrix } = env.config
  let next = issue
  if (sla.onBreach.includes("assign_lead")) {
    const lead = directory.managers[next.assignees[0] ?? ""]
    if (lead && !next.assignees.includes(lead)) {
      next = record({ ...next, assignees: [...next.assignees, lead] }, SYSTEM_ACTOR, { type: "assigned", name: lead }, env.now)
    }
  }
  const urgency = next.ticket.urgency
  if (sla.onBreach.includes("raise_urgency") && urgency && urgency !== "high") {
    const raised: TicketLevel = TICKET_LEVELS[TICKET_LEVELS.indexOf(urgency) - 1]
    next = record(patchTicket(next, { urgency: raised }), SYSTEM_ACTOR, { type: "ticketField", field: "urgency", value: raised }, env.now)
    const priority = priorityFor(priorityMatrix, next.ticket.impact, raised)
    if (priority && priority !== next.priority) {
      next = record({ ...next, priority }, SYSTEM_ACTOR, { type: "priority", to: priority }, env.now)
    }
  }
  return next
}

/**
 * What time alone does to a ticket: automatic triage, approval reminders and
 * escalations, SLA warnings and breaches, automatic closure. Run from a
 * background job, never inside a transition. Returns the same object when
 * nothing was due.
 */
export const tickTicket = (issue: Issue, env: TicketEnv): Issue => {
  const { config, now } = env
  const workflow = workflowOf(config, issue)
  let next = issue

  if (next.ticket.stage === "new" && workflow.autoTriage) {
    next = applyStage(next, "triage", SYSTEM_ACTOR, env)
  }

  const chain = next.ticket.approval
  const rule = config.approvalRules.find((item) => item.id === chain?.ruleId)
  if (next.ticket.stage === "approval" && chain?.status === "pending" && rule) {
    const ticked = tickChain(chain, rule, next, config.directory, now)
    if (ticked.effects.length > 0) {
      next = patchTicket(next, { approval: ticked.chain })
      for (const effect of ticked.effects) {
        const event: IssueEvent =
          effect.type === "reminder"
            ? { type: "approvalReminder", level: effect.level, names: effect.names }
            : effect.type === "escalated"
              ? { type: "approvalEscalated", level: effect.level, names: effect.names }
              : { type: "approvalAutoApproved", level: effect.level }
        next = record(next, SYSTEM_ACTOR, event, now)
      }
      next = settleApproval(next, env)
    }
  }

  const { resolvedAt } = next.ticket
  if (
    next.ticket.stage === "resolved" &&
    resolvedAt !== null &&
    now - resolvedAt >= workflow.autoCloseDays * DAY_MS &&
    checkTransition(workflow, next, "closed", { roles: ["system"], now, ruleApplies: false }) === null
  ) {
    next = applyStage(next, "closed", SYSTEM_ACTOR, env)
  }

  for (const metric of ["first_response", "resolution"] as const) {
    const status = slaStatus(next, metric, config.sla, config.calendar, now)
    if (!status) {
      continue
    }
    const breached = status.state === "breached" || status.state === "missed"
    if (status.state === "warning" && !hasSlaEvent(next, "slaWarning", metric)) {
      next = record(next, SYSTEM_ACTOR, { type: "slaWarning", metric }, now)
    }
    if (breached && !hasSlaEvent(next, "slaBreached", metric)) {
      next = record(next, SYSTEM_ACTOR, { type: "slaBreached", metric }, status.breachedAt ?? now)
      next = afterBreach(next, env)
    }
  }
  return next
}
