import type {
  Issue,
  IssueActivity,
  IssueMeta,
  IssuePriority,
  IssueState,
  IssueStatus,
} from "./types"
import { addDays, isoDay, startOfDay } from "./query"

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
}

const ME = "{me}"

const FIXTURES: Fixture[] = [
  {
    title: "Ticket list freezes when a queue has more than 2,000 items",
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
    status: "todo",
    labels: ["feature", "ux"],
    created: 0.6,
    updated: 0.6,
    author: "Marco Pini",
  },
  {
    title: "Insights: first response time is wrong across midnight",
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
    status: "review",
    priority: "urgent",
    labels: ["performance", "backend"],
    assignees: ["Marco Pini"],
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

export const seedIssues = (me: string, now: number): Issue[] => {
  const handle = me.toLowerCase().split(/\s+/)[0] || "me"
  const who = (name: string) => (name === ME ? me : name)
  const text = (value: string) => value.replaceAll("{me}", handle)
  const today = startOfDay(now)
  const total = FIXTURES.length

  return FIXTURES.map((fixture, index): Issue => {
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

    return {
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
      activity: activity.sort((a, b) => a.at - b.at),
    }
  })
}

/** Teammates currently looking at an issue — a stand-in for live presence. */
export const MOCK_VIEWERS: Record<number, string[]> = {
  24: ["Marco Pini"],
  4: ["Giulia Sarti", "Luca Bertoni"],
}
