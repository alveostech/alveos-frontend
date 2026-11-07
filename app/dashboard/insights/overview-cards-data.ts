// Mock fixtures for the overview cards that came from the home, standing in for backend data until the API serves it.

export const OPENED_VS_SOLVED = {
  /** The chart's last day. */
  endDate: "2026-10-23",
  days: 30,
  opened: [4, 3, 7, 5, 2, 6, 4, 5, 6, 3, 8, 4, 9, 3, 5, 7, 11, 4, 8, 12, 6, 3, 4, 9, 6, 10, 14, 8, 5, 6],
  solved: [3, 4, 5, 4, 2, 5, 3, 4, 5, 3, 6, 5, 7, 3, 5, 6, 8, 5, 6, 9, 6, 3, 4, 7, 6, 8, 10, 7, 5, 10],
}

export const OPEN_ISSUES = {
  open: 24,
  sinceYesterday: 3,
  sameCauseCount: 3,
  sameCause: "grinder click",
}

export const WEEKLY_PROPOSALS = {
  accepted: 9,
  edited: 3,
  rejected: 2,
  sources: 6,
}
