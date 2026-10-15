import type { Delegation } from "./approvals"
import type { TicketingConfig } from "./ticket-config"
import type { TicketEnv, TicketFieldPatch, TicketResult } from "./ticket-engine"
import type {
  ApprovalOutcome,
  Issue,
  IssueActivity,
  IssueMeta,
  IssuePriority,
  IssueState,
  IssueStatus,
  TicketAudience,
  TicketLevel,
  TicketStage,
  TicketType,
} from "./types"
import type { TransitionValues } from "./workflow"
import { addDays, isoDay, startOfDay } from "./query"
import { DEFAULT_TICKETING_CONFIG } from "./ticket-config"
import { decideApproval, newTicketData, registerReply, tickTicket, transition, updateFields } from "./ticket-engine"

/*
 * Fixtures. There is no issues endpoint in the SDK yet: they stand in for
 * backend data, so they are not translated. `{me}` in a text is replaced by
 * the signed-in user's handle, so the Mentions view has something to show.
 */

const TEAM = ["Giulia Sarti", "Marco Pini", "Elena Guerra", "Luca Bertoni"]

export const seedMeta = (me: string): IssueMeta => ({
  team: me && !TEAM.includes(me) ? [me, ...TEAM] : TEAM,
  labels: [
    { name: "bug", color: "red" },
    { name: "feature", color: "blue" },
    { name: "ux", color: "purple" },
    { name: "backend", color: "teal" },
    { name: "frontend", color: "green" },
    { name: "performance", color: "orange" },
    { name: "docs", color: "grey" },
  ],
  drops: { current: "Drop 3", list: ["Drop 1", "Drop 2", "Drop 3"] },
})

type Fixture = {
  title: string
  body?: string
  status: IssueStatus
  priority?: IssuePriority
  labels?: string[]
  assignees?: string[]
  /** Assignees who have not taken the issue on yet. */
  pending?: string[]
  effort?: number
  spent?: number
  state?: IssueState
  /** Days from today; negative is in the past. */
  due?: number
  start?: number
  drop?: string
  tasks?: [string, boolean][]
  /** Days ago. */
  created: number
  /** Days ago. */
  updated: number
  author: string
  comments?: [who: string, daysAgo: number, text: string][]
  /** Teammates looking at the issue right now. */
  viewers?: string[]
  /** Help-desk side of the fixture; without it, one is derived from the status and labels. */
  ticket?: TicketFixture
}

const ME = "{me}"

/** One past action on a ticket, replayed through the engine so its log and approvals are real. */
type TicketStep = {
  hoursAgo: number
  run: (issue: Issue, env: TicketEnv, who: (name: string) => string) => TicketResult
}

type TicketFixture = { type: TicketType, audience?: TicketAudience, steps: TicketStep[] }

const move = (hoursAgo: number, to: TicketStage, user: string, values?: TransitionValues): TicketStep => ({
  hoursAgo,
  run: (issue, env, who) => transition(issue, to, who(user), env, values),
})

const fields = (hoursAgo: number, user: string, patch: TicketFieldPatch): TicketStep => ({
  hoursAgo,
  run: (issue, env, who) => updateFields(issue, patch, who(user), env),
})

const decision = (hoursAgo: number, user: string, outcome: ApprovalOutcome, note = ""): TicketStep => ({
  hoursAgo,
  run: (issue, env, who) => decideApproval(issue, who(user), outcome, note, "web", env),
})

const reply = (hoursAgo: number, user: string): TicketStep => ({
  hoursAgo,
  run: (issue, env, who) => ({ ok: true, issue: registerReply(issue, who(user), false, env.now) }),
})

