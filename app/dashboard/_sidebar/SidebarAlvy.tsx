"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { AiTag } from "@/app/_components/ai-tag/AiTag"
import { AlvyIcon } from "@/app/_components/alvy-icon/AlvyIcon"
import { SIDEBAR_FOCUS_RING, sidebarActiveBar } from "./sidebar-classes"
import { SidebarHoverLabel } from "./SidebarHoverLabel"

export const ALVY_HREF = "/dashboard/alvy"

/** The sidebar's entry for Alvy's page. Without a background until it's the current page; hovering it turns the symbol yellow. */
export const SidebarAlvy = ({ collapsed }: { collapsed: boolean }) => {
  const t = useTranslations("assistantChat")
  const active = usePathname() === ALVY_HREF
  const label = t("title")

  const link = (
    <Link
      href={ALVY_HREF}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? "page" : undefined}
      className={`group/alvy relative flex shrink-0 items-center rounded-lg text-sm ${SIDEBAR_FOCUS_RING} ${
        collapsed ? "size-9 justify-center" : "h-9 gap-3 px-2.5"
      } ${active ? `bg-sidebar-active font-semibold text-white ${sidebarActiveBar(collapsed)}` : "text-sidebar-text"}`}
    >
      <AlvyIcon
        className={`size-[18px] shrink-0 ${
          active ? "text-sidebar-accent" : "group-hover/alvy:text-sidebar-accent group-focus-visible/alvy:text-sidebar-accent"
        }`}
      />
      {!collapsed && (
        <>
          <span className="truncate">{label}</span>
          <span className="ml-auto flex">
            <AiTag />
          </span>
        </>
      )}
    </Link>
  )

  return collapsed ? <SidebarHoverLabel label={label}>{link}</SidebarHoverLabel> : link
}
