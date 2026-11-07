"use client"

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react"
import Link from "next/link"
import { Bell, CircleAlert, Sparkles } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"

type NotificationBase = {
  id: string
  /** ISO date of when the notification arrived. */
  at: string
  read: boolean
  /** What the notification is about, e.g. its issue's page: clicking the row goes there. */
  href?: string
}

export type NotificationItem = NotificationBase &
  (
    | { kind: "mention"; actor: string; title: string; quote: string }
    | { kind: "aiProcessed"; title: string; count: number }
    | { kind: "overdue"; title: string; dueAt: string; emailed: boolean }
    | { kind: "shared"; actor: string; title: string }
    | { kind: "assigned"; actor: string; title: string }
    | { kind: "followedChange"; actor: string; title: string }
  )

type NotificationsTab = "unread" | "all"

type NotificationsPopoverProps = {
  /** The trigger's id; prefixes the ids inside. */
  id: string
  notifications: NotificationItem[]
  /** The moment relative times count from. */
  now: Date
  onMarkRead: (id: string) => void
  onMarkAllRead: () => void
  /** `below` for a page header; `beside` opens to the right, for the foot of a sidebar. */
  placement?: "below" | "beside"
  /** Replaces the bell button with a plain button with these classes and `triggerContent` inside. */
  triggerClassName?: string
  triggerContent?: (unreadCount: number) => ReactNode
}

const NotificationGlyph = ({
  notification,
}: {
  notification: NotificationItem
}) => {
  if (notification.kind === "aiProcessed") {
    return (
      <span
        aria-hidden
        className="grid size-7 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
      >
        <Sparkles className="size-3.5" />
      </span>
    )
  }
  if (notification.kind === "overdue") {
    return (
      <span
        aria-hidden
        className="grid size-7 shrink-0 place-items-center rounded-full bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-300"
      >
        <CircleAlert className="size-3.5" />
      </span>
    )
  }
  return <Avatar name={notification.actor} size="md" decorative />
}

/**
 * The bell and the panel it opens: unread or all notifications, and "Mark all as
 * read". Clicking one with an `href` goes there and marks it read; one without
 * is only marked read. With a mouse it opens on hover and
 * closes when the pointer leaves; touch and keyboard toggle it with the bell and
 * close it on click outside. Escape always closes it.
 */
