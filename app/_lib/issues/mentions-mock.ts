// Mock fixtures for Mentions and shared, until the API has them. The user is
// mentioned as "@Marco"; each mention points at a note in its issue's
// conversation, added here when the issue's own fixtures don't have it.
import { minutesFromNow } from "./department-board-mock"
import { DEVELOPMENT, OPERATIONS, SUPPORT } from "./mock-config"
import type { InboxItem, IssueConversationEntry } from "./types"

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

export const MOCK_INBOX_ITEMS: InboxItem[] = [
  {
    id: 1,
    kind: "mention",
    issue: { id: 102, title: "Firmware 2.4 breaks the milk frother", department: DEVELOPMENT },
    actor: "Sara Kim",
    at: minutesFromNow(-40),
    read: false,
    entryId: 901,
    excerpt: "@Marco can you check whether Support has more reports like this since 2.4?",
  },
  {
    id: 2,
    kind: "shared",
    issue: { id: 104, title: "Order replacement gaskets for Q4", department: OPERATIONS },
    actor: "Tom Keller",
    at: minutesFromNow(-3 * HOUR),
    read: false,
  },
  {
    id: 3,
    kind: "mention",
    issue: { id: 101, title: "Coffee machine leaks after descaling", department: SUPPORT },
    actor: "Jane Cooper",
    at: minutesFromNow(-DAY),
    read: true,
    entryId: 3,
    excerpt: "Looks like the gasket issue from firmware 2.4. @Marco can you confirm?",
  },
  {
    id: 4,
    kind: "mention",
    issue: { id: 109, title: "Milk frother pressure is low", department: SUPPORT },
    actor: "Ana Lungu",
    at: minutesFromNow(-2 * DAY),
    read: true,
    entryId: 902,
    excerpt: "@Marco the customer sent new photos of the frother, can you have a look?",
  },
  {
    id: 5,
    kind: "shared",
    issue: { id: 123, title: "Attachments over 10 MB fail", department: DEVELOPMENT },
    actor: "Jane Cooper",
    at: minutesFromNow(-3 * DAY),
    read: true,
  },
]
