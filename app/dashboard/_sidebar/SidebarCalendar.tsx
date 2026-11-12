"use client"

import { Calendar } from "lucide-react"
import { useTranslations } from "next-intl"
import { SidebarHoverLabel } from "./SidebarHoverLabel"
import { SIDEBAR_FOCUS_RING } from "./sidebar-classes"

/**
 * The sidebar's calendar entry, under the notifications. No calendar yet: it's there, switched off, and says
 * it's coming. Still focusable, so a keyboard or screen reader user hears that too.
 */
export const SidebarCalendar = ({ collapsed }: { collapsed: boolean }) => {
  const t = useTranslations("sidebar")
  const label = `${t("calendar")} · ${t("comingSoon")}`

  const button = (
    <button
      type="button"
      aria-disabled
      aria-label={collapsed ? label : undefined}
      className={`flex shrink-0 cursor-default items-center rounded-xl border border-transparent text-sm text-sidebar-text ${SIDEBAR_FOCUS_RING} ${
        collapsed ? "size-9 justify-center" : "h-9 w-full gap-2 px-2.5"
      }`}
    >
      <Calendar aria-hidden className="size-5 shrink-0 opacity-50" strokeWidth={1.8} />
      {!collapsed && <span className="sidebar-reveal min-w-0 truncate opacity-50">{t("calendar")}</span>}
      {!collapsed && <span className="sidebar-reveal ml-auto shrink-0 text-xs text-sidebar-meta">{t("comingSoon")}</span>}
    </button>
  )

  return collapsed ? <SidebarHoverLabel label={label}>{button}</SidebarHoverLabel> : button
}
