import type {
  ApprovalChain,
  ApprovalChannel,
  ApprovalDecision,
  ApprovalLevel,
  ApprovalOutcome,
  ApprovalPolicy,
  Issue,
  IssuePriority,
  TicketFieldName,
  TicketType,
} from "./types"

/*
 * Approval chains: which rule a ticket falls under, who has to approve at each
 * level, and what one decision does to the chain. Pure — the caller owns the
 * clock and the storage.
 */

export type ApproverRef =
  | { kind: "user", name: string }
  | { kind: "group", group: string }
  /** Resolved when the chain starts, from the ticket itself. */
  | { kind: "dynamic", role: "requester_manager" | "service_owner" }

export type ApprovalLevelRule = {
  name: string
  approvers: ApproverRef[]
  policy: ApprovalPolicy
  /** Only for the `quorum` policy. */
  quorum?: number
}

export type ApprovalRule = {
  id: string
  name: string
  /** Every condition given must hold; `minAmount` is exclusive ("over 1,000"). */
  conditions: {
    types?: TicketType[]
    categories?: string[]
    departments?: string[]
    priorities?: IssuePriority[]
    minAmount?: number
  }
  /** Run one after the other; the approvers inside a level decide in parallel. */
  levels: ApprovalLevelRule[]
  reminderHours: number
  escalationHours: number
  /** What happens at `escalationHours`: low-risk rules can approve on their own. */
  onTimeout: "escalate" | "auto_approve"
  escalateTo: ApproverRef[]
  /** Changing one of these after an approval voids the approvals given. */
  invalidatingFields: TicketFieldName[]
}

export type Directory = {
  /** Person → their direct manager. */
  managers: Record<string, string>
  groups: Record<string, string[]>
  /** Category → who owns the service. */
  serviceOwners: Record<string, string>
}

/** `from` hands their approvals to `to` between `start` and `end` (epoch ms, inclusive). */
export type Delegation = { id: string, from: string, to: string, start: number, end: number }

const HOUR_MS = 60 * 60 * 1000

export const matchRule = (rules: ApprovalRule[], issue: Issue): ApprovalRule | null => {
  const { ticket } = issue
  return (
    rules.find(({ conditions }) => {
      if (conditions.types && !conditions.types.includes(ticket.type)) {
        return false
      }
      if (conditions.categories && !(ticket.category && conditions.categories.includes(ticket.category))) {
        return false
      }
      if (conditions.departments && !(ticket.department && conditions.departments.includes(ticket.department))) {
        return false
      }
      if (conditions.priorities && !(issue.priority && conditions.priorities.includes(issue.priority))) {
        return false
      }
      if (conditions.minAmount !== undefined && !((ticket.amount ?? 0) > conditions.minAmount)) {
        return false
      }
      return true
    }) ?? null
  )
}

export const resolveApprovers = (refs: ApproverRef[], issue: Issue, directory: Directory): string[] => {
  const names = refs.flatMap((ref) => {
    switch (ref.kind) {
      case "user":
        return [ref.name]
      case "group":
        return directory.groups[ref.group] ?? []
      case "dynamic":
        return ref.role === "requester_manager"
          ? [directory.managers[issue.ticket.requester]]
          : [directory.serviceOwners[issue.ticket.category ?? ""]]
    }
  })
  return [...new Set(names.filter(Boolean))]
}

const fieldValue = (issue: Issue, field: TicketFieldName) => String(issue.ticket[field] ?? "")

/** The first invalidating field that no longer matches what the approvers saw. */
export const changedInvalidatingField = (
  chain: ApprovalChain,
  rule: ApprovalRule,
  issue: Issue,
): TicketFieldName | null =>
  rule.invalidatingFields.find((field) => chain.snapshot[field] !== fieldValue(issue, field)) ?? null

const neededFor = (policy: ApprovalPolicy, quorum: number | undefined, approvers: number) => {
  if (policy === "any") {
    return Math.min(1, approvers)
  }
  return policy === "quorum" ? Math.min(quorum ?? approvers, approvers) : approvers
}

/** Opens the next level still waiting, or closes the chain as approved when none is left. */
const advance = (chain: ApprovalChain, now: number): ApprovalChain => {
  const next = chain.levels.findIndex((level) => level.status === "waiting")
  if (next < 0) {
    return { ...chain, status: "approved" }
  }
  const level = chain.levels[next]
  const levels = chain.levels.map((item, index) =>
    index === next
      ? // A level nobody can approve would block the chain forever.
        level.approvers.length === 0
        ? { ...item, status: "approved" as const, startedAt: now, closedAt: now, autoApproved: true }
        : { ...item, status: "pending" as const, startedAt: now }
      : item,
  )
  const advanced = { ...chain, levels }
  return level.approvers.length === 0 ? advance(advanced, now) : advanced
}

