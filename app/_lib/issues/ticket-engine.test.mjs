import assert from "node:assert/strict"
import { test } from "node:test"
import { checkToken, consumeToken, createToken } from "./approvals.ts"
import { addBusinessMinutes, businessMinutesBetween, slaStatus } from "./sla.ts"
import { DEFAULT_TICKETING_CONFIG } from "./ticket-config.ts"
import {
  awaitsDecisionFrom,
  decideApproval,
  newTicketData,
  optionsFor,
  registerReply,
  sendReminder,
  tickTicket,
  transferGroup,
  transition,
  updateFields,
} from "./ticket-engine.ts"

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const config = DEFAULT_TICKETING_CONFIG
const TEAM = ["Giulia Sarti", "Marco Pini", "Elena Guerra", "Luca Bertoni"]

// Monday 5 October 2026, 10:00 local time: inside working hours, no holiday near.
const MONDAY_10 = new Date(2026, 9, 5, 10, 0).getTime()

const env = (now = MONDAY_10, extra = {}) => ({ config, delegations: [], team: TEAM, now, issues: [], ...extra })

const makeIssue = (ticket = {}, issue = {}) => ({
  id: 1,
  title: "Ticket",
  body: "",
  status: "todo",
  priority: "medium",
  labels: [],
  assignees: [],
  accepted: [],
  effort: null,
  spent: null,
  timeLog: [],
  state: "open",
  start: null,
  due: null,
  drop: null,
  tasks: [],
  createdAt: MONDAY_10,
  updatedAt: MONDAY_10,
  closedAt: null,
  createdBy: "Giulia Sarti",
  activity: [],
  ...issue,
  ticket: { ...newTicketData("service_request", "Giulia Sarti", config), ...ticket },
})

const must = (result) => {
  assert.equal(result.ok, true, result.ok ? "" : `refused: ${result.reason}`)
  return result.issue
}

const events = (issue, type) =>
  issue.activity.filter((entry) => entry.kind === "event" && entry.event.type === type).map((entry) => entry.event)

const hardware = (extra = {}) =>
  makeIssue({ stage: "triage", category: "Hardware", amount: 14400, group: "Service desk", ...extra })

/** A hardware purchase already sent to its three approval levels. */
const inApproval = (now = MONDAY_10) => must(transition(hardware(), "approval", "Marco Pini", env(now)))

const approve = (issue, user, now = MONDAY_10, extra = {}) =>
  decideApproval(issue, user, "approved", "", "web", env(now, extra))

/* ---------- state machine ---------- */

test("a transition the workflow doesn't define is refused", () => {
  const issue = makeIssue({ stage: "new" })
  assert.deepEqual(transition(issue, "resolved", "Marco Pini", env()), { ok: false, reason: "noTransition" })
  assert.deepEqual(transition(issue, "closed", "Marco Pini", env()), { ok: false, reason: "noTransition" })
})

test("a transition is refused to someone without the role for it", () => {
  const working = makeIssue({ stage: "in_progress" }, { assignees: ["Luca Bertoni"] })
  const values = { waitReason: "vendor" }
  assert.deepEqual(transition(working, "waiting", "Marco Pini", env(), values), { ok: false, reason: "actor" })
  assert.equal(transition(working, "waiting", "Luca Bertoni", env(), values).ok, true)
})

test("the options offered to the interface carry the reason each one is blocked", () => {
  const working = makeIssue({ stage: "in_progress" }, { assignees: ["Luca Bertoni"] })
  assert.deepEqual(
    optionsFor(working, "Marco Pini", env()).map((option) => [option.to, option.blocked]),
    [["waiting", "actor"], ["resolved", "actor"]],
  )
  assert.ok(optionsFor(working, "Luca Bertoni", env()).every((option) => option.blocked === null))
})

