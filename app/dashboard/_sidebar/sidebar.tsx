"use client"

import { useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Folders, Users, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { getVisibleNavItems } from "./nav-items"
import { SIDEBAR_CARD, SIDEBAR_FOCUS_RING, sidebarEntryColors } from "./sidebar-classes"
import { ALVY_HREF, SidebarAlvy } from "./SidebarAlvy"
import { SidebarHoverLabel } from "./SidebarHoverLabel"
import { SidebarIssuesFlyout, SidebarIssuesTree } from "./SidebarIssuesTree"
import { SidebarToggleIcon } from "./SidebarToggleIcon"
import { ALL_ISSUES_HREF, usePinnedSidebarItems } from "./use-pinned-sidebar-items"
import { useSidebarCollapsed } from "./use-sidebar-collapsed"
import { useSidebarIssuesOpen } from "./use-sidebar-issues-open"
import { useMyDepartments, useReachableDepartments } from "@/app/_hooks/use-my-departments"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Logo, LogoMark } from "@/app/_components/logo/Logo"
import { UserMenu } from "@/app/_components/user-menu/UserMenu"

// Shown until the session resolves, or when it carries no user data.
const PLACEHOLDER_USER = {
  name: "Jane Cooper",
  email: "jane.cooper@alveos.io",
}

const SidebarLink = ({
  href,
  label,
  icon: Icon,
  pathname,
  collapsed,
  exact = false,
  tooltip = true,
  dot = false,
}: {
  href: string
  label: string
  icon: LucideIcon
  pathname: string
  collapsed: boolean
  /** Active only on `href` itself, not on the pages below it. */
  exact?: boolean
  /** Off where something else shows its name on hover. */
  tooltip?: boolean
  /** A yellow dot on the icon: something here waits for the user. */
  dot?: boolean
}) => {
  const active = pathname === href || (!exact && pathname.startsWith(`${href}/`))

  const link = (
    <Link
      href={href}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? "page" : undefined}
      className={`relative flex shrink-0 items-center rounded-xl text-sm ${SIDEBAR_FOCUS_RING} ${
        collapsed ? "size-10 justify-center" : "h-10 gap-2 px-2.5"
      } ${sidebarEntryColors(active)}`}
    >
      <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.8} />
      {!collapsed && <span className="truncate">{label}</span>}
      {dot && <span aria-hidden className="absolute top-[7px] right-[7px] size-2 rounded-full bg-sidebar-accent ring-2 ring-sidebar-card" />}
    </Link>
  )

  return collapsed && tooltip ? <SidebarHoverLabel label={label}>{link}</SidebarHoverLabel> : link
}

