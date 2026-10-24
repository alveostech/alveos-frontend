// Mock fixtures for a department's saved views, until the API has them.
import type { SavedView } from "./types"

export const MOCK_SAVED_VIEWS: SavedView[] = [
  { id: "urgent-this-week", name: "Urgent this week", sharedWithDepartment: true },
  { id: "waiting-over-3-days", name: "Waiting over 3 days", sharedWithDepartment: true },
  { id: "my-open", name: "My open", sharedWithDepartment: false },
]
