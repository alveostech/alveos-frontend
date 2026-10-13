/*
 * Mock ticket stats, until tickets exist in the API: shown on the profile as a
 * preview, next to the real stats from `getMyStats`.
 */
export const MOCK_TICKET_STATS = {
  /** Resolved in the last 30 days. */
  resolved: 42,
  /** Change against the 30 days before, in tickets. */
  resolvedChange: 6,
  /** Median first response, in minutes. */
  firstResponseMinutes: 18,
  /** Share of resolved tickets rated positively, 0–1. */
  satisfaction: 0.94,
}
