"use client"

import { Ticket as TicketIcon } from "lucide-react"
import { RecordPanel, RecordItem, RecordIcon } from "@/app/_components/record-panel/RecordPanel"
import { Button } from "@/app/_components/button/Button"
import { RECENT_TICKET_VISITS } from "./ticket-lists"

const items: RecordItem[] = RECENT_TICKET_VISITS.map(({ ticket, visitedLabel }) => ({
  id: `recent-${ticket.id}`,
  label: ticket.subject,
  // No per-ticket route exists yet: point at the list until one does.
  href: "/dashboard/issues",
  icon: <RecordIcon icon={TicketIcon} tone="accent" label="Ticket" />,
  context: `#${ticket.id} · ${ticket.account}`,
  meta: visitedLabel,
}))

export const HomeRecentTickets = () => {
  return (
    <RecordPanel
      title="Recently visited"
      items={items}
      panelId="recent-tickets-panel"
      emptyMessage="You have not opened any ticket yet."
      action={
        <Button variant="secondary" size="sm">
          All tickets
        </Button>
      }
    />
  )
}