test("with no approval rule, triage leads straight to work", () => {
  const issue = makeIssue({ stage: "triage", category: "Software", group: "Platform" })
  const next = must(transition(issue, "in_progress", "Marco Pini", env()))
  assert.equal(next.ticket.stage, "in_progress")
  assert.equal(next.ticket.approval, null)
})

test("triage can't end while category, priority or group is missing", () => {
  const issue = makeIssue({ stage: "triage", category: "Software", group: null })
  assert.deepEqual(transition(issue, "in_progress", "Marco Pini", env()), { ok: false, reason: "triageComplete" })
})

test("with an approval rule, triage leads to approval and not to work", () => {
  assert.deepEqual(transition(hardware(), "in_progress", "Marco Pini", env()), { ok: false, reason: "noApprovalRule" })
  const next = inApproval()
  assert.equal(next.ticket.stage, "approval")
  assert.equal(next.ticket.approval.ruleId, "hardware-over-1000")
  assert.equal(events(next, "approvalStarted").length, 1)
})

test("incidents skip approval even when a rule would match", () => {
  const issue = makeIssue({ type: "incident", workflowVersion: 1, stage: "triage", category: "Hardware", amount: 9000, group: "Service desk" })
  assert.equal(must(transition(issue, "in_progress", "Marco Pini", env())).ticket.stage, "in_progress")
})

test("waiting and resolving need their reason and their note", () => {
  const working = makeIssue({ stage: "in_progress" }, { assignees: ["Luca Bertoni"] })
  assert.equal(transition(working, "waiting", "Luca Bertoni", env()).reason, "missingWaitReason")
  assert.equal(transition(working, "waiting", "Luca Bertoni", env(), { waitReason: "requester" }).reason, "invalidWaitReason")
  assert.equal(transition(working, "resolved", "Luca Bertoni", env(), { note: "Done" }).reason, "missingResolution")
  const resolved = must(transition(working, "resolved", "Luca Bertoni", env(), { note: "Replaced the disk", closureCategory: "Fixed" }))
  assert.deepEqual(resolved.ticket.resolution, { note: "Replaced the disk", category: "Fixed" })
})

test("a ticket keeps the workflow version it was born with", () => {
  const born = (version) =>
    makeIssue({ stage: "resolved", workflowVersion: version, resolvedAt: MONDAY_10 }, { assignees: ["Luca Bertoni"] })
  const sixDaysOn = env(MONDAY_10 + 6 * DAY)
  // v1 closes after seven days, v2 after five.
  assert.equal(tickTicket(born(1), sixDaysOn).ticket.stage, "resolved")
  assert.equal(tickTicket(born(2), sixDaysOn).ticket.stage, "closed")
})

/* ---------- approvals ---------- */

test("a three-level chain opens level 2 only once level 1 has approved", () => {
  let issue = inApproval()
  const [first, second, third] = issue.ticket.approval.levels
  assert.deepEqual([first.status, second.status, third.status], ["pending", "waiting", "waiting"])
  assert.deepEqual(first.approvers, ["Elena Guerra"])
  // Luca approves at level 3: not yet.
  assert.equal(approve(issue, "Luca Bertoni").reason, "notApprover")

  issue = must(approve(issue, "Elena Guerra"))
  assert.deepEqual(issue.ticket.approval.levels.map((level) => level.status), ["approved", "pending", "waiting"])
  issue = must(approve(issue, "Elena Guerra"))
  assert.equal(issue.ticket.stage, "approval")
  issue = must(approve(issue, "Luca Bertoni"))
  assert.equal(issue.ticket.approval.status, "approved")
  assert.equal(issue.ticket.stage, "in_progress")
})

