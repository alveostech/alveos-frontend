"use client"

import { useState } from "react"
import { Calendar } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { NotificationsPopover } from "@/app/_components/notifications-popover/NotificationsPopover"
import { NOTIFICATIONS, NOTIFICATIONS_NOW } from "./mockData"

export const HomeHeaderActions = () => {
  const t = useTranslations("home.greeting")
  const [notifications, setNotifications] = useState(NOTIFICATIONS)

  const markRead = (id: string) =>
    setNotifications((current) =>
      current.map((notification) => (notification.id === id ? { ...notification, read: true } : notification)),
    )

  const markAllRead = () =>
    setNotifications((current) => current.map((notification) => ({ ...notification, read: true })))

  return (
    <>
      <Button variant="surface" size="sm" square pill icon={Calendar} aria-label={t("calendar")} />
      <NotificationsPopover
        id="home-notifications"
        notifications={notifications}
        now={NOTIFICATIONS_NOW}
        onMarkRead={markRead}
        onMarkAllRead={markAllRead}
      />
    </>
  )
}
