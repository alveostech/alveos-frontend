"use client"

import { CircleAlert } from "lucide-react"
import { RecordPanel, RecordItem, RecordIcon } from "@/app/_components/record-panel/RecordPanel"
import { SlaIndicator } from "@/app/_components/sla-indicator/SlaIndicator"
import { URGENT_TICKETS } from "./ticket-lists"

const items: RecordItem[] = URGENT_TICKETS.map((ticket) => ({
  id: `urgent-${ticket.id}`,
  label: ticket.subject,
  // No per-ticket route exists yet: point at the list until one does.
  href: "/dashboard/issues",
  icon: (
    <RecordIcon
      icon={CircleAlert}
      tone={ticket.slaMinutes < 0 ? "danger" : "warning"}
      label={ticket.slaMinutes < 0 ? "SLA breached" : "SLA at risk"}
    />
  ),
  context: [
    ticket.routingReason ? "Routed to you" : undefined,
    ticket.unreadMessages ? `${ticket.unreadMessages} new messages` : undefined,
    ticket.account,
  ]
    .filter(Boolean)
    .join(" · "),
  meta: <SlaIndicator minutes={ticket.slaMinutes} />,
}))

export const HomeUrgentTickets = () => {
  return (
    <RecordPanel
      title="Needs your attention"
      items={items}
      panelId="urgent-tickets-panel"
      emptyMessage="Nothing urgent right now."
    />
  )
}
