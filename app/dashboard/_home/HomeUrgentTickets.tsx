"use client"

import { CircleAlert } from "lucide-react"
import { useTranslations } from "next-intl"
import { RecordPanel, RecordItem, RecordIcon } from "@/app/_components/record-panel/RecordPanel"
import { SlaIndicator } from "@/app/_components/sla-indicator/SlaIndicator"
import { URGENT_TICKETS } from "./ticket-lists"

export const HomeUrgentTickets = () => {
  const t = useTranslations("home.urgent")
  const tTickets = useTranslations("home.tickets")

  const items: RecordItem[] = URGENT_TICKETS.map((ticket) => ({
    id: `urgent-${ticket.id}`,
    label: ticket.subject,
    // No per-ticket route exists yet: point at the list until one does.
    href: "/dashboard/issues",
    icon: (
      <RecordIcon
        icon={CircleAlert}
        tone={ticket.slaMinutes < 0 ? "danger" : "warning"}
        label={ticket.slaMinutes < 0 ? tTickets("slaBreached") : tTickets("slaAtRisk")}
      />
    ),
    context: [
      ticket.routingReason ? tTickets("routedToYou") : undefined,
      ticket.unreadMessages
        ? tTickets("newMessages", { count: ticket.unreadMessages })
        : undefined,
      ticket.account,
    ]
      .filter(Boolean)
      .join(" · "),
    meta: <SlaIndicator minutes={ticket.slaMinutes} />,
  }))

  return (
    <RecordPanel
      title={t("title")}
      items={items}
      panelId="urgent-tickets-panel"
      emptyMessage={t("empty")}
    />
  )
}
