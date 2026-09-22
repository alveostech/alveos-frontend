"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronLeft, ChevronRight, Eye, EyeOff } from "lucide-react"
import { useSession } from "@/app/_providers/session-provider"
import { getVisibleNavItems } from "./nav-items"
import { useSidebarCollapsed } from "./use-sidebar-collapsed"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Toggle } from "@/app/_components/input/Toggle"
import { Button } from "@/app/_components/button/Button"

export const Sidebar = () => {
  const {
    loading,
    user,
    activeMembership,
    viewAsMember,
    setViewAsMember,
    effectiveOrgRole,
  } = useSession()
  const { collapsed, toggleCollapsed } = useSidebarCollapsed()
  const pathname = usePathname()
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  if (loading) {
    return (
      <aside
        data-collapsed={collapsed}
        className="sidebar flex shrink-0 flex-col gap-2 border-r border-black/8 p-4 dark:border-white/[.145]"
      >
        {showLoadingSkeleton && <Skeleton className="h-8" count={4} />}
      </aside>
    )
  }

  // Nav visibility follows the *effective* role, so an admin previewing the
  // member view actually loses the admin entries instead of just being told so.
  const items = getVisibleNavItems(user?.role, effectiveOrgRole)

  // Only an admin has something to preview — a member switching "to admin"
  // would only reach screens the API refuses, so the control isn't rendered.
  const canViewAsMember = activeMembership?.role === "ADMIN"

  return (
    <aside
      data-collapsed={collapsed}
      className={`sidebar flex shrink-0 flex-col gap-1 border-r border-black/8 p-4 dark:border-white/[.145] ${
        collapsed ? "items-center" : ""
      }`}
    >
      {canViewAsMember && (
        <div className="mb-2 border-b border-black/8 pb-3 dark:border-white/[.145]">
          {collapsed ? (
            <Button
              variant="ghost"
              square
              icon={viewAsMember ? EyeOff : Eye}
              aria-pressed={!viewAsMember}
              title="Admin"
              onClick={() => setViewAsMember(!viewAsMember)}
              className="size-10"
            />
          ) : (
            // "Admin" sits on the off side so the real role is the resting
            // state and the binding stays direct: on == previewing as member.
            <Toggle
              id="role-view"
              offLabel="Admin"
              onLabel="Member"
              checked={viewAsMember}
              onChange={(event) => setViewAsMember(event.target.checked)}
            />
          )}
        </div>
      )}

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
