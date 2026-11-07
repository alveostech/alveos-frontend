"use client"

import { useState } from "react"
import { Bell } from "lucide-react"
import { useTranslations } from "next-intl"
import { NotificationsPopover, type NotificationItem } from "@/app/_components/notifications-popover/NotificationsPopover"
import type { InboxItem } from "@/app/_lib/issues/types"
import { useMentionsAndShared } from "@/app/_lib/issues/use-mentions-and-shared"
import { SIDEBAR_FOCUS_RING, sidebarEntryColors } from "./sidebar-classes"

// A mention's id and a share's (negative) never collide, so the inbox id names the notification.
const toNotification = (item: InboxItem, read: boolean): NotificationItem => {
  const base = { id: String(item.id), at: item.at, read, href: `/dashboard/issues/${item.issue.id}` }
  return item.kind === "mention"
    ? { ...base, kind: "mention", actor: item.actor, title: item.issue.title, quote: item.excerpt }
    : { ...base, kind: "shared", actor: item.actor, title: item.issue.title }
}

/**
 * The sidebar's notifications entry, above the user: the user's mentions and the issues shared with them.
 * Its panel opens beside the sidebar, and names the entry when closed too. Clicking one opens its issue.
 */
export const SidebarNotifications = ({ collapsed }: { collapsed: boolean }) => {
  const t = useTranslations("notifications")
  const { data, markRead } = useMentionsAndShared()
  // Read in this session, on top of what the data says was read.
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(new Set())

  const notifications = (data?.items ?? []).map((item) => toNotification(item, item.read || readIds.has(String(item.id))))

  const read = (ids: string[]) => {
    // Only mentions have a read state to save; shares always show as read.
    markRead(ids.map(Number).filter((id) => id > 0))
    setReadIds((current) => new Set([...current, ...ids]))
  }

  const markAllRead = () => read(notifications.filter((notification) => !notification.read).map((notification) => notification.id))

  return (
    <NotificationsPopover
      id="sidebar-notifications"
      notifications={notifications}
      // Before the data loads there's nothing to date, so any moment will do.
      now={new Date(data?.now ?? 0)}
      onMarkRead={(id) => read([id])}
      onMarkAllRead={markAllRead}
      placement="beside"
      triggerClassName={`relative flex shrink-0 cursor-pointer items-center rounded-xl text-sm ${SIDEBAR_FOCUS_RING} ${
        collapsed ? "size-9 justify-center" : "h-9 w-full gap-2 px-2.5"
      } ${sidebarEntryColors(false)}`}
      triggerContent={(unreadCount) => (
        <>
          <Bell aria-hidden className="size-5 shrink-0" strokeWidth={1.8} />
          {!collapsed && <span className="sidebar-reveal min-w-0 truncate">{t("title")}</span>}
          {!collapsed && unreadCount > 0 && (
            <span className="sidebar-reveal ml-auto shrink-0 text-xs font-medium text-sidebar-accent">{t("newCount", { count: unreadCount })}</span>
          )}
          {collapsed && unreadCount > 0 && (
            <span aria-hidden className="pointer-events-none absolute top-[5px] right-[5px] size-2 rounded-full bg-[#ef4444]" />
          )}
        </>
      )}
    />
  )
}