/** Requests that show the help-desk flow: approvals, SLA clocks, waiting, closure. */
const TICKET_FIXTURES: Fixture[] = [
  {
    title: "Printer on the second floor is offline",
    due: 3,
    body: "Nobody on the second floor can print since this morning.",
    status: "todo",
    created: 0.004,
    updated: 0.004,
    author: "Giulia Sarti",
    ticket: { type: "incident", steps: [] },
  },
  {
    title: "Checkout returns 502 for customers in the EU",
    assignees: ["Marco Pini", "Luca Bertoni", "Elena Guerra"],
    effort: 6,
    spent: 2,
    due: 0,
    tasks: [["Roll back the gateway config", true], ["Check the EU load balancer", false]],
    viewers: ["Giulia Sarti"],
    body: "Started with the 14:00 deploy. Orders from the EU region fail at payment.",
    status: "progress",
    labels: ["bug", "backend"],
    created: 0.03,
    updated: 0.02,
    author: "Luca Bertoni",
    ticket: {
      type: "incident",
      steps: [
        move(0.7, "triage", "Luca Bertoni"),
        fields(0.68, "Luca Bertoni", { category: "Integrations", department: "Engineering", impact: "high", urgency: "high" }),
        reply(0.6, "Marco Pini"),
        move(0.6, "in_progress", "Luca Bertoni"),
      ],
    },
  },
  {
    title: "Shared mailbox stopped syncing on mobile",
    effort: 3,
    spent: 1,
    due: 1,
    viewers: ["Marco Pini", "Luca Bertoni"],
    body: "The support@ mailbox shows nothing newer than yesterday on phones. Desktop is fine.",
    status: "progress",
    assignees: [ME],
    created: 0.3,
    updated: 0.08,
    author: "Elena Guerra",
    ticket: {
      type: "incident",
      audience: "external",
      steps: [
        move(7, "triage", "Marco Pini"),
        fields(6.9, "Marco Pini", { category: "Software", department: "Support", impact: "medium", urgency: "high" }),
        reply(6.8, "Marco Pini"),
        move(6.8, "in_progress", "Marco Pini"),
        move(2, "waiting", ME, { waitReason: "customer", note: "Asked for the phone model and OS version" }),
      ],
    },
  },
  {
    title: "12 laptops for the new support hires",
    assignees: ["Giulia Sarti", "Marco Pini"],
    due: 6,
    viewers: ["Elena Guerra"],
    body: "Twelve people start on the 1st. Standard support configuration, 16 GB.",
    status: "todo",
    created: 1.3,
    updated: 0.8,
    author: "Giulia Sarti",
    ticket: {
      type: "service_request",
      steps: [
        move(30, "triage", "Marco Pini"),
        fields(29.5, "Marco Pini", { category: "Hardware", department: "Support", impact: "medium", urgency: "medium", amount: 14400 }),
        reply(29, "Marco Pini"),
        move(29, "approval", "Marco Pini"),
        decision(20, "Luca Bertoni", "approved", "Within the hiring budget"),
      ],
    },
  },
  {
    title: "VPN access for the new contractor",
    assignees: ["Giulia Sarti"],
    effort: 1,
    due: 2,
    body: "Contractor starting Monday on the billing migration. Needs VPN and read access to staging.",
    status: "todo",
    created: 0.25,
    updated: 0.2,
    author: "Marco Pini",
    ticket: {
      type: "service_request",
      steps: [
        move(5.5, "triage", "Giulia Sarti"),
        fields(5.4, "Giulia Sarti", { category: "Access", department: "Engineering", impact: "low", urgency: "high" }),
        reply(5.3, "Giulia Sarti"),
        move(5.3, "approval", "Giulia Sarti"),
      ],
    },
  },
  {
    title: "Upgrade the primary database to PostgreSQL 17",
    effort: 16,
    due: 10,
    tasks: [["Rehearse on staging", true], ["Freeze window agreed", false], ["Rollback script", false]],
    viewers: ["Luca Bertoni", "Giulia Sarti"],
    body: "Planned for the next maintenance window. Rollback plan and downtime estimate in the description.",
    status: "todo",
    assignees: ["Marco Pini"],
    created: 3,
    updated: 1,
    author: "Elena Guerra",
    ticket: {
      type: "change",
      steps: [
        move(70, "triage", "Luca Bertoni"),
        fields(69, "Luca Bertoni", { category: "Software", department: "Engineering", impact: "high", urgency: "low" }),
        reply(69, "Luca Bertoni"),
        move(68, "approval", "Luca Bertoni"),
        decision(26, "Marco Pini", "approved", "Rollback plan looks solid"),
      ],
    },
  },
  {
    title: "Starter kit for the two new Operations hires",
    body: "Two monitors, two docking stations, two headsets.",
    status: "todo",
    created: 2,
    updated: 0.5,
    author: ME,
    ticket: {
      type: "service_request",
      steps: [
        move(46, "triage", "Giulia Sarti"),
        fields(45, "Giulia Sarti", { category: "Hardware", department: "Operations", impact: "low", urgency: "medium", amount: 2300 }),
        reply(45, "Giulia Sarti"),
        move(45, "approval", "Giulia Sarti"),
        decision(12, "Elena Guerra", "changes_requested", "Attach the supplier quote before I sign this off"),
      ],
    },
  },
  {
    title: "Laptop won't boot after the BIOS update",
    body: "Black screen with a blinking cursor after last night's update.",
    status: "review",
    assignees: ["Giulia Sarti"],
    created: 2.2,
    updated: 1,
    author: ME,
    ticket: {
      type: "incident",
      steps: [
        move(52, "triage", "Giulia Sarti"),
        fields(51.8, "Giulia Sarti", { category: "Hardware", department: "Support", impact: "medium", urgency: "medium" }),
        reply(51.5, "Giulia Sarti"),
        move(51.5, "in_progress", "Giulia Sarti"),
        move(24, "resolved", "Giulia Sarti", { note: "Rolled the BIOS back and pinned the version", closureCategory: "Workaround" }),
      ],
    },
  },
]

