"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, Folders, Users, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { getVisibleNavItems, type NavItem } from "./nav-items"
import { SidebarExpandable } from "./SidebarExpandable"
import { usePinnedSidebarItems } from "./use-pinned-sidebar-items"
import { useSidebarCollapsed } from "./use-sidebar-collapsed"
import { useMyDepartments, useOpenableDepartments } from "@/app/_hooks/use-my-departments"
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

// A department's or project's page, from its sidebar section, or a link with an already
// translated name (e.g. "All projects"). Department and project names are data, so no translation key.
const EntityLink = ({
  href,
  name,
  icon: Icon,
  pathname,
  collapsed,
  exact = false,
}: {
  href: string
  name: string
  icon: LucideIcon
  pathname: string
  collapsed: boolean
  /** Active only on `href` itself, not on the pages below it. */
  exact?: boolean
}) => {
  const active = pathname === href || (!exact && pathname.startsWith(`${href}/`))

  return (
    <Link
      href={href}
      title={collapsed ? name : undefined}
      aria-label={collapsed ? name : undefined}
      aria-current={active ? "page" : undefined}
      className={`flex items-center rounded text-sm hover:bg-black/5 dark:hover:bg-white/10 ${
        collapsed ? "size-10 justify-center" : "h-10 gap-3 px-3"
      } ${
        active
          ? "bg-black/5 font-medium text-black dark:bg-white/10 dark:text-zinc-50"
          : "text-zinc-600 dark:text-zinc-400"
      }`}
    >
      <Icon className="size-5 shrink-0" aria-hidden="true" />
      {!collapsed && <span className="truncate">{name}</span>}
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
  const tNav = useTranslations("sidebar.nav")
  const tRoles = useTranslations("common.roles")
  const pinnedItems = usePinnedSidebarItems()
  const myDepartments = useMyDepartments()
  const openableDepartments = useOpenableDepartments()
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

  const handleOrganizationChange = (organizationId: number) => {
    if (organizationId === activeOrganizationId) {
      return
    }
    setActiveOrganizationId(organizationId)
    // The current page may belong to the previous organization (e.g. one of
    // its departments) or need a role the user lacks in the new one.
    router.push("/dashboard")
  }

  const projectsLink = (
    <EntityLink
      href="/dashboard/projects"
      name={t("projects")}
      icon={Folders}
      pathname={pathname}
      collapsed={collapsed}
    />
  )

  const departmentsLink = (
    <EntityLink
      href="/dashboard/departments"
      name={t("yourDepartments")}
      icon={Users}
      pathname={pathname}
      collapsed={collapsed}
    />
  )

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

      {items.map((item) => {
        const link = <NavLink key={item.href} item={item} pathname={pathname} collapsed={collapsed} />
        // Pinned views drop down under their entry; a collapsed sidebar has no room for them.
        if (item.labelKey !== "issues" || collapsed) {
          return link
        }
        return (
          <SidebarExpandable
            key={item.href}
            id="issues"
            name={tNav(item.labelKey)}
            link={link}
            subItems={pinnedItems.issues()}
          />
        )
      })}

      {/* All projects, with the pinned ones dropping down under the entry. */}
      <nav
        aria-label={t("projects")}
        className={`mt-3 flex flex-col gap-1 border-t border-black/8 pt-3 dark:border-white/[.145] ${
          collapsed ? "items-center" : ""
        }`}
      >
        {collapsed ? (
          projectsLink
        ) : (
          <SidebarExpandable
            id="projects"
            name={t("projects")}
            link={projectsLink}
            subItems={pinnedItems.projects()}
          />
        )}
      </nav>

      {/* Org admins see every department; the rest, those they belong to. */}
      {(activeMembership?.role === "ADMIN" || myDepartments.length > 0) && (
        <nav
          aria-label={t("yourDepartments")}
          className={`mt-3 flex flex-col gap-1 border-t border-black/8 pt-3 dark:border-white/[.145] ${
            collapsed ? "items-center" : ""
          }`}
        >
          {/* The pinned departments drop down under the entry, each with its own pinned views. */}
          {collapsed ? (
            departmentsLink
          ) : (
            <SidebarExpandable
              id="departments"
              name={t("yourDepartments")}
              link={departmentsLink}
              subItems={pinnedItems.departments(openableDepartments ?? [])}
            />
          )}
        </nav>
      )}

      <div
        className={`mt-auto flex flex-col gap-1 border-t border-black/8 pt-2 dark:border-white/[.145] ${
          collapsed ? "items-center" : "w-full"
        }`}
      >
        <UserMenu
          id="sidebar-user-menu"
          name={user?.name ?? PLACEHOLDER_USER.name}
          email={user?.email ?? PLACEHOLDER_USER.email}
          avatarColor={user?.avatarColor}
          profileHref="/dashboard/profile"
          onLogout={handleLogout}
          collapsed={collapsed}
          loggingOut={loggingOut}
        />
      </div>
    </aside>
  )
}
