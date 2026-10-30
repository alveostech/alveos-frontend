// Mock notes for the issue fixtures still reachable from mock pages.
import { minutesFromNow } from "./department-board-mock"
import type { IssueConversationEntry } from "./types"

const HOUR = 60
const DAY = 24 * HOUR

type MentionNote = { issueId: number, entry: IssueConversationEntry }

/** Internal notes mentioning the user, by issue, appended to those issues' conversations. */
export const MOCK_MENTION_NOTES: MentionNote[] = [
  {
    issueId: 102,
    entry: { id: 901, at: minutesFromNow(-40), kind: "message", author: "Sara Kim", fromCustomer: false, internal: true, body: "@Marco can you check whether Support has more reports like this since 2.4?" },
  },
  {
    issueId: 109,
    entry: { id: 902, at: minutesFromNow(-2 * DAY), kind: "message", author: "Ana Lungu", fromCustomer: false, internal: true, body: "@Marco the customer sent new photos of the frother, can you have a look?" },
  },
]