export const NotificationsPopover = ({
  id,
  notifications,
  now,
  onMarkRead,
  onMarkAllRead,
  placement = "below",
  triggerClassName,
  triggerContent,
}: NotificationsPopoverProps) => {
  const t = useTranslations("notifications")
  const format = useFormatter()
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<NotificationsTab>("unread")
  const containerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const mouseInsideRef = useRef(false)
  const panelId = `${id}-panel`
  const listId = `${id}-list`

  const unreadCount = notifications.filter(
    (notification) => !notification.read,
  ).length
  const visible =
    tab === "unread"
      ? notifications.filter((notification) => !notification.read)
      : notifications

  useEffect(() => {
    if (!open) {
      return
    }
    // Hovering must not steal focus from what the user is doing.
    if (!mouseInsideRef.current) {
      panelRef.current?.focus()
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (panelRef.current?.contains(document.activeElement)) {
          document.getElementById(id)?.focus()
        }
        setOpen(false)
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open, id])

  const handlePointerEnter = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") {
      mouseInsideRef.current = true
      setOpen(true)
    }
  }

  const handlePointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") {
      mouseInsideRef.current = false
      setOpen(false)
    }
  }

  // With the mouse on the bell a click never closes the panel, it only reopens it after Escape.
  const handleTriggerClick = () => {
    if (mouseInsideRef.current) {
      setOpen(true)
    } else {
      setOpen((current) => !current)
    }
  }

  // The clicked control can disappear or get disabled: focus stays in the panel, so Escape still works.
  const markRead = (notificationId: string) => {
    onMarkRead(notificationId)
    if (tab === "unread") {
      panelRef.current?.focus()
    }
  }

  // Going to what the notification is about reads it, and closes the panel over the new page.
  const openNotification = (notification: NotificationItem) => {
    if (!notification.read) {
      onMarkRead(notification.id)
    }
    setOpen(false)
  }

  const markAllRead = () => {
    onMarkAllRead()
    panelRef.current?.focus()
  }

  const renderMessage = (notification: NotificationItem) => {
    const b = (chunks: ReactNode) => (
      <span
        className={
          notification.read
            ? undefined
            : "font-semibold text-black dark:text-zinc-50"
        }
      >
        {chunks}
      </span>
    )
    switch (notification.kind) {
      case "mention":
        return t.rich("items.mention", {
          actor: notification.actor,
          title: notification.title,
          quote: notification.quote,
          b,
        })
      case "aiProcessed":
        return t.rich("items.aiProcessed", {
          title: notification.title,
          count: notification.count,
          b,
        })
      case "overdue":
        return t.rich("items.overdue", {
          title: notification.title,
          relative: format.relativeTime(new Date(notification.dueAt), now),
          b,
        })
      case "shared":
        return t.rich("items.shared", {
          actor: notification.actor,
          title: notification.title,
          b,
        })
      case "assigned":
        return t.rich("items.assigned", {
          actor: notification.actor,
          title: notification.title,
          b,
        })
      case "followedChange":
        return t.rich("items.followedChange", {
          actor: notification.actor,
          title: notification.title,
          b,
        })
    }
  }

  const renderRow = (notification: NotificationItem) => {
    const time = format.relativeTime(new Date(notification.at), {
      now,
      style: "short",
    })
    const content = (
      <>
        <span className="grid h-7 w-2 shrink-0 place-items-center">
          {!notification.read && (
            <span className="size-2 rounded-full bg-orange-500">
              <span className="sr-only">{t("unreadDot")}</span>
            </span>
          )}
        </span>
        <NotificationGlyph notification={notification} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span
            className={`text-sm ${notification.read ? "text-zinc-500 dark:text-zinc-400" : "text-zinc-700 dark:text-zinc-300"}`}
          >
            {renderMessage(notification)}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {notification.kind === "overdue" && notification.emailed
              ? t("emailed", { time })
              : time}
          </span>
        </span>
      </>
    )
    const rowClasses = "flex w-full items-start gap-2.5 px-4 py-3 text-left"
    const clickableClasses = `${rowClasses} cursor-pointer outline-none hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black dark:hover:bg-white/10 dark:focus-visible:outline-zinc-50`

    if (notification.href) {
      return (
        <Link href={notification.href} onClick={() => openNotification(notification)} className={clickableClasses}>
          {content}
        </Link>
      )
    }

    return notification.read ? (
      <div className={rowClasses}>{content}</div>
    ) : (
      <button type="button" onClick={() => markRead(notification.id)} className={clickableClasses}>
        {content}
      </button>
    )
  }

  const triggerProps = {
    id,
    "aria-label": t("trigger", { count: unreadCount }),
    "aria-haspopup": "dialog" as const,
    "aria-expanded": open,
    "aria-controls": open ? panelId : undefined,
    onClick: handleTriggerClick,
  }

  return (
    <div
      ref={containerRef}
      className={`relative flex ${placement === "beside" ? "w-full justify-center" : ""}`}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      {triggerContent ? (
        <button type="button" {...triggerProps} className={triggerClassName}>
          {triggerContent(unreadCount)}
        </button>
      ) : (
        <>
          <Button variant="surface" size="sm" square pill icon={Bell} {...triggerProps} />
          {unreadCount > 0 && (
            <span
              aria-hidden
              className="pointer-events-none absolute top-0.5 right-0.5 size-2 rounded-full bg-[#ef4444]"
            />
          )}
        </>
      )}

      {open && (
        // Padding instead of a margin: the gap stays part of the hover area, so moving to the panel doesn't close it.
        <div
          className={`absolute z-30 w-[26rem] max-w-[calc(100vw-2rem)] ${
            placement === "beside" ? "bottom-0 left-full pl-6" : "top-full right-0 pt-2"
          }`}
        >
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label={t("title")}
            tabIndex={-1}
            className="flex flex-col rounded-xl border border-black/8 bg-white shadow-lg outline-none dark:border-white/[.145] dark:bg-zinc-950"
          >
            <div className="flex items-center justify-between gap-3 border-b border-black/8 px-4 py-2 dark:border-white/[.145]">
              <h2 className="text-sm font-semibold text-black dark:text-zinc-50">
                {t("title")}
              </h2>
              <FilterTabs
                size="sm"
                label={t("filterLabel")}
                controls={listId}
                value={tab}
                onChange={setTab}
                items={[
                  {
                    value: "unread",
                    label: t("tabs.unread"),
                    count: unreadCount,
                  },
                  { value: "all", label: t("tabs.all") },
                ]}
              />
            </div>

            <div
              id={listId}
              role="tabpanel"
              className="max-h-[26rem] overflow-y-auto overscroll-contain"
            >
              {visible.length > 0 ? (
                <ul className="divide-y divide-black/8 dark:divide-white/[.145]">
                  {visible.map((notification) => (
                    <li key={notification.id}>{renderRow(notification)}</li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  {tab === "unread" ? t("emptyUnread") : t("emptyAll")}
                </p>
              )}
            </div>

            <div className="border-t border-black/8 px-2 py-2 dark:border-white/[.145]">
              <Button
                variant="ghost"
                size="sm"
                disabled={unreadCount === 0}
                onClick={markAllRead}
              >
                {t("markAllRead")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
