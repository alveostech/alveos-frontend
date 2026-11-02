// Mock fixtures for what a department's Overview tab shows that needs sources or knowledge,
// until the API has them. Every department gets the same figures.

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
  /** Replies drafted from sources, waiting to be sent. The detail stands in for backend data. */
  drafts: { count: number, detail: string }
  /** This week's recurring problems. */
  recurring: DepartmentRecurringProblem[]
  /** New requests this week, by channel. */
  channels: Record<RequestChannel, number>
  /** Articles in the department's knowledge space, for the tab's count. */
  knowledgeArticles: number
}

export const MOCK_DEPARTMENT_OVERVIEW: DepartmentOverviewMock = {
  drafts: { count: 2, detail: "grinder noise · water filter" },
  recurring: [
    { id: "grinder-clicks", title: "Grinder clicks after an update", occurrences: 3, hasArticle: true },
    { id: "descaling-light", title: "Descaling light stays on", occurrences: 2, hasArticle: true },
    { id: "water-filter", title: "Water filter interval", occurrences: 2, hasArticle: false },
  ],
  channels: { publicForm: 12, email: 8, calls: 4 },
  knowledgeArticles: 18,
}
