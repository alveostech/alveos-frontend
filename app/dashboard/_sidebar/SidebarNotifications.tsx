"use client"

import { useState } from "react"
import { Bell } from "lucide-react"
import { useTranslations } from "next-intl"
import { NotificationsPopover } from "@/app/_components/notifications-popover/NotificationsPopover"
import { NOTIFICATIONS, NOTIFICATIONS_NOW } from "./notifications-mock"
import { SIDEBAR_FOCUS_RING, sidebarEntryColors } from "./sidebar-classes"

/** The sidebar's notifications entry, above the user. Its panel opens beside the sidebar, and names the entry when closed too. */
export const SidebarNotifications = ({ collapsed }: { collapsed: boolean }) => {
  const t = useTranslations("notifications")
  const [notifications, setNotifications] = useState(NOTIFICATIONS)

  const markRead = (id: string) =>
    setNotifications((current) =>
      current.map((notification) => (notification.id === id ? { ...notification, read: true } : notification)),
    )

  const markAllRead = () =>
    setNotifications((current) => current.map((notification) => ({ ...notification, read: true })))

  return (
    <NotificationsPopover
      id="sidebar-notifications"
      notifications={notifications}
      now={NOTIFICATIONS_NOW}
      onMarkRead={markRead}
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
