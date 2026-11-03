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
  actions: [
    { id: "a1", icon: "changes", label: "6 changes from Bar Centrale's call", tag: { kind: "review" } },
    { id: "a2", icon: "draft", label: "Reply drafted · grinder noise", tag: { kind: "dueIn", minutes: 25 } },
    { id: "a3", icon: "overdue", label: "Spare-part date is overdue", tag: { kind: "send" } },
  ] satisfies { id: string, icon: HomeActionIcon, label: string, tag: HomeTag }[],
}

export const OPENED_VS_SOLVED = {
  days: 30,
  opened: [12, 7, 18, 9, 5, 10, 8, 10, 9, 5, 18, 7, 30, 5, 10, 18, 42, 7, 30, 53, 18, 5, 7, 30, 18, 42, 65, 30, 18, 53],
  solved: [26, 20, 32, 26, 13, 20, 13, 26, 26, 32, 38, 45, 45, 38, 32, 38, 51, 45, 51, 51, 51, 38, 38, 45, 45, 51, 58, 51, 51, 58],
  openedTotal: 187,
  solvedTotal: 164,
  autoDraft: true,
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
