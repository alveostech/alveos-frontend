// Mock fixtures for a department's Overview tab, until the API has them. Every
// department gets the same figures, like the mock issues behind them.

/** Something waiting on the department today. Titles and details stand in for backend data. */
export type DepartmentAttentionItem =
  | { id: string, kind: "slaBreached", title: string, assignee: string, breachedMinutesAgo: number }
  | { id: string, kind: "triage", count: number, detail: string }
  | { id: string, kind: "drafts", count: number, detail: string }

export type DepartmentRecurringProblem = {
  id: string
  title: string
  /** Issues about it in the period. */
  occurrences: number
  /** Whether a knowledge article covers it. */
  hasArticle: boolean
}

export const REQUEST_CHANNELS = ["publicForm", "email", "calls"] as const
export type RequestChannel = (typeof REQUEST_CHANNELS)[number]

export type DepartmentOverviewMock = {
  /** Open issues added since yesterday. */
  openSinceYesterday: number
  /** Share of first replies sent within their SLA target, 0–100. */
  firstReplyOnTime: number
  firstReplyTarget: number
  medianFixMinutes: number
  /** Change vs last week, in minutes: negative is faster. */
  medianFixDelta: number
  attention: DepartmentAttentionItem[]
  /** Items beyond the ones listed. */
  moreAttention: number
  /** This week's recurring problems. */
  recurring: DepartmentRecurringProblem[]
  /** New requests this week, by channel. */
  channels: Record<RequestChannel, number>
  /** Articles in the department's knowledge space, for the tab's count. */
  knowledgeArticles: number
}

export const MOCK_DEPARTMENT_OVERVIEW: DepartmentOverviewMock = {
  openSinceYesterday: 3,
  firstReplyOnTime: 91,
  firstReplyTarget: 95,
  medianFixMinutes: 190,
  medianFixDelta: -40,
  attention: [
    { id: "sla", kind: "slaBreached", title: "Descaling light stays on", assignee: "Marco Rossi", breachedMinutesAgo: 40 },
    { id: "triage", kind: "triage", count: 3, detail: "public form, no serial number" },
    { id: "drafts", kind: "drafts", count: 2, detail: "grinder noise · water filter" },
  ],
  moreAttention: 1,
  recurring: [
    { id: "grinder-clicks", title: "Grinder clicks after an update", occurrences: 3, hasArticle: true },
    { id: "descaling-light", title: "Descaling light stays on", occurrences: 2, hasArticle: true },
    { id: "water-filter", title: "Water filter interval", occurrences: 2, hasArticle: false },
  ],
  channels: { publicForm: 12, email: 8, calls: 4 },
  knowledgeArticles: 18,
}
