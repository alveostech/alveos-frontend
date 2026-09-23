import { MOCK_TICKETS, Ticket } from "./tickets"

export type RecentTicketVisit = {
  ticket: Ticket
  /** Human label of the last visit, e.g. "4 min ago". */
  visitedLabel: string
}

const ticketById = new Map<number, Ticket>(MOCK_TICKETS.map((ticket) => [ticket.id, ticket]))

/**
 * Tickets read recently, newest first. The visit time is its own datum: a
 * ticket can be updated long after it was last opened, so it cannot be derived
 * from `updatedLabel`. Fixtures — the SDK exposes no "recently visited"
 * endpoint yet, so replace this with the real fetch once one exists.
 */
const RECENT_VISITS: { id: number, visitedLabel: string }[] = [
  { id: 48213, visitedLabel: "4 min ago" },
  { id: 48207, visitedLabel: "26 min ago" },
  { id: 48198, visitedLabel: "1 hour ago" },
  { id: 48190, visitedLabel: "2 hours ago" },
  { id: 48171, visitedLabel: "Yesterday" },
  { id: 48150, visitedLabel: "Yesterday" },
]

export const RECENT_TICKET_VISITS: RecentTicketVisit[] = RECENT_VISITS.flatMap(
  ({ id, visitedLabel }) => {
    const ticket = ticketById.get(id)
    return ticket ? [{ ticket, visitedLabel }] : []
  },
)

/** Under two hours to the SLA deadline counts as pressing. */
const PRESSING_SLA_MINUTES = 120

const needsAttention = (ticket: Ticket): boolean => {
  if (ticket.status === "resolved") {
    return false
  }
  return (
    ticket.priority === "urgent" ||
    ticket.priority === "high" ||
    ticket.slaMinutes < PRESSING_SLA_MINUTES ||
    !!ticket.routingReason ||
    !!ticket.unreadMessages
  )
}

/** Open work that cannot wait, closest SLA deadline first. */
export const URGENT_TICKETS: Ticket[] = MOCK_TICKETS.filter(needsAttention).sort(
  (a, b) => a.slaMinutes - b.slaMinutes,
)