export const startChain = (
  rule: ApprovalRule,
  issue: Issue,
  directory: Directory,
  now: number,
  round = 1,
): ApprovalChain => {
  const levels = rule.levels.map((level): ApprovalLevel => {
    const approvers = resolveApprovers(level.approvers, issue, directory)
    return {
      name: level.name,
      approvers,
      policy: level.policy,
      needed: neededFor(level.policy, level.quorum, approvers.length),
      status: "waiting",
      decisions: [],
      startedAt: null,
      closedAt: null,
      remindedAt: null,
      escalatedTo: [],
      autoApproved: false,
    }
  })
  const snapshot = Object.fromEntries(rule.invalidatingFields.map((field) => [field, fieldValue(issue, field)]))
  return advance({ ruleId: rule.id, status: "pending", levels, snapshot, round }, now)
}

export const currentLevelIndex = (chain: ApprovalChain) => chain.levels.findIndex((level) => level.status === "pending")

export const hasDecisions = (chain: ApprovalChain) => chain.levels.some((level) => level.decisions.length > 0)

export const approvalsGiven = (level: ApprovalLevel) =>
  level.decisions.filter((decision) => decision.outcome === "approved").length

/** Approvers of the level nobody has answered for yet. */
export const pendingApprovers = (level: ApprovalLevel) =>
  level.approvers.filter(
    (name) => !level.decisions.some((decision) => (decision.onBehalfOf ?? decision.approver) === name),
  )

export const activeDelegation = (delegations: Delegation[], from: string, now: number) =>
  delegations.find((delegation) => delegation.from === from && delegation.start <= now && now <= delegation.end)

export type DecisionCheck =
  | { ok: true, onBehalfOf: string | null }
  | { ok: false, reason: "approvalNotPending" | "selfApproval" | "notApprover" | "alreadyDecided" }

/** Whether `user` can decide on the chain's current level, and for whom. */
export const canDecide = (
  chain: ApprovalChain | null,
  user: string,
  requester: string,
  delegations: Delegation[],
  now: number,
): DecisionCheck => {
  const level = chain?.status === "pending" ? chain.levels[currentLevelIndex(chain)] : undefined
  if (!level) {
    return { ok: false, reason: "approvalNotPending" }
  }
  // Separation of duties: holding the right role doesn't let you approve your own request.
  if (user === requester) {
    return { ok: false, reason: "selfApproval" }
  }
  if (level.decisions.some((decision) => decision.approver === user)) {
    return { ok: false, reason: "alreadyDecided" }
  }
  const pending = pendingApprovers(level)
  if (pending.includes(user)) {
    return { ok: true, onBehalfOf: null }
  }
  const delegator = pending.find((name) => activeDelegation(delegations, name, now)?.to === user)
  if (delegator) {
    return { ok: true, onBehalfOf: delegator }
  }
  if (level.escalatedTo.includes(user) && pending.length > 0) {
    return { ok: true, onBehalfOf: pending[0] }
  }
  return { ok: false, reason: level.approvers.includes(user) ? "alreadyDecided" : "notApprover" }
}

export type DecisionInput = {
  user: string
  outcome: ApprovalOutcome
  note: string
  channel: ApprovalChannel
  now: number
}

export type DecisionResult =
  | { ok: true, chain: ApprovalChain, level: number, decision: ApprovalDecision }
  | { ok: false, reason: "approvalNotPending" | "selfApproval" | "notApprover" | "alreadyDecided" | "missingNote" }

export const decide = (
  chain: ApprovalChain | null,
  input: DecisionInput,
  requester: string,
  delegations: Delegation[],
): DecisionResult => {
  const check = canDecide(chain, input.user, requester, delegations, input.now)
  if (!chain || !check.ok) {
    return { ok: false, reason: check.ok ? "approvalNotPending" : check.reason }
  }
  const note = input.note.trim()
  if (input.outcome !== "approved" && !note) {
    return { ok: false, reason: "missingNote" }
  }
  const index = currentLevelIndex(chain)
  const decision: ApprovalDecision = {
    approver: input.user,
    onBehalfOf: check.onBehalfOf,
    outcome: input.outcome,
    note,
    channel: input.channel,
    at: input.now,
  }
  const level = { ...chain.levels[index], decisions: [...chain.levels[index].decisions, decision] }
  const closed =
    input.outcome !== "approved" ? input.outcome : approvalsGiven(level) >= level.needed ? "approved" : null
  if (closed) {
    level.status = closed
    level.closedAt = input.now
  }
  const levels = chain.levels.map((item, itemIndex) => (itemIndex === index ? level : item))
  const next: ApprovalChain =
    closed === null
      ? { ...chain, levels }
      : closed === "approved"
        ? advance({ ...chain, levels }, input.now)
        : { ...chain, levels, status: closed }
  return { ok: true, chain: next, level: index, decision }
}

