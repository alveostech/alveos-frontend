// Mock fixtures for the home dashboard, standing in for backend data until the API serves it.

import type { NotificationItem } from "@/app/_components/notifications-popover/NotificationsPopover"

export type HomeTag =
  | { kind: "review" }
  | { kind: "send" }
  | { kind: "breached" }
  | { kind: "dueIn", minutes: number }

export type HomeActionIcon = "changes" | "draft" | "overdue"

export const HOME_GREETING = {
  name: "Jane",
  date: "2026-10-23",
  team: "Support",
}

export const NOTIFICATIONS_NOW = new Date("2026-10-23T09:30:00Z")

export const NOTIFICATIONS: NotificationItem[] = [
  { id: "n1", kind: "mention", actor: "Marco R.", title: "Coffee machine leaks after descaling", quote: "Confirmed, it's the 2.4 descaling program.", at: "2026-10-23T09:18:00Z", read: false },
  { id: "n2", kind: "aiProcessed", title: "Call with the customer", count: 6, at: "2026-10-23T08:55:00Z", read: false },
  { id: "n3", kind: "overdue", title: "Send the spare-part date to Bar Centrale", dueAt: "2026-10-22T09:00:00Z", emailed: true, at: "2026-10-23T07:00:00Z", read: false },
  { id: "n4", kind: "shared", actor: "Tom K.", title: "Gasket supplier confirms delivery date", at: "2026-10-22T09:00:00Z", read: false },
  { id: "n5", kind: "followedChange", actor: "Giulia B.", title: "Grinder makes a loud noise", at: "2026-10-21T16:00:00Z", read: true },
  { id: "n6", kind: "assigned", actor: "Anna L.", title: "Update the descaling guide for X200", at: "2026-10-21T09:00:00Z", read: true },
]

export const ASSISTANT = {
  calls: 1,
  emails: 2,
  needsYou: 3,
  deadline: "10:00",
  autoDraft: true,
  actions: [
    { id: "a1", icon: "changes", label: "6 changes · Bar Centrale", tag: { kind: "review" }, href: "/dashboard/issues/my-work" },
    { id: "a2", icon: "draft", label: "Reply drafted · grinder noise", tag: { kind: "dueIn", minutes: 25 }, href: "/dashboard/issues/my-work" },
    { id: "a3", icon: "overdue", label: "Spare-part date is overdue", tag: { kind: "send" }, href: "/dashboard/issues/my-work" },
  ] satisfies { id: string, icon: HomeActionIcon, label: string, tag: HomeTag, href: string }[],
}

export const OPENED_VS_SOLVED = {
  days: 30,
  opened: [4, 3, 7, 5, 2, 6, 4, 5, 6, 3, 8, 4, 9, 3, 5, 7, 11, 4, 8, 12, 6, 3, 4, 9, 6, 10, 14, 8, 5, 6],
  solved: [3, 4, 5, 4, 2, 5, 3, 4, 5, 3, 6, 5, 7, 3, 5, 6, 8, 5, 6, 9, 6, 3, 4, 7, 6, 8, 10, 7, 5, 10],
}

export const OPEN_ISSUES = {
  open: 24,
  sinceYesterday: 3,
  sameCauseCount: 3,
  sameCause: "grinder click",
}

export const FIRST_REPLIES = {
  onTime: 21,
  total: 23,
  atRisk: [
    { id: "r1", label: "Descaling light stays on", tag: { kind: "breached" }, assignee: "Marco R." },
    { id: "r2", label: "Grinder makes a loud noise", tag: { kind: "dueIn", minutes: 25 }, draftReady: true },
  ] satisfies { id: string, label: string, tag: HomeTag, assignee?: string, draftReady?: boolean }[],
}

export type RequestChannel = "form" | "email" | "calls"

export const REQUEST_SOURCES = [
  { channel: "form", detail: "acme.alveos.io/support", count: 12, live: true },
  { channel: "email", detail: "support@acme.alveos.io", count: 8, live: true },
  { channel: "calls", detail: null, count: 4, live: false },
] satisfies { channel: RequestChannel, detail: string | null, count: number, live: boolean }[]

export const WEEKLY_PROPOSALS = {
  accepted: 9,
  edited: 3,
  rejected: 2,
  sources: 6,
}