const FIXTURES: Fixture[] = [
  ...TICKET_FIXTURES,
  {
    title: "Ticket list freezes when a queue has more than 2,000 items",
    viewers: ["Giulia Sarti", "Luca Bertoni"],
    body: "Scrolling the queue stutters and the tab eventually stops responding.\n\n**Steps**\n1. Open a queue with 2,000+ tickets\n2. Scroll quickly to the bottom\n\nWe probably need virtualisation. @marco can you take a look?",
    status: "progress",
    priority: "urgent",
    labels: ["bug", "performance", "frontend"],
    assignees: [ME, "Marco Pini"],
    effort: 12,
    spent: 7,
    due: -2,
    drop: "Drop 3",
    tasks: [["Reproduce with production data", true], ["Virtualise the list", false], ["Load test", false]],
    created: 6,
    updated: 0.1,
    author: "Elena Guerra",
    comments: [
      ["Marco Pini", 4, "Reproduced. The row renderer re-mounts on every scroll event."],
      ["Elena Guerra", 1, "@{me} a customer escalated this again today, can we ship a fix in Drop 3?"],
    ],
  },
  {
    title: "SSO login loops back to the sign-in page on Safari",
    tasks: [["Reproduce on Safari 18", true], ["Fix the SameSite cookie", false]],
    body: "Safari blocks the third-party cookie set during the SAML callback.",
    status: "todo",
    priority: "urgent",
    labels: ["bug", "backend"],
    assignees: [ME],
    pending: [ME],
    effort: 6,
    due: 1,
    drop: "Drop 3",
    created: 0.3,
    updated: 0.3,
    author: "Luca Bertoni",
    comments: [["Luca Bertoni", 0.3, "@{me} assigning this to you since you built the SAML flow."]],
  },
  {
    title: "Add bulk reassignment to the queue",
    viewers: ["Giulia Sarti"],
    body: "Agents want to select several tickets and move them to another person in one go.",
    status: "todo",
    priority: "high",
    labels: ["feature", "frontend"],
    assignees: [ME],
    pending: [ME],
    effort: 8,
    due: 9,
    created: 1.5,
    updated: 1.5,
    author: "Giulia Sarti",
  },
  {
    title: "Webhook retries are not exponential",
    viewers: ["Luca Bertoni"],
    body: "Retries fire every 5 seconds, which hammers customers' endpoints during an outage.",
    status: "review",
    priority: "high",
    labels: ["backend"],
    assignees: ["Marco Pini"],
    effort: 5,
    spent: 6,
    due: 3,
    drop: "Drop 3",
    tasks: [["Backoff with jitter", true], ["Max 8 attempts", true], ["Docs", false]],
    created: 9,
    updated: 0.5,
    author: "Marco Pini",
    comments: [["Marco Pini", 0.5, "PR is up, @{me} could you review it?"]],
  },
  {
    title: "Dark mode: charts use hard-coded light colours",
    status: "todo",
    priority: "medium",
    labels: ["ux", "frontend"],
    assignees: ["Giulia Sarti"],
    effort: 3,
    due: 14,
    drop: "Drop 3",
    created: 3,
    updated: 3,
    author: "Giulia Sarti",
  },
  {
    title: "Export audit log as CSV",
    body: "Compliance asked for a monthly export of every admin action.",
    status: "todo",
    priority: "medium",
    labels: ["feature", "backend"],
    assignees: [ME],
    effort: 10,
    due: 20,
    created: 12,
    updated: 5,
    author: "Elena Guerra",
  },
  {
    title: "Knowledge base search ignores accents",
    body: "Searching `perche` does not find `perché`.",
    status: "progress",
    priority: "medium",
    labels: ["bug", "backend"],
    assignees: ["Luca Bertoni"],
    effort: 4,
    spent: 2,
    drop: "Drop 3",
    created: 8,
    updated: 1,
    author: "Luca Bertoni",
  },
  {
    title: "Onboarding checklist for new organisations",
    status: "progress",
    priority: "high",
    labels: ["feature", "ux"],
    assignees: [ME, "Giulia Sarti"],
    effort: 16,
    spent: 9,
    due: 5,
    drop: "Drop 3",
    tasks: [["Define the steps", true], ["Design approved", true], ["Development", false], ["Test", false]],
    created: 15,
    updated: 0.8,
    author: "Giulia Sarti",
    comments: [["Giulia Sarti", 2, "Designs are final, see the Figma link in #12."]],
  },
  {
    title: "Rate limit headers missing on 429 responses",
    status: "done",
    priority: "low",
    labels: ["backend"],
    assignees: ["Marco Pini"],
    effort: 2,
    spent: 1.5,
    drop: "Drop 2",
    state: "closed",
    created: 25,
    updated: 18,
    author: "Marco Pini",
  },
  {
    title: "Department switcher loses the selected tab",
    status: "review",
    priority: "medium",
    labels: ["bug", "frontend"],
    assignees: [ME],
    effort: 2,
    spent: 3,
    drop: "Drop 3",
    created: 4,
    updated: 0.2,
    author: "Luca Bertoni",
  },
  {
    title: "Document the public API authentication",
    status: "todo",
    priority: "low",
    labels: ["docs"],
    created: 20,
    updated: 20,
    author: "Elena Guerra",
  },
  {
    title: "Onboarding checklist designs",
    body: "Figma: https://figma.com/file/onboarding",
    status: "done",
    priority: "medium",
    labels: ["ux"],
    assignees: ["Giulia Sarti"],
    effort: 6,
    spent: 5,
    drop: "Drop 3",
    state: "closed",
    created: 18,
    updated: 3,
    author: "Giulia Sarti",
  },
  {
    title: "SLA timer keeps running while the ticket waits for the customer",
    spent: 3,
    viewers: ["Marco Pini"],
    body: "Paused states should stop the SLA clock. @{me} this blocks the Enterprise renewal.",
    status: "todo",
    priority: "urgent",
    labels: ["bug", "backend"],
    assignees: ["Elena Guerra"],
    effort: 8,
    due: -1,
    drop: "Drop 3",
    created: 2,
    updated: 0.4,
    author: "Elena Guerra",
  },
  {
    title: "Keyboard shortcuts for the ticket view",
    priority: "low",
    assignees: ["Elena Guerra"],
    effort: 5,
    due: 12,
    status: "todo",
    labels: ["feature", "ux"],
    created: 0.6,
    updated: 0.6,
    author: "Marco Pini",
  },
  {
    title: "Insights: first response time is wrong across midnight",
    pending: [ME],
    tasks: [["Reproduce across timezones", true], ["Store timestamps in UTC", false], ["Backfill the report", false]],
    status: "progress",
    priority: "high",
    labels: ["bug"],
    assignees: ["Luca Bertoni", ME],
    effort: 5,
    spent: 1,
    due: 2,
    created: 5,
    updated: 0.3,
    author: "Luca Bertoni",
    comments: [["Luca Bertoni", 0.3, "Timezone bug, see #7 for a similar case. @{me} pairing tomorrow?"]],
  },
  {
    title: "Attachment previews for PDF files",
    status: "todo",
    priority: "low",
    labels: ["feature", "frontend"],
    assignees: ["Giulia Sarti"],
    effort: 6,
    created: 30,
    updated: 11,
    author: "Giulia Sarti",
  },
  {
    title: "Upgrade the email parser",
    status: "done",
    priority: "medium",
    labels: ["backend"],
    assignees: [ME],
    effort: 4,
    spent: 6,
    drop: "Drop 2",
    state: "closed",
    created: 40,
    updated: 26,
    author: "Marco Pini",
  },
  {
    title: "Canned responses in the reply editor",
    pending: [ME],
    viewers: ["Marco Pini", "Elena Guerra"],
    status: "todo",
    priority: "medium",
    labels: ["feature"],
    assignees: [ME],
    effort: 12,
    due: 35,
    created: 10,
    updated: 7,
    author: "Elena Guerra",
  },
  {
    title: "Mobile: sidebar covers the ticket content",
    assignees: ["Giulia Sarti", "Luca Bertoni"],
    effort: 4,
    due: 1,
    tasks: [["Reproduce on iPhone 15", true], ["Collapse the sidebar under 768px", false]],
    viewers: ["Marco Pini"],
    status: "todo",
    priority: "high",
    labels: ["bug", "ux", "frontend"],
    created: 0.2,
    updated: 0.2,
    author: "Giulia Sarti",
    comments: [["Giulia Sarti", 0.2, "Screenshot from an iPhone 15, @marco @{me}"]],
  },
  {
    title: "Legacy importer for Zendesk macros",
    status: "done",
    priority: "low",
    labels: ["feature"],
    assignees: ["Luca Bertoni"],
    state: "not_planned",
    created: 45,
    updated: 30,
    author: "Luca Bertoni",
  },
  {
    title: "Slow dashboard load for large organisations",
    tasks: [["Profile the queries", true], ["Cache the widgets", true], ["Paginate the activity feed", false]],
    viewers: ["Giulia Sarti", "Elena Guerra", "Luca Bertoni"],
    status: "review",
    priority: "urgent",
    labels: ["performance", "backend"],
    assignees: ["Marco Pini", "Elena Guerra", "Luca Bertoni"],
    effort: 10,
    spent: 14,
    due: 0,
    drop: "Drop 3",
    created: 7,
    updated: 0.1,
    author: "Elena Guerra",
  },
  {
    title: "Translate the billing emails",
    status: "done",
    priority: "low",
    labels: ["docs"],
    assignees: ["Elena Guerra"],
    effort: 3,
    spent: 3,
    drop: "Drop 3",
    state: "closed",
    created: 14,
    updated: 4,
    author: "Elena Guerra",
  },
  {
    title: "Two-factor authentication for agents",
    body: "Required by two Enterprise customers before the end of the quarter.",
    status: "todo",
    priority: "high",
    labels: ["feature", "backend"],
    assignees: ["Marco Pini", ME],
    effort: 20,
    due: 25,
    created: 22,
    updated: 6,
    author: "Elena Guerra",
  },
  {
    title: "Empty state for queues with no tickets",
    status: "done",
    priority: "low",
    labels: ["ux"],
    assignees: ["Giulia Sarti"],
    effort: 1,
    spent: 1,
    drop: "Drop 3",
    state: "closed",
    created: 9,
    updated: 1,
    author: "Giulia Sarti",
  },
]

