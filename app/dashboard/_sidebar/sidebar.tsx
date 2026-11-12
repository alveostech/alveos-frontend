"use client"

import { useRef, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ChevronsLeft, ChevronsRight, Folders, Users, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { NEW_ORGANIZATION_HREF, useSession } from "@/app/_providers/session-provider"
import { useLogout } from "@/app/_hooks/use-logout"
import { getVisibleNavItems } from "./nav-items"
import { EDGE_TOGGLE } from "@/app/_lib/entry-colors"
import { SIDEBAR_CARD, SIDEBAR_FOCUS_RING, sidebarEntryColors } from "./sidebar-classes"
import { ALVY_HREF } from "./alvyHref"
import { SidebarAlvy } from "./SidebarAlvy"
import { SidebarHoverLabel } from "./SidebarHoverLabel"
import { SidebarIssuesFlyout, SidebarIssuesTree } from "./SidebarIssuesTree"
import { SidebarCalendar } from "./SidebarCalendar"
import { SidebarNotifications } from "./SidebarNotifications"
import { SidebarOnboarding } from "./SidebarOnboarding"
import { ALL_ISSUES_HREF, usePinnedSidebarItems } from "./use-pinned-sidebar-items"
import { useSidebarCollapsed } from "./use-sidebar-collapsed"
import { useSidebarIssuesOpen } from "./use-sidebar-issues-open"
import { useMyDepartments, useReachableDepartments } from "@/app/_hooks/use-my-departments"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Logo } from "@/app/_components/logo/Logo"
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
}) => {
  const active = pathname === href || (!exact && pathname.startsWith(`${href}/`))

  const link = (
    <Link
      href={href}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? "page" : undefined}
      className={`relative flex shrink-0 items-center rounded-xl text-sm ${SIDEBAR_FOCUS_RING} ${
        collapsed ? "size-9 justify-center" : "h-9 gap-2 px-2.5"
      } ${sidebarEntryColors(active)}`}
    >
      <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.8} />
      {!collapsed && <span className="sidebar-reveal truncate">{label}</span>}
    </Link>
  )

  return collapsed && tooltip ? <SidebarHoverLabel label={label}>{link}</SidebarHoverLabel> : link
}

/** A labelled group of entries. Icons alone have no room for the label. */
const SidebarSection = ({ label, compact, children }: { label: string, compact: boolean, children: ReactNode }) => (
  <nav aria-label={label} className={`flex flex-col gap-0.5 ${compact ? "mt-0.5 items-center" : ""}`}>
    {!compact && (
      <p aria-hidden className="sidebar-reveal px-[11px] pt-[18px] pb-1.5 text-xs text-sidebar-label">
        {label}
      </p>
    )}
    {children}
  </nav>
)

// Corners, right edge and the line fade together: 200ms, a strong ease-out, instant under reduced motion.
const JOIN_TRANSITION =
  "transition-[border-radius,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none lg:after:pointer-events-none lg:after:absolute lg:after:inset-y-5 lg:after:-right-px lg:after:w-px lg:after:bg-sidebar-card-border lg:after:opacity-0 lg:after:transition-opacity lg:after:duration-200 lg:after:ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:after:transition-none"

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
  // On Alvy's page the sidebar and the history panel are one card (Alvy's page reaches under the gap between them):
  // the right corners square off and a line, short of the top and bottom edges, parts the two. Both ease in and
  // out with the page, so leaving or reaching Alvy doesn't snap. The line is always there, faded out elsewhere.
  const joined = `${JOIN_TRANSITION} ${pathname === ALVY_HREF ? "lg:rounded-r-none lg:border-r-transparent lg:after:opacity-100" : ""}`
  // Only the toggle opens or closes the sidebar: no page or link does.
  const collapsed = preferredCollapsed
  const router = useRouter()
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const { logout: handleLogout, loggingOut } = useLogout()

  if (loading) {
    return (
      <div data-collapsed={collapsed} className="sidebar relative z-30 shrink-0">
        <aside data-sidebar-card className={`${SIDEBAR_CARD} ${joined} gap-2 px-[15px] py-4`}>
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

  // Keyboard users stay on the toggle.
  const handleToggle = () => {
    toggleCollapsed()
    requestAnimationFrame(() => toggleRef.current?.focus())
  }

  const navLink = (item: (typeof items)[number], tooltip = true) => (
    <SidebarLink
      key={item.href}
      href={item.href}
      label={tNav(item.labelKey)}
      icon={item.icon}
      pathname={pathname}
      collapsed={collapsed}
      tooltip={tooltip}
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
      {/* `data-sidebar-card`: in light, globals.css lifts it off the cream with a shadow instead of its border. */}
      <aside data-sidebar-card className={`${SIDEBAR_CARD} ${joined} py-4`}>
        {/* Round, astride the card's right edge, level with the logo: the same button open and closed,
            so it keeps focus across the toggle. */}
        <button
          ref={toggleRef}
          type="button"
          onClick={handleToggle}
          aria-label={collapsed ? t("openSidebar") : t("closeSidebar")}
          title={collapsed ? t("openSidebar") : t("closeSidebar")}
          className={EDGE_TOGGLE}
        >
          {collapsed ? <ChevronsRight aria-hidden className="size-4" /> : <ChevronsLeft aria-hidden className="size-4" />}
        </button>

        {collapsed ? (
          <div className="flex h-10 shrink-0 items-center justify-center px-[15px]">
            <Logo collapsed href="/dashboard" className="size-10 justify-center" />
          </div>
        ) : (
          // Clipped: while the sidebar widens, the logo doesn't spill over the page.
          <div className="sidebar-reveal flex h-10 shrink-0 items-center overflow-hidden pr-[15px] pl-[22px]">
            <Logo href="/dashboard" />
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
        <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-[15px] py-3">
          <nav aria-label={t("mainNavigation")} className={`flex flex-col gap-0.5 ${collapsed ? "items-center" : ""}`}>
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
                    link={navLink(item, false)}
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

          {/* Projects and departments live in an organization: nothing to show to someone in none (e.g. staff). */}
          {activeMembership && (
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
          )}

          {adminItems.length > 0 && (
            <SidebarSection label={t("admin")} compact={collapsed}>
              {adminItems.map((item) => navLink(item))}
            </SidebarSection>
          )}
        </div>

        <div
          className={`mx-[15px] mt-auto flex shrink-0 flex-col gap-1 pt-2.5 ${
            collapsed ? "items-center" : ""
          }`}
        >
          {/* Only an admin can do the setup's steps. */}
          {isOrganizationAdmin && <SidebarOnboarding organizationId={activeOrganizationId} collapsed={collapsed} />}
          <SidebarNotifications collapsed={collapsed} />
          <SidebarCalendar collapsed={collapsed} />
          <UserMenu
            id="sidebar-user-menu"
            name={user?.name ?? PLACEHOLDER_USER.name}
            email={user?.email ?? PLACEHOLDER_USER.email}
            avatarColor={user?.avatarColor}
            profileHref="/dashboard/profile"
            onLogout={handleLogout}
            collapsed={collapsed}
            loggingOut={loggingOut}
            organizations={memberships.map((m) => ({
              id: m.organizationId,
              name: m.organization.name,
              role: tRoles(m.role),
            }))}
            newOrganizationHref={NEW_ORGANIZATION_HREF}
            activeOrganizationId={activeOrganizationId}
            onOrganizationChange={handleOrganizationChange}
          />
        </div>
      </aside>
    </div>
  )
}
