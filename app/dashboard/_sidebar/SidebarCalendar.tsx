"use client"

import { Calendar } from "lucide-react"
import { useTranslations } from "next-intl"
import { SidebarHoverLabel } from "./SidebarHoverLabel"
import { SIDEBAR_FOCUS_RING, sidebarEntryColors } from "./sidebar-classes"

/** The sidebar's calendar entry, under the notifications. No calendar yet: it does nothing. */
export const SidebarCalendar = ({ collapsed }: { collapsed: boolean }) => {
  const t = useTranslations("sidebar")

  const button = (
    <button
      type="button"
      aria-label={collapsed ? t("calendar") : undefined}
      className={`flex shrink-0 cursor-pointer items-center rounded-xl text-sm ${SIDEBAR_FOCUS_RING} ${
        collapsed ? "size-9 justify-center" : "h-9 w-full gap-2 px-2.5"
      } ${sidebarEntryColors(false)}`}
    >
      <Calendar aria-hidden className="size-5 shrink-0" strokeWidth={1.8} />
      {!collapsed && <span className="sidebar-reveal min-w-0 truncate">{t("calendar")}</span>}
    </button>
  )

  return collapsed ? <SidebarHoverLabel label={t("calendar")}>{button}</SidebarHoverLabel> : button
}