const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000

/** The shared configuration with the signed-in user placed where the demo needs an approver. */
export const seedTicketingConfig = (me: string): TicketingConfig => {
  const config = DEFAULT_TICKETING_CONFIG
  if (!me || TEAM.includes(me)) {
    return config
  }
  return {
    ...config,
    directory: {
      managers: { ...config.directory.managers, "Giulia Sarti": "Luca Bertoni", [me]: "Elena Guerra" },
      groups: { ...config.directory.groups, "IT management": [me], "Change board": ["Marco Pini", "Luca Bertoni", me] },
      serviceOwners: { ...config.directory.serviceOwners, Access: me },
    },
    groups: config.groups.map((group) =>
      group.name === "Service desk" ? { ...group, members: [...group.members, me] } : group,
    ),
  }
}

/** Elena is away this week and handed her approvals to the signed-in user. */
export const seedDelegations = (me: string, now: number): Delegation[] =>
  me && !TEAM.includes(me)
    ? [{ id: "delegation-seed", from: "Elena Guerra", to: me, start: now - 2 * DAY_MS, end: now + 5 * DAY_MS }]
    : []

const LEVELS_FOR_PRIORITY: Record<IssuePriority, [impact: TicketLevel, urgency: TicketLevel]> = {
  urgent: ["high", "high"],
  high: ["high", "medium"],
  medium: ["medium", "medium"],
  low: ["low", "low"],
}

