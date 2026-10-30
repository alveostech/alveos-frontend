"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Folders, Pin, Users, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { getVisibleNavItems, type NavItem } from "./nav-items"
import { SidebarExpandable } from "./SidebarExpandable"
import { usePinnedSidebarItems } from "./use-pinned-sidebar-items"
import { useSidebarCollapsed } from "./use-sidebar-collapsed"
import { useSidebarPeek } from "./use-sidebar-peek"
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
  const { peeking, suppress: suppressPeek, peekHandlers } = useSidebarPeek(collapsed)
  // Drawn as icons only: unpinned and not opened by hover/focus.
  const compact = collapsed && !peeking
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
      collapsed={compact}
    />
  )

  const departmentsLink = (
    <EntityLink
      href="/dashboard/departments"
      name={t("yourDepartments")}
      icon={Users}
      pathname={pathname}
      collapsed={compact}
    />
  )

  const handleLogout = async () => {
    setLoggingOut(true)
    await client.auth.logout({})
    router.push("/login")
    router.refresh()
  }

  const handleTogglePinned = () => {
    if (!collapsed) {
      suppressPeek()
    }
    toggleCollapsed()
  }

  // The wrapper keeps the sidebar's place in the page (narrow while unpinned); the panel
  // inside opens over the page while an unpinned sidebar is hovered or focused.
  return (
    <div data-collapsed={collapsed} className="sidebar relative z-30 shrink-0">
      <aside
        {...peekHandlers}
        className={`group/sidebar sticky top-0 flex h-screen flex-col gap-1 border-r border-black/8 p-4 transition-[width] duration-150 ease-out dark:border-white/[.145] ${
          peeking ? "w-(--sidebar-width-expanded) bg-background shadow-xl" : "w-full"
        } ${compact ? "items-center" : ""}`}
      >
        <div
          className={`flex ${
            compact
              ? "flex-col items-center gap-1"
              : "h-10 items-center justify-between gap-2 pl-1"
          }`}
        >
          <Logo collapsed={compact} href="/dashboard" />

          {/* Pinned keeps the sidebar open; unpinned it shrinks to icons and opens on hover.
              Like a card's PinButton, shown only while the sidebar is hovered or focused. */}
          {!compact && (
            <button
              type="button"
              onClick={handleTogglePinned}
              aria-pressed={!collapsed}
              aria-label={collapsed ? t("pin") : t("unpin")}
              title={collapsed ? t("pin") : t("unpin")}
              className={`flex size-10 shrink-0 items-center justify-center rounded text-sm opacity-0 transition-opacity group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 ${
                collapsed
                  ? "text-zinc-400 hover:text-black dark:text-zinc-500 dark:hover:text-zinc-50"
                  : "text-black dark:text-zinc-50"
              }`}
            >
              {/* Same mark as PinButton: tilted, filled while pinned. */}
              <Pin aria-hidden className={`size-4 shrink-0 rotate-45 ${collapsed ? "" : "fill-current"}`} />
            </button>
          )}
        </div>

        {items.map((item) => {
          const link = <NavLink key={item.href} item={item} pathname={pathname} collapsed={compact} />
          // Pinned views drop down under their entry; a collapsed sidebar has no room for them.
          if (item.labelKey !== "issues" || compact) {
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
            compact ? "items-center" : ""
          }`}
        >
          {compact ? (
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
              compact ? "items-center" : ""
            }`}
          >
            {/* The pinned departments drop down under the entry, each with its own pinned views. */}
            {compact ? (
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
            compact ? "items-center" : "w-full"
          }`}
        >
          <OrganizationSwitcher
            id="sidebar-organization-switcher"
            organizations={memberships.map((m) => ({
              id: m.organizationId,
              name: m.organization.name,
              role: tRoles(m.role),
            }))}
            value={activeOrganizationId}
            onChange={handleOrganizationChange}
            collapsed={compact}
            onCollapsedClick={toggleCollapsed}
          />
          <UserMenu
            id="sidebar-user-menu"
            name={user?.name ?? PLACEHOLDER_USER.name}
            email={user?.email ?? PLACEHOLDER_USER.email}
            avatarColor={user?.avatarColor}
            profileHref="/dashboard/profile"
            onLogout={handleLogout}
            collapsed={compact}
            loggingOut={loggingOut}
          />
        </div>
      </aside>
    </div>
  )
}
