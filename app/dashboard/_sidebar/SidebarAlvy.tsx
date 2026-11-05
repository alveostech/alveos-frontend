"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { AlvyIcon } from "@/app/_components/alvy-icon/AlvyIcon"
import { SIDEBAR_CURRENT } from "./sidebar-classes"
import { SidebarHoverLabel } from "./SidebarHoverLabel"

export const ALVY_HREF = "/dashboard/alvy"

const BASE_CLASSES =
  "flex shrink-0 items-center rounded-[13px] border bg-[linear-gradient(180deg,#2a2a2e_0%,#141416_100%)] [transition:border-color_150ms_ease-out,box-shadow_150ms_ease-out,transform_120ms_ease-out] hover:bg-[linear-gradient(180deg,#313136,#18181b)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-accent motion-safe:active:scale-[0.98]"

// Only Ask Alvy lights up on hover, not the other entries.
const CURRENT_PAGE_HOVER_GLOW = "hover:shadow-[0_0_0_3px_rgb(245_211_59/0.10),0_0_26px_rgb(245_211_59/0.26)]"

// On every other page the border is neutral and, until hovered, there's no glow.
const OTHER_PAGE_CLASSES = "border-white/12 hover:shadow-[0_0_26px_rgb(245_211_59/0.26)]"

/** The sidebar's button for Alvy's page. */
export const SidebarAlvy = ({ collapsed }: { collapsed: boolean }) => {
  const t = useTranslations("sidebar")
  const active = usePathname() === ALVY_HREF
  const label = t("askAlvy")

  const link = (
    <Link
      href={ALVY_HREF}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? "page" : undefined}
      className={`${BASE_CLASSES} ${active ? `${SIDEBAR_CURRENT} ${CURRENT_PAGE_HOVER_GLOW}` : OTHER_PAGE_CLASSES} ${
        collapsed ? "size-[42px] justify-center" : "h-11 w-full gap-2.5 px-3"
      }`}
    >
      <AlvyIcon className={`shrink-0 text-sidebar-accent ${collapsed ? "size-5" : "size-[18px]"}`} />
      {!collapsed && <span className="truncate text-sm font-semibold text-sidebar-user-name">{label}</span>}
    </Link>
  )

  return collapsed ? <SidebarHoverLabel label={label}>{link}</SidebarHoverLabel> : link
}
