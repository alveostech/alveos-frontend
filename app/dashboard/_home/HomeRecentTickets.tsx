"use client"

import { Ticket as TicketIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { RecordPanel, RecordItem, RecordIcon } from "@/app/_components/record-panel/RecordPanel"
import { Button } from "@/app/_components/button/Button"
import { RECENT_TICKET_VISITS } from "./ticket-lists"

export const HomeRecentTickets = () => {
  const t = useTranslations("home.recent")
  const tTickets = useTranslations("home.tickets")

  const items: RecordItem[] = RECENT_TICKET_VISITS.map(({ ticket, visitedLabel }) => ({
    id: `recent-${ticket.id}`,
    label: ticket.subject,
    // No per-ticket route exists yet: point at the list until one does.
    href: "/dashboard/issues",
    icon: <RecordIcon icon={TicketIcon} tone="accent" label={tTickets("ticket")} />,
    context: `#${ticket.id} · ${ticket.account}`,
    meta: visitedLabel,
  }))

  return (
    <RecordPanel
      title={t("title")}
      items={items}
      panelId="recent-tickets-panel"
      emptyMessage={t("empty")}
      action={
        <Button variant="secondary" size="sm">
          {t("allTickets")}
        </Button>
      }
    />
  )
}