test("a 2-of-3 quorum closes the level at the second approval", () => {
  const change = makeIssue({ type: "change", workflowVersion: 1, stage: "triage", category: "Software", requester: "Elena Guerra" })
  let issue = must(transition(change, "approval", "Marco Pini", env()))
  assert.equal(issue.ticket.approval.levels[0].needed, 2)
  issue = must(approve(issue, "Marco Pini"))
  assert.equal(issue.ticket.stage, "approval")
  issue = must(approve(issue, "Luca Bertoni"))
  assert.equal(issue.ticket.approval.levels[0].status, "approved")
  assert.equal(issue.ticket.stage, "in_progress")
})

test("a rejection needs a reason and sends the ticket to Rejected", () => {
  const issue = inApproval()
  assert.equal(decideApproval(issue, "Elena Guerra", "rejected", "  ", "web", env()).reason, "missingNote")
  const rejected = must(decideApproval(issue, "Elena Guerra", "rejected", "Over budget", "web", env()))
  assert.equal(rejected.ticket.stage, "rejected")
  assert.equal(events(rejected, "stage").at(-1).note, "Over budget")
})

test("a request for changes waits on the requester, and resubmitting restarts from level 1", () => {
  let issue = must(approve(inApproval(), "Elena Guerra"))
  issue = must(decideApproval(issue, "Elena Guerra", "changes_requested", "Add the quotes", "web", env()))
  assert.equal(issue.ticket.stage, "waiting")
  assert.equal(issue.ticket.waitReason, "requester")
  // Waiting on the requester never leads back to work directly.
  assert.equal(transition(issue, "in_progress", "Marco Pini", env()).ok, false)

  issue = must(transition(issue, "approval", "Giulia Sarti", env()))
  assert.equal(issue.ticket.stage, "approval")
  assert.equal(issue.ticket.approval.round, 2)
  assert.deepEqual(issue.ticket.approval.levels.map((level) => level.status), ["pending", "waiting", "waiting"])
  assert.equal(issue.ticket.approval.levels[0].decisions.length, 0)
})

test("the requester can't approve their own request, even with the role for it", () => {
  const own = must(transition(hardware({ requester: "Giulia Sarti" }), "approval", "Marco Pini", env()))
  const asFinance = must(approve(own, "Elena Guerra"))
  // Elena is Finance (level 2) — but on her own request she is still the requester.
  const hers = { ...asFinance, ticket: { ...asFinance.ticket, requester: "Elena Guerra" } }
  assert.equal(approve(hers, "Elena Guerra").reason, "selfApproval")
  assert.equal(awaitsDecisionFrom(hers, "Elena Guerra", env()), false)
})

test("a delegate can approve during the delegation, not outside it", () => {
  const issue = inApproval()
  const delegations = [{ id: "d1", from: "Elena Guerra", to: "Marco Pini", start: MONDAY_10 - DAY, end: MONDAY_10 + DAY }]
  assert.equal(approve(issue, "Marco Pini").reason, "notApprover")
  assert.equal(approve(issue, "Marco Pini", MONDAY_10 + 2 * DAY, { delegations }).reason, "notApprover")

  const approved = must(approve(issue, "Marco Pini", MONDAY_10, { delegations }))
  const decision = approved.ticket.approval.levels[0].decisions[0]
  assert.equal(decision.approver, "Marco Pini")
  assert.equal(decision.onBehalfOf, "Elena Guerra")
  assert.equal(events(approved, "approvalDecision")[0].onBehalfOf, "Elena Guerra")
})

test("changing the amount after an approval voids the approvals given", () => {
  let issue = must(approve(inApproval(), "Elena Guerra"))
  issue = must(updateFields(issue, { amount: 19000 }, "Giulia Sarti", env()))
  assert.equal(events(issue, "approvalInvalidated")[0].field, "amount")
  assert.equal(issue.ticket.approval.round, 2)
  assert.deepEqual(issue.ticket.approval.levels.map((level) => level.status), ["pending", "waiting", "waiting"])
  // A field the rule doesn't watch leaves the approvals alone.
  const again = must(approve(issue, "Elena Guerra"))
  const untouched = must(updateFields(again, { department: "Sales" }, "Giulia Sarti", env()))
  assert.equal(untouched.ticket.approval.round, 2)
  assert.equal(untouched.ticket.approval.levels[0].status, "approved")
})

