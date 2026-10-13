import type { Issue, TicketStage, TicketType, WaitReason } from "./types"

/*
 * The ticket lifecycle as a state machine. A workflow is data: its stages,
 * the transitions between them, who may run each one and which guards it must
 * pass. Nothing here knows about a specific workflow — see `ticket-config.ts`.
 */

export type TransitionActor = "operator" | "assignee" | "requester" | "system"

export type TransitionGuard =
  | "approvalRuleApplies"
  | "noApprovalRule"
  | "triageComplete"
  | "approvalApproved"
  | "approvalRejected"
  | "approvalChangesRequested"
  | "waitingOnRequester"
  | "notWaitingOnRequester"
  | "withinReopenWindow"
  | "noPendingApproval"

/** What the person running the transition has to supply. */
export type TransitionInput = "waitReason" | "resolution"

export type WorkflowTransition = {
  from: TicketStage
  to: TicketStage
  actors: TransitionActor[]
  guards?: TransitionGuard[]
  requires?: TransitionInput[]
}

export type WorkflowDefinition = {
  type: TicketType
  version: number
  stages: TicketStage[]
  transitions: WorkflowTransition[]
  /** New tickets move to triage on their own. */
  autoTriage: boolean
  /** How long the requester can reopen a resolved ticket. */
  reopenWindowDays: number
  /** A resolved ticket closes on its own after this long. */
  autoCloseDays: number
}

export type BlockReason =
  | "noTransition"
  | "actor"
  | TransitionGuard
  | "missingWaitReason"
  | "invalidWaitReason"
  | "missingResolution"
  | "missingNote"
  | "notApprover"
  | "selfApproval"
  | "alreadyDecided"
  | "approvalNotPending"
  | "fieldLocked"

export type TransitionContext = {
  /** Every role the person holds on this ticket. */
  roles: TransitionActor[]
  now: number
  /** Whether an approval rule matches the ticket as it is now. */
  ruleApplies: boolean
}

export type TransitionValues = {
  waitReason?: WaitReason
  note?: string
  closureCategory?: string
}

const DAY_MS = 24 * 60 * 60 * 1000

export const findWorkflow = (workflows: WorkflowDefinition[], type: TicketType, version: number) =>
  workflows.find((workflow) => workflow.type === type && workflow.version === version)

export const latestWorkflow = (workflows: WorkflowDefinition[], type: TicketType) =>
  workflows
    .filter((workflow) => workflow.type === type)
    .reduce<WorkflowDefinition | undefined>(
      (latest, workflow) => (!latest || workflow.version > latest.version ? workflow : latest),
      undefined,
    )

/** The roles `user` holds on the ticket; an empty name holds none. */
export const rolesOf = (issue: Issue, user: string, team: string[]): TransitionActor[] => {
  if (!user) {
    return []
  }
  const roles: TransitionActor[] = []
  if (team.includes(user)) {
    roles.push("operator")
  }
  if (issue.assignees.includes(user)) {
    roles.push("assignee")
  }
  if (issue.ticket.requester === user) {
    roles.push("requester")
  }
  return roles
}

const guardPasses = (
  guard: TransitionGuard,
  workflow: WorkflowDefinition,
  issue: Issue,
  context: TransitionContext,
) => {
  const { ticket } = issue
  switch (guard) {
    case "approvalRuleApplies":
      return context.ruleApplies
    case "noApprovalRule":
      return !context.ruleApplies
    case "triageComplete":
      return !!ticket.category && !!issue.priority && !!ticket.group
    case "approvalApproved":
      return ticket.approval?.status === "approved"
    case "approvalRejected":
      return ticket.approval?.status === "rejected"
    case "approvalChangesRequested":
      return ticket.approval?.status === "changes_requested"
    case "waitingOnRequester":
      return ticket.waitReason === "requester"
    case "notWaitingOnRequester":
      return ticket.waitReason !== "requester"
    case "withinReopenWindow":
      return ticket.resolvedAt !== null && context.now - ticket.resolvedAt <= workflow.reopenWindowDays * DAY_MS
    case "noPendingApproval":
      return ticket.approval?.status !== "pending"
  }
}

const inputProblem = (input: TransitionInput, values: TransitionValues): BlockReason | null => {
  if (input === "waitReason") {
    if (!values.waitReason) {
      return "missingWaitReason"
    }
    // Only an approver's request for changes puts a ticket back on the requester.
    return values.waitReason === "requester" ? "invalidWaitReason" : null
  }
  return values.note?.trim() && values.closureCategory?.trim() ? null : "missingResolution"
}

/**
 * Why `to` can't be reached, or `null` when it can. Leave `values` out to ask
 * "could this person start the transition?" — before any form is filled in.
 */
export const checkTransition = (
  workflow: WorkflowDefinition,
  issue: Issue,
  to: TicketStage,
  context: TransitionContext,
  values?: TransitionValues,
): BlockReason | null => {
  const transition = workflow.transitions.find((item) => item.from === issue.ticket.stage && item.to === to)
  if (!transition) {
    return "noTransition"
  }
  if (!transition.actors.some((actor) => context.roles.includes(actor))) {
    return "actor"
  }
  const failed = (transition.guards ?? []).find((guard) => !guardPasses(guard, workflow, issue, context))
  if (failed) {
    return failed
  }
  if (values) {
    for (const input of transition.requires ?? []) {
      const problem = inputProblem(input, values)
      if (problem) {
        return problem
      }
    }
  }
  return null
}

export type TransitionOption = {
  to: TicketStage
  blocked: BlockReason | null
  requires: TransitionInput[]
}

/** The moves a person could make from the current stage — the ones only the system runs are left out. */
export const transitionOptions = (
  workflow: WorkflowDefinition,
  issue: Issue,
  context: TransitionContext,
): TransitionOption[] =>
  workflow.transitions
    .filter((transition) => transition.from === issue.ticket.stage)
    .filter((transition) => transition.actors.some((actor) => actor !== "system"))
    .map((transition) => ({
      to: transition.to,
      blocked: checkTransition(workflow, issue, transition.to, context),
      requires: transition.requires ?? [],
    }))