/** The help-desk history a tracker fixture would have had, from its status and labels. */
const derivedTicket = (fixture: Fixture, assignees: string[]): TicketFixture => {
  const labels = fixture.labels ?? []
  const created = fixture.created * 24
  const updated = fixture.updated * 24
  const operator = fixture.author
  // The requester's own messages don't count as a first response.
  const responder = [...assignees, ...TEAM].find((name) => name !== operator) ?? operator
  const [impact, urgency] = fixture.priority ? LEVELS_FOR_PRIORITY[fixture.priority] : [null, null]
  const steps: TicketStep[] = []
  if (fixture.created >= 1 || fixture.status !== "todo") {
    steps.push(
      move(created - 0.2, "triage", operator),
      fields(created - 0.25, operator, {
        category: labels.includes("backend") ? "Integrations" : "Software",
        department: "Engineering",
        impact,
        urgency,
      }),
    )
  }
  if (fixture.status !== "todo") {
    steps.push(reply(created - 0.4, responder), move(created - 0.4, "in_progress", operator))
  }
  if (fixture.state && fixture.state !== "open" && assignees[0]) {
    steps.push(
      move(updated + 2, "resolved", assignees[0], {
        note: fixture.state === "closed" ? "Shipped" : "Not planned",
        closureCategory: fixture.state === "closed" ? "Fixed" : "No action needed",
      }),
      move(updated, "closed", operator),
    )
  }
  return { type: labels.includes("bug") ? "incident" : "service_request", steps }
}