test("an approver who doesn't answer is reminded, then the level escalates", () => {
  let issue = inApproval()
  issue = tickTicket(issue, env(MONDAY_10 + 23 * HOUR))
  assert.equal(events(issue, "approvalReminder").length, 0)
  issue = tickTicket(issue, env(MONDAY_10 + 25 * HOUR))
  assert.deepEqual(events(issue, "approvalReminder")[0].names, ["Elena Guerra"])
  issue = tickTicket(issue, env(MONDAY_10 + 26 * HOUR))
  assert.equal(events(issue, "approvalReminder").length, 1)

  issue = tickTicket(issue, env(MONDAY_10 + 49 * HOUR))
  assert.deepEqual(events(issue, "approvalEscalated")[0].names, ["Luca Bertoni"])
  const decided = must(approve(issue, "Luca Bertoni", MONDAY_10 + 50 * HOUR))
  assert.equal(decided.ticket.approval.levels[0].decisions[0].onBehalfOf, "Elena Guerra")
})

test("a low-risk rule approves on its own when nobody answers", () => {
  const access = makeIssue({ stage: "triage", category: "Access" })
  let issue = must(transition(access, "approval", "Marco Pini", env()))
  issue = tickTicket(issue, env(MONDAY_10 + 73 * HOUR))
  assert.equal(events(issue, "approvalAutoApproved").length, 1)
  assert.equal(issue.ticket.stage, "in_progress")
})

test("a reminder can be sent by hand", () => {
  const reminded = must(sendReminder(inApproval(), "Marco Pini", env()))
  assert.deepEqual(events(reminded, "approvalReminder")[0].names, ["Elena Guerra"])
  assert.equal(sendReminder(hardware(), "Marco Pini", env()).reason, "approvalNotPending")
})

test("an approval link works once, and not after it expires", () => {
  const record = createToken("secret-token", 7, "Elena Guerra", MONDAY_10, 72)
  assert.notEqual(record.hash, "secret-token")
  assert.equal(checkToken([record], "secret-token", MONDAY_10 + HOUR).ok, true)
  assert.equal(checkToken([record], "another-token", MONDAY_10).reason, "unknown")
  assert.equal(checkToken([record], "secret-token", MONDAY_10 + 73 * HOUR).reason, "expired")
  const used = consumeToken([record], "secret-token", MONDAY_10 + HOUR)
  assert.equal(checkToken(used, "secret-token", MONDAY_10 + 2 * HOUR).reason, "used")
})

test("a ticket with a pending approval can't be closed", () => {
  const issue = { ...inApproval(), ticket: { ...inApproval().ticket, stage: "resolved", resolvedAt: MONDAY_10 } }
  assert.equal(transition(issue, "closed", "Giulia Sarti", env()).reason, "noPendingApproval")
  assert.equal(tickTicket(issue, env(MONDAY_10 + 30 * DAY)).ticket.stage, "resolved")
})

/* ---------- SLA ---------- */

test("working minutes skip nights, weekends and holidays", () => {
  const { calendar } = config
  const friday17 = new Date(2026, 9, 2, 17, 0).getTime()
  assert.equal(businessMinutesBetween(calendar, friday17, MONDAY_10), 120)
  assert.equal(addBusinessMinutes(calendar, friday17, 120), MONDAY_10)
  // Tuesday 8 December 2026 is a holiday.
  const monday17 = new Date(2026, 11, 7, 17, 0).getTime()
  assert.equal(addBusinessMinutes(calendar, monday17, 120), new Date(2026, 11, 9, 10, 0).getTime())
})

