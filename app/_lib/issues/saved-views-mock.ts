// Mock fixtures for a department's saved views, until the API has them.
import type { SavedView } from "./types"

export const MOCK_SAVED_VIEWS: SavedView[] = [
  { id: "urgent-this-week", name: "Urgent this week", sharedWithDepartment: true },
  { id: "waiting-over-3-days", name: "Waiting over 3 days", sharedWithDepartment: true },
  { id: "my-open", name: "My open", sharedWithDepartment: false },
]

// Who "Everyone" is on the pages of issues with no department of their own (My work, All issues),
// until the API says who a view there can be shared with.
export const MOCK_SAVED_VIEW_AUDIENCE = { kind: "department", name: "Support" } as const
