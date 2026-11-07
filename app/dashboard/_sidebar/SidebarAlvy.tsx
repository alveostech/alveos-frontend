"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { AlvyIcon } from "@/app/_components/alvy-icon/AlvyIcon"
import { sidebarEntryColors } from "./sidebar-classes"
import { SidebarHoverLabel } from "./SidebarHoverLabel"

export const ALVY_HREF = "/dashboard/alvy"

const BASE_CLASSES =
  "flex shrink-0 items-center rounded-[13px] text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-accent"

/** The sidebar's button for Alvy's page: coloured like the other entries, only its symbol yellow. */
export const SidebarAlvy = ({ collapsed }: { collapsed: boolean }) => {
  const t = useTranslations("sidebar")
  const active = usePathname() === ALVY_HREF
  const label = t("askAlvy")

  const link = (
    <Link
      href={ALVY_HREF}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? "page" : undefined}
      className={`${BASE_CLASSES} ${sidebarEntryColors(active)} ${
        collapsed ? "size-10 justify-center" : "h-10 w-full gap-2 px-2.5"
      }`}
    >
      <AlvyIcon className="size-5 shrink-0 text-sidebar-accent" />
      {!collapsed && <span className="sidebar-reveal truncate">{label}</span>}
    </Link>
  )

  return collapsed ? <SidebarHoverLabel label={label}>{link}</SidebarHoverLabel> : link
}