export type ChainEffect =
  | { type: "reminder", level: number, names: string[] }
  | { type: "escalated", level: number, names: string[] }
  | { type: "autoApproved", level: number }

/** When the level's reminder and escalation are due; `null` once they have fired. */
export const levelDeadlines = (level: ApprovalLevel, rule: ApprovalRule) => {
  if (level.status !== "pending" || level.startedAt === null) {
    return { reminderAt: null, escalationAt: null }
  }
  return {
    reminderAt: level.remindedAt === null ? level.startedAt + rule.reminderHours * HOUR_MS : null,
    escalationAt: level.escalatedTo.length === 0 ? level.startedAt + rule.escalationHours * HOUR_MS : null,
  }
}

/** Marks the current level as reminded now; returns who was nudged. */
export const remind = (chain: ApprovalChain, now: number): { chain: ApprovalChain, names: string[] } => {
  const index = currentLevelIndex(chain)
  if (index < 0) {
    return { chain, names: [] }
  }
  const names = pendingApprovers(chain.levels[index])
  const levels = chain.levels.map((level, levelIndex) => (levelIndex === index ? { ...level, remindedAt: now } : level))
  return { chain: { ...chain, levels }, names }
}

/** Fires the reminder or the escalation that has come due on the current level. */
export const tickChain = (
  chain: ApprovalChain,
  rule: ApprovalRule,
  issue: Issue,
  directory: Directory,
  now: number,
): { chain: ApprovalChain, effects: ChainEffect[] } => {
  const index = chain.status === "pending" ? currentLevelIndex(chain) : -1
  const level = chain.levels[index]
  if (!level) {
    return { chain, effects: [] }
  }
  const { reminderAt, escalationAt } = levelDeadlines(level, rule)
  if (escalationAt !== null && now >= escalationAt) {
    if (rule.onTimeout === "auto_approve") {
      const levels = chain.levels.map((item, itemIndex) =>
        itemIndex === index ? { ...item, status: "approved" as const, closedAt: now, autoApproved: true } : item,
      )
      return { chain: advance({ ...chain, levels }, now), effects: [{ type: "autoApproved", level: index }] }
    }
    const names = resolveApprovers(rule.escalateTo, issue, directory).filter(
      (name) => name !== issue.ticket.requester && !level.approvers.includes(name),
    )
    if (names.length > 0) {
      const levels = chain.levels.map((item, itemIndex) => (itemIndex === index ? { ...item, escalatedTo: names } : item))
      return { chain: { ...chain, levels }, effects: [{ type: "escalated", level: index, names }] }
    }
  }
  if (reminderAt !== null && now >= reminderAt) {
    const reminded = remind(chain, now)
    return { chain: reminded.chain, effects: [{ type: "reminder", level: index, names: reminded.names }] }
  }
  return { chain, effects: [] }
}

/* ---------- one-time links ---------- */

/** What the server keeps for an approval link — the hash, never the token itself. */
export type ApprovalToken = {
  hash: string
  issueId: number
  approver: string
  expiresAt: number
  usedAt: number | null
}

/**
 * Stand-in for the server-side signature: a real link is signed and hashed
 * with a secret the browser never sees. This only keeps the token itself out
 * of the mock store.
 */
export const hashToken = (token: string) => {
  let a = 0x811c9dc5
  let b = 0x01000193
  for (const char of token) {
    a = Math.imul(a ^ char.charCodeAt(0), 0x01000193) >>> 0
    b = Math.imul(b + char.charCodeAt(0), 0x85ebca6b) >>> 0
  }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0")
}

export const createToken = (
  token: string,
  issueId: number,
  approver: string,
  now: number,
  ttlHours: number,
): ApprovalToken => ({ hash: hashToken(token), issueId, approver, expiresAt: now + ttlHours * HOUR_MS, usedAt: null })

export type TokenCheck =
  | { ok: true, record: ApprovalToken }
  | { ok: false, reason: "unknown" | "used" | "expired" }

export const checkToken = (tokens: ApprovalToken[], token: string, now: number): TokenCheck => {
  const hash = hashToken(token)
  const record = tokens.find((item) => item.hash === hash)
  if (!record) {
    return { ok: false, reason: "unknown" }
  }
  if (record.usedAt !== null) {
    return { ok: false, reason: "used" }
  }
  return now > record.expiresAt ? { ok: false, reason: "expired" } : { ok: true, record }
}

export const consumeToken = (tokens: ApprovalToken[], token: string, now: number): ApprovalToken[] => {
  const hash = hashToken(token)
  return tokens.map((item) => (item.hash === hash ? { ...item, usedAt: now } : item))
}
