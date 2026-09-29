"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, Users } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { BOTTOM_NAV_ITEMS, getVisibleNavItems, type NavItem } from "./nav-items"
import { useSidebarCollapsed } from "./use-sidebar-collapsed"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Logo } from "@/app/_components/logo/Logo"
import { OrganizationSwitcher } from "@/app/_components/organization-switcher/OrganizationSwitcher"
import { UserMenu } from "@/app/_components/user-menu/UserMenu"

// Shown until the session resolves, or when it carries no user data.
const PLACEHOLDER_USER = {
  name: "Jane Cooper",
  email: "jane.cooper@alveos.io",
}

const NavLink = ({
  item,
  pathname,
  collapsed,
}: {
  item: NavItem
  pathname: string
  collapsed: boolean
}) => {
  const t = useTranslations("sidebar.nav")
  const Icon = item.icon
  const label = t(item.labelKey)
  const active =
    pathname === item.href ||
    (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`))

  return (
    <Link
      href={item.href}
      title={collapsed ? label : undefined}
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
      {!collapsed && label}
    </Link>
  )
}

// A department's page, from the "Your departments" section. Its name is data, so no translation key.
const DepartmentLink = ({
  department,
  pathname,
  collapsed,
}: {
  department: { id: number, name: string }
  pathname: string
  collapsed: boolean
}) => {
  const href = `/dashboard/departments/${department.id}`
  const active = pathname === href || pathname.startsWith(`${href}/`)

  return (
    <Link
      href={href}
      title={collapsed ? department.name : undefined}
      aria-label={collapsed ? department.name : undefined}
      aria-current={active ? "page" : undefined}
      className={`flex items-center rounded text-sm hover:bg-black/5 dark:hover:bg-white/10 ${
        collapsed ? "size-10 justify-center" : "h-10 gap-3 px-3"
      } ${
        active
          ? "bg-black/5 font-medium text-black dark:bg-white/10 dark:text-zinc-50"
          : "text-zinc-600 dark:text-zinc-400"
      }`}
    >
      <Users className="size-5 shrink-0" aria-hidden="true" />
      {!collapsed && <span className="truncate">{department.name}</span>}
    </Link>
  )
}

export const Sidebar = () => {
  const {
    loading,
    user,
    memberships,
    activeOrganizationId,
    setActiveOrganizationId,
  } = useSession()
  const t = useTranslations("sidebar")
  const tRoles = useTranslations("common.roles")
  const { collapsed, toggleCollapsed } = useSidebarCollapsed()
  const pathname = usePathname()
  const router = useRouter()
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const [loggingOut, setLoggingOut] = useState(false)

  if (loading) {
    return (
      <aside
        data-collapsed={collapsed}
        className="sidebar sticky top-0 flex h-screen shrink-0 flex-col gap-2 border-r border-black/8 p-4 dark:border-white/[.145]"
      >
        {showLoadingSkeleton && <Skeleton className="h-8" count={4} />}
      </aside>
    )
  }

  const activeMembership = memberships.find(
    (m) => m.organizationId === activeOrganizationId,
  )

  const items = getVisibleNavItems(user?.role, activeMembership?.role)

  // Departments of the active organization the user administers, by name.
  const administeredDepartments = (activeMembership?.departmentUsers ?? [])
    .filter((departmentUser) => departmentUser.role === "ADMIN")
    .map(({ department }) => ({ id: department.id, name: department.name }))
    .sort((a, b) => a.name.localeCompare(b.name))

  const handleOrganizationChange = (organizationId: number) => {
    if (organizationId === activeOrganizationId) {
      return
    }
    setActiveOrganizationId(organizationId)
    // The current page may belong to the previous organization (e.g. one of
    // its departments) or need a role the user lacks in the new one.
    router.push("/dashboard")
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    await client.auth.logout({})
    router.push("/login")
    router.refresh()
  }

  return (
    <aside
      data-collapsed={collapsed}
      className={`sidebar sticky top-0 flex h-screen shrink-0 flex-col gap-1 border-r border-black/8 p-4 dark:border-white/[.145] ${
        collapsed ? "items-center" : ""
      }`}
    >
      <div
        className={`flex ${
          collapsed
            ? "flex-col items-center gap-1"
            : "h-10 items-center justify-between gap-2 pl-1"
        }`}
      >
        <Logo collapsed={collapsed} href="/dashboard" />

        <button
          type="button"
          onClick={toggleCollapsed}
          title={collapsed ? t("expand") : t("collapse")}
          className="flex size-10 shrink-0 items-center justify-center rounded text-sm text-zinc-600 hover:bg-black/5 dark:text-zinc-400 dark:hover:bg-white/10"
        >
          {collapsed ? (
            <ChevronRight className="size-5 shrink-0" />
          ) : (
            <ChevronLeft className="size-5 shrink-0" />
          )}
        </button>
      </div>

      <div className={collapsed ? "" : "mb-2"}>
        <OrganizationSwitcher
          id="sidebar-organization-switcher"
          organizations={memberships.map((m) => ({
            id: m.organizationId,
            name: m.organization.name,
            role: tRoles(m.role),
          }))}
          value={activeOrganizationId}
          onChange={handleOrganizationChange}
          collapsed={collapsed}
          onCollapsedClick={toggleCollapsed}
        />
      </div>

      {items.map((item) => (
        <NavLink
          key={item.href}
          item={item}
          pathname={pathname}
          collapsed={collapsed}
        />
      ))}

      {/* The way in for department admins, who can't reach the (org-admin only) Organization page */}
      {administeredDepartments.length > 0 && (
        <nav
          aria-label={t("yourDepartments")}
          className={`mt-3 flex flex-col gap-1 border-t border-black/8 pt-3 dark:border-white/[.145] ${
            collapsed ? "items-center" : ""
          }`}
        >
          {!collapsed && (
            <span className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
              {t("yourDepartments")}
            </span>
          )}
          {administeredDepartments.map((department) => (
            <DepartmentLink
              key={department.id}
              department={department}
              pathname={pathname}
              collapsed={collapsed}
            />
          ))}
        </nav>
      )}

      <div
        className={`mt-auto flex flex-col gap-1 border-t border-black/8 pt-2 dark:border-white/[.145] ${
          collapsed ? "items-center" : "w-full"
        }`}
      >
        {BOTTOM_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            pathname={pathname}
            collapsed={collapsed}
          />
        ))}

        <UserMenu
          id="sidebar-user-menu"
          name={user?.name ?? PLACEHOLDER_USER.name}
          email={user?.email ?? PLACEHOLDER_USER.email}
          profileHref="/dashboard/profile"
          accountSettingsHref="/dashboard/account-settings"
          onLogout={handleLogout}
          collapsed={collapsed}
          loggingOut={loggingOut}
        />
      </div>
    </aside>
  )
}
