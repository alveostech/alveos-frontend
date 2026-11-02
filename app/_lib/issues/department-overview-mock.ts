// Mock fixtures for what a department's Overview tab shows that needs sources, until the API has
// them. Every department gets the same figures.

export const REQUEST_CHANNELS = ["publicForm", "email", "calls"] as const
export type RequestChannel = (typeof REQUEST_CHANNELS)[number]

export type DepartmentOverviewMock = {
  /** Replies drafted from sources, waiting to be sent. The detail stands in for backend data. */
  drafts: { count: number, detail: string }
  /** New requests this week, by channel. */
  channels: Record<RequestChannel, number>
}

export const MOCK_DEPARTMENT_OVERVIEW: DepartmentOverviewMock = {
  drafts: { count: 2, detail: "grinder noise · water filter" },
  channels: { publicForm: 12, email: 8, calls: 4 },
}