/** A labelled group of entries. Icons alone have no room for the label. */
const SidebarSection = ({ label, compact, children }: { label: string, compact: boolean, children: ReactNode }) => (
  <nav aria-label={label} className={`flex flex-col gap-1 ${compact ? "mt-2.5 items-center border-t border-sidebar-divider pt-2.5" : ""}`}>
    {!compact && (
      <p aria-hidden className="px-[11px] pt-[18px] pb-1.5 text-[11px] tracking-[.08em] text-sidebar-label uppercase">
        {label}
      </p>
    )}
    {children}
  </nav>
)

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
  const tIssues = useTranslations("issues.tabs")
  const tRoles = useTranslations("common.roles")
  const myDepartments = useMyDepartments()
  const { pins, openIssues, allIssuesActive } = usePinnedSidebarItems(useReachableDepartments() ?? [])
  const { collapsed: preferredCollapsed, toggleCollapsed } = useSidebarCollapsed()
  const { open: issuesOpen, toggleOpen: toggleIssuesOpen } = useSidebarIssuesOpen()
  const toggleRef = useRef<HTMLButtonElement>(null)
  const pathname = usePathname()
  // Alvy's page starts with the sidebar closed, whatever the preference, and only opens on request.
  const [openedOnAlvy, setOpenedOnAlvy] = useState(false)
  const onAlvy = pathname === ALVY_HREF
  const collapsed = onAlvy ? !openedOnAlvy : preferredCollapsed
  const router = useRouter()
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const [loggingOut, setLoggingOut] = useState(false)

  if (loading) {
    return (
      <div data-collapsed={collapsed} className="sidebar relative z-30 shrink-0">
        <aside className={`${SIDEBAR_CARD} gap-2 px-[15px] py-4`}>
          {showLoadingSkeleton && <Skeleton className="h-8" count={4} />}
        </aside>
      </div>
    )
  }

  const activeMembership = memberships.find(
    (m) => m.organizationId === activeOrganizationId,
  )
  const isOrganizationAdmin = activeMembership?.role === "ADMIN"

  const items = getVisibleNavItems(user?.role, activeMembership?.role)
  const adminItems = items.filter((item) => item.section === "admin")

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

  // Opening and closing swap one toggle for the other: keyboard users stay on it.
  const handleToggle = () => {
    if (!onAlvy) {
      toggleCollapsed()
    } else {
      // Opening has to clear a closed preference too: its pre-hydration rule would keep the sidebar narrow.
      if (collapsed && preferredCollapsed) {
        toggleCollapsed()
      }
      setOpenedOnAlvy(collapsed)
    }
    requestAnimationFrame(() => toggleRef.current?.focus())
  }

  const navLink = (item: (typeof items)[number], { tooltip = true, dot = false } = {}) => (
    <SidebarLink
      key={item.href}
      href={item.href}
      label={tNav(item.labelKey)}
      icon={item.icon}
      pathname={pathname}
      collapsed={collapsed}
      exact={item.href === "/dashboard"}
      tooltip={tooltip}
      dot={dot}
    />
  )

  const allIssues = {
    label: tIssues("all"),
    href: ALL_ISSUES_HREF,
    active: allIssuesActive,
    count: openIssues,
  }

  // Above the page, for the user menu's panels.
  return (
    <div data-collapsed={collapsed} className="sidebar relative z-30 shrink-0">
      {/* Sideways, 15px of padding plus the card's border: everything sits 16px from its edge, and the icons
          don't move between open and closed, each centred 37px from the edge. */}
      <aside className={`${SIDEBAR_CARD} py-4`}>
        {collapsed ? (
          <div className="flex shrink-0 justify-center px-[15px]">
            {/* Closed, the logo is what opens it: hovering or focusing it shows so. */}
            <SidebarHoverLabel label={t("openSidebar")}>
              <button
                ref={toggleRef}
                type="button"
                onClick={handleToggle}
                aria-label={t("openSidebar")}
                className={`group/logo flex size-10 cursor-pointer items-center justify-center rounded-xl text-sidebar-user-name hover:bg-sidebar-active ${SIDEBAR_FOCUS_RING}`}
              >
                <LogoMark className="size-7 group-hover/logo:hidden group-focus-visible/logo:hidden" />
                <SidebarToggleIcon className="hidden size-[18px] group-hover/logo:block group-focus-visible/logo:block" />
              </button>
            </SidebarHoverLabel>
          </div>
        ) : (
          // Clipped: while the sidebar widens, the logo and the button don't spill over the page.
          <div className="flex h-10 shrink-0 items-center justify-between gap-2 overflow-hidden pr-[15px] pl-[22px]">
            <Logo href="/dashboard" />
            <button
              ref={toggleRef}
              type="button"
              onClick={handleToggle}
              aria-label={t("closeSidebar")}
              title={t("closeSidebar")}
              className={`flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-sidebar-text hover:bg-sidebar-hover ${SIDEBAR_FOCUS_RING}`}
            >
              <SidebarToggleIcon className="size-[18px]" />
            </button>
          </div>
        )}

        {/* Whoever can reach the issues can reach Alvy. */}
        {items.some((item) => item.labelKey === "issues") && (
          <div className={`mt-3 flex shrink-0 px-[15px] ${collapsed ? "justify-center" : ""}`}>
            <SidebarAlvy collapsed={collapsed} />
          </div>
        )}

        {/* Scrolls on its own, so a long list of pins leaves the logo and the user in place.
            The vertical padding leaves room for the current entry's glow, which scrolling would clip. */}
        <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-[15px] py-3 [scrollbar-color:var(--color-sidebar-scrollbar)_transparent] [scrollbar-width:thin]">
          <nav aria-label={t("mainNavigation")} className={`flex flex-col gap-1 ${collapsed ? "items-center" : ""}`}>
            {items
              .filter((item) => item.section !== "admin")
              .map((item) => {
                if (item.labelKey !== "issues") {
                  return navLink(item)
                }
                // A collapsed sidebar has no room for the tree: it opens beside the entry.
                return collapsed ? (
                  <SidebarIssuesFlyout
                    key={item.href}
                    name={tNav(item.labelKey)}
                    link={navLink(item, { tooltip: false, dot: Boolean(openIssues) })}
                    allIssues={allIssues}
                    pins={pins}
                  />
                ) : (
                  <SidebarIssuesTree
                    key={item.href}
                    name={tNav(item.labelKey)}
                    open={issuesOpen}
                    onToggle={toggleIssuesOpen}
                    allIssues={allIssues}
                    pins={pins}
                  />
                )
              })}
          </nav>

          <SidebarSection label={t("workspace")} compact={collapsed}>
            <SidebarLink
              href="/dashboard/projects"
              label={t("projects")}
              icon={Folders}
              pathname={pathname}
              collapsed={collapsed}
            />
            {/* Org admins see every department; the rest, those they belong to. */}
            {(isOrganizationAdmin || myDepartments.length > 0) && (
              <SidebarLink
                href="/dashboard/departments"
                label={t("yourDepartments")}
                icon={Users}
                pathname={pathname}
                collapsed={collapsed}
              />
            )}
          </SidebarSection>

          {adminItems.length > 0 && (
            <SidebarSection label={t("admin")} compact={collapsed}>
              {adminItems.map((item) => navLink(item))}
            </SidebarSection>
          )}
        </div>

        <div
          className={`mx-[15px] mt-auto flex shrink-0 flex-col gap-1 border-t border-sidebar-divider pt-2.5 ${
            collapsed ? "items-center" : ""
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
            // A shortcut for us while developing: production users have no way to switch here.
            devOrganizations={
              process.env.NODE_ENV === "production"
                ? undefined
                : memberships.map((m) => ({
                    id: m.organizationId,
                    name: m.organization.name,
                    role: tRoles(m.role),
                  }))
            }
            activeOrganizationId={activeOrganizationId}
            onOrganizationChange={handleOrganizationChange}
          />
        </div>
      </aside>
    </div>
  )
}
