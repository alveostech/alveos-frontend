// Mock notifications for the sidebar, standing in for backend data until the API serves them.

import type { NotificationItem } from "@/app/_components/notifications-popover/NotificationsPopover"

export const NOTIFICATIONS_NOW = new Date("2026-10-23T09:30:00Z")

export const NOTIFICATIONS: NotificationItem[] = [
  { id: "n1", kind: "mention", actor: "Marco R.", title: "Coffee machine leaks after descaling", quote: "Confirmed, it's the 2.4 descaling program.", at: "2026-10-23T09:18:00Z", read: false },
  { id: "n2", kind: "aiProcessed", title: "Call with the customer", count: 6, at: "2026-10-23T08:55:00Z", read: false },
  { id: "n3", kind: "overdue", title: "Send the spare-part date to Bar Centrale", dueAt: "2026-10-22T09:00:00Z", emailed: true, at: "2026-10-23T07:00:00Z", read: false },
  { id: "n4", kind: "shared", actor: "Tom K.", title: "Gasket supplier confirms delivery date", at: "2026-10-22T09:00:00Z", read: false },
  { id: "n5", kind: "followedChange", actor: "Giulia B.", title: "Grinder makes a loud noise", at: "2026-10-21T16:00:00Z", read: true },
  { id: "n6", kind: "assigned", actor: "Anna L.", title: "Update the descaling guide for X200", at: "2026-10-21T09:00:00Z", read: true },
]
