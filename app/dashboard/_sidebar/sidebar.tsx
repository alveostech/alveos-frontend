"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useSession } from "@/app/_providers/session-provider"
import { getVisibleNavItems } from "./nav-items"
import { useSidebarCollapsed } from "./use-sidebar-collapsed"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"

export const Sidebar = () => {
  const { loading, user, memberships, activeOrganizationId } = useSession()
  const { collapsed, toggleCollapsed } = useSidebarCollapsed()
  const pathname = usePathname()
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  if (loading) {
    return (
      <aside
        data-collapsed={collapsed}
        className="sidebar flex shrink-0 flex-col gap-2 border-r border-black/8 p-4 dark:border-white/[.145]"
      >
        {showLoadingSkeleton &&
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-8 animate-pulse rounded bg-black/5 dark:bg-white/10"
            />
          ))}
      </aside>
    )
  }

  const activeMembership = memberships.find(
    (m) => m.organizationId === activeOrganizationId,
  )

  const items = getVisibleNavItems(user?.role, activeMembership?.role)

  return (
    <aside
      data-collapsed={collapsed}
      className={`sidebar flex shrink-0 flex-col gap-1 border-r border-black/8 p-4 dark:border-white/[.145] ${
        collapsed ? "items-center" : ""
      }`}
    >
      <button
        type="button"
        onClick={toggleCollapsed}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className={`flex items-center rounded text-sm text-zinc-600 hover:bg-black/5 dark:text-zinc-400 dark:hover:bg-white/10 ${
          collapsed ? "size-10 justify-center" : "h-10 gap-3 px-3"
        }`}
      >
        {collapsed ? (
          <ChevronRight className="size-5 shrink-0" />
        ) : (
          <ChevronLeft className="size-5 shrink-0" />
        )}
      </button>

      {items.map((item) => {
        const Icon = item.icon
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`))
        return (
          <Link
            key={item.href}
            href={item.href}
            title={collapsed ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            className={`flex items-center rounded text-sm hover:bg-black/5 dark:hover:bg-white/10 ${
              collapsed ? "size-10 justify-center" : "h-10 gap-3 px-3"
            } ${
              active
                ? "bg-black/5 font-medium text-black dark:bg-white/10 dark:text-zinc-50"
                : "text-zinc-600 dark:text-zinc-400"
            }`}
          >
            <Icon className="size-5 shrink-0" />
            {!collapsed && item.label}
          </Link>
        )
      })}
    </aside>
  )
}