test("the resolution clock stops while waiting for the customer and resumes after", () => {
  const start = makeIssue({ stage: "in_progress" }, { priority: "urgent", assignees: ["Luca Bertoni"] })
  const at = (hours) => env(MONDAY_10 + hours * HOUR)
  const resolution = (issue, hours) => slaStatus(issue, "resolution", config.sla, config.calendar, MONDAY_10 + hours * HOUR)

  assert.equal(resolution(start, 1).elapsed, 60)
  const waiting = must(transition(start, "waiting", "Luca Bertoni", at(1), { waitReason: "customer" }))
  assert.equal(resolution(waiting, 3).state, "paused")
  assert.equal(resolution(waiting, 3).elapsed, 60)

  const resumed = must(transition(waiting, "in_progress", "Luca Bertoni", at(3)))
  assert.equal(resolution(resumed, 4).elapsed, 120)
  assert.equal(resolution(resumed, 4).state, "ok")
  // Waiting for a vendor is not a pause.
  const vendor = must(transition(start, "waiting", "Luca Bertoni", at(1), { waitReason: "vendor" }))
  assert.equal(resolution(vendor, 3).elapsed, 180)
})

test("the resolution clock stops during approval", () => {
  const issue = inApproval()
  const status = slaStatus(issue, "resolution", config.sla, config.calendar, MONDAY_10 + 5 * HOUR)
  assert.equal(status.state, "paused")
  assert.equal(status.elapsed, 0)
})

test("passing the warning threshold and the target are logged once each", () => {
  let issue = makeIssue({ stage: "in_progress", firstResponseAt: MONDAY_10 }, { priority: "urgent", assignees: ["Luca Bertoni"] })
  issue = tickTicket(issue, env(MONDAY_10 + 2 * HOUR))
  assert.equal(events(issue, "slaWarning").length, 0)
  // Urgent: four working hours; the warning comes at 75%.
  issue = tickTicket(issue, env(MONDAY_10 + 3 * HOUR))
  assert.deepEqual(events(issue, "slaWarning"), [{ type: "slaWarning", metric: "resolution" }])
  issue = tickTicket(issue, env(MONDAY_10 + 5 * HOUR))
  issue = tickTicket(issue, env(MONDAY_10 + 6 * HOUR))
  assert.deepEqual(events(issue, "slaBreached"), [{ type: "slaBreached", metric: "resolution" }])
  assert.equal(events(issue, "slaWarning").length, 1)
})

test("a breach escalates to the assignee's lead when the policy says so", () => {
  const escalating = { ...config, sla: { ...config.sla, onBreach: ["notify", "assign_lead"] } }
  const issue = makeIssue({ stage: "in_progress", firstResponseAt: MONDAY_10 }, { priority: "urgent", assignees: ["Luca Bertoni"] })
  const breached = tickTicket(issue, env(MONDAY_10 + 5 * HOUR, { config: escalating }))
  assert.deepEqual(breached.assignees, ["Luca Bertoni", "Elena Guerra"])
})

test("a public reply from the team stops the first-response clock", () => {
  const issue = makeIssue({ stage: "triage" }, { priority: "high" })
  const first = (ticket, minutes) => slaStatus(ticket, "first_response", config.sla, config.calendar, MONDAY_10 + minutes * 60000)
  assert.equal(first(issue, 90).state, "breached")
  assert.equal(registerReply(issue, "Marco Pini", true, MONDAY_10 + 20 * 60000).ticket.firstResponseAt, null)
  assert.equal(registerReply(issue, "Giulia Sarti", false, MONDAY_10 + 20 * 60000).ticket.firstResponseAt, null)
  const answered = registerReply(issue, "Marco Pini", false, MONDAY_10 + 20 * 60000)
  assert.equal(first(answered, 90).state, "met")
  assert.equal(first(answered, 90).elapsed, 20)
})

/* ---------- closing, reopening, routing ---------- */