export const seedIssues = (me: string, now: number, config: TicketingConfig = seedTicketingConfig(me)): Issue[] => {
  const handle = me.toLowerCase().split(/\s+/)[0] || "me"
  const who = (name: string) => (name === ME ? me : name)
  const text = (value: string) => value.replaceAll("{me}", handle)
  const today = startOfDay(now)
  const total = FIXTURES.length
  const { team } = seedMeta(me)

  const issues = FIXTURES.map((fixture, index): Issue => {
    const id = total - index
    const createdAt = now - fixture.created * DAY_MS
    const updatedAt = now - fixture.updated * DAY_MS
    const author = who(fixture.author)
    const assignees = (fixture.assignees ?? []).map(who).filter(Boolean)
    const pending = (fixture.pending ?? []).map(who)
    const state = fixture.state ?? "open"
    const activity: IssueActivity[] = [
      {
        id: `${id}-created`,
        at: createdAt,
        who: author,
        kind: "event",
        event: { type: "created", status: "todo" },
      },
      ...assignees.map(
        (name): IssueActivity => ({
          id: `${id}-assign-${name}`,
          at: createdAt + 60_000,
          who: author,
          kind: "event",
          event: { type: "assigned", name },
        }),
      ),
      ...(fixture.comments ?? []).map(
        ([name, daysAgo, comment], commentIndex): IssueActivity => ({
          id: `${id}-comment-${commentIndex}`,
          at: now - daysAgo * DAY_MS,
          who: who(name),
          kind: "comment",
          text: text(comment),
        }),
      ),
    ]
    if (fixture.status !== "todo") {
      activity.push({
        id: `${id}-status`,
        at: updatedAt,
        who: assignees[0] ?? author,
        kind: "event",
        event: { type: "status", to: fixture.status },
      })
    }
    if (state !== "open") {
      activity.push({
        id: `${id}-state`,
        at: updatedAt,
        who: assignees[0] ?? author,
        kind: "event",
        event: { type: "state", to: state },
      })
    }

    const ticket = fixture.ticket ?? derivedTicket(fixture, assignees)
    const issue: Issue = {
      id,
      title: fixture.title,
      body: text(fixture.body ?? ""),
      status: fixture.status,
      priority: fixture.priority ?? null,
      labels: fixture.labels ?? [],
      assignees,
      accepted: assignees.filter((name) => !pending.includes(name)),
      effort: fixture.effort ?? null,
      spent: fixture.spent ?? null,
      timeLog: fixture.spent
        ? [{ id: `${id}-time-0`, who: assignees[0] ?? author, at: updatedAt, hours: fixture.spent, note: "" }]
        : [],
      state,
      start: fixture.start === undefined ? null : isoDay(addDays(today, fixture.start)),
      due: fixture.due === undefined ? null : isoDay(addDays(today, fixture.due)),
      drop: fixture.drop ?? null,
      tasks: (fixture.tasks ?? []).map(([taskText, done], taskIndex) => ({
        id: `${id}-task-${taskIndex}`,
        text: taskText,
        done,
      })),
      createdAt,
      updatedAt,
      closedAt: state === "open" ? null : updatedAt,
      createdBy: author,
      activity,
      ticket: newTicketData(ticket.type, author, config, ticket.audience),
    }
    const env = (at: number): TicketEnv => ({ config, delegations: [], team, now: at, issues: [] })
    // A step the engine refuses is skipped: the fixture just stays where it got to.
    const replayed = ticket.steps.reduce((current, step) => {
      const at = Math.max(createdAt, now - step.hoursAgo * HOUR_MS)
      const result = step.run(current, env(at), who)
      return result.ok ? result.issue : current
    }, issue)
    return { ...replayed, activity: [...replayed.activity].sort((a, b) => a.at - b.at) }
  })

  const delegations = seedDelegations(me, now)
  return issues.map((issue) => tickTicket(issue, { config, delegations, team, now, issues }))
}

/** Teammates currently looking at an issue — a stand-in for live presence. */
export const MOCK_VIEWERS: Record<number, string[]> = Object.fromEntries(
  FIXTURES.flatMap((fixture, index) => (fixture.viewers ? [[FIXTURES.length - index, fixture.viewers]] : [])),
)