test("a resolved ticket closes on its own after the configured days", () => {
  const resolved = makeIssue({ stage: "resolved", workflowVersion: 2, resolvedAt: MONDAY_10 })
  assert.equal(tickTicket(resolved, env(MONDAY_10 + 4 * DAY)).ticket.stage, "resolved")
  const closed = tickTicket(resolved, env(MONDAY_10 + 5 * DAY))
  assert.equal(closed.ticket.stage, "closed")
  assert.equal(events(closed, "stage").at(-1).to, "closed")
})

test("the requester can reopen inside the window, and nobody after closure", () => {
  const resolved = makeIssue({ stage: "resolved", resolvedAt: MONDAY_10 })
  assert.equal(transition(resolved, "in_progress", "Marco Pini", env(MONDAY_10 + DAY)).reason, "actor")
  assert.equal(must(transition(resolved, "in_progress", "Giulia Sarti", env(MONDAY_10 + DAY))).ticket.stage, "in_progress")
  assert.equal(transition(resolved, "in_progress", "Giulia Sarti", env(MONDAY_10 + 8 * DAY)).reason, "withinReopenWindow")

  const closed = must(transition(resolved, "closed", "Giulia Sarti", env(MONDAY_10 + DAY)))
  assert.equal(transition(closed, "in_progress", "Giulia Sarti", env(MONDAY_10 + DAY)).reason, "noTransition")
})

test("impact and urgency set the priority", () => {
  const issue = makeIssue({ stage: "triage" }, { priority: null })
  const next = must(updateFields(issue, { impact: "high", urgency: "high" }, "Marco Pini", env()))
  assert.equal(next.priority, "urgent")
  assert.equal(must(updateFields(next, { urgency: "low" }, "Marco Pini", env())).priority, "medium")
})

test("a ticket goes to a group first, then to a person in it", () => {
  const issue = makeIssue({ type: "incident", workflowVersion: 1, stage: "new" })
  const triaged = tickTicket(issue, env())
  assert.equal(triaged.ticket.stage, "triage")
  const routed = must(updateFields(triaged, { category: "Integrations" }, "Giulia Sarti", env()))
  assert.equal(routed.ticket.group, "Platform")
  assert.deepEqual(routed.assignees, [])
  const working = must(transition(routed, "in_progress", "Giulia Sarti", env()))
  // Platform routes by skill, and integrations are Marco's.
  assert.deepEqual(working.assignees, ["Marco Pini"])
})

test("moving a ticket between groups needs a note and is counted", () => {
  const issue = makeIssue({ stage: "in_progress", group: "Service desk" }, { assignees: ["Luca Bertoni"] })
  assert.equal(transferGroup(issue, "Platform", " ", "Luca Bertoni", env()).reason, "missingNote")
  const moved = must(transferGroup(issue, "Platform", "Needs a database change", "Luca Bertoni", env()))
  assert.equal(moved.ticket.group, "Platform")
  assert.equal(moved.ticket.transfers, 1)
  assert.equal(must(transferGroup(moved, "Finance", "Refund", "Luca Bertoni", env())).ticket.transfers, 2)
})

test("every action leaves its entry in the log", () => {
  let issue = must(approve(inApproval(), "Elena Guerra"))
  issue = must(approve(issue, "Elena Guerra"))
  issue = must(approve(issue, "Luca Bertoni"))
  issue = must(transition(issue, "resolved", issue.assignees[0], env(), { note: "Ordered", closureCategory: "Fixed" }))
  issue = must(transition(issue, "closed", "Giulia Sarti", env()))
  const types = issue.activity.map((entry) => entry.event.type)
  assert.deepEqual(types, [
    "stage",
    "approvalStarted",
    "approvalDecision",
    "approvalDecision",
    "approvalDecision",
    "stage",
    "assigned",
    "stage",
    "stage",
  ])
  assert.deepEqual(events(issue, "stage").map((event) => event.to), ["approval", "in_progress", "resolved", "closed"])
})
