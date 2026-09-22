import {
  House,
  CircleDot,
  Building2,
  BookOpen,
  ChartLine,
  Puzzle,
  Settings,
  CreditCard,
  Wrench,
  type LucideIcon,
} from "lucide-react"
import type { GlobalRole, OrgRole } from "@/app/_types/session"

export type NavItem = {
  label: string
  href: string
  icon: LucideIcon
  allowedGlobalRoles?: GlobalRole[]
  allowedOrgRoles?: OrgRole[]
}

// Entries with no `allowed*Roles` are visible to everyone. The member-facing
// product surface (Issues, Knowledge base, Insights, Plugins) is scoped to
// ["MEMBER"] on purpose: an admin reaches it through the Admin/Member toggle in
// the sidebar, not by having every member entry duplicated in their own nav.
// The last three are still mock destinations — the pages don't exist yet.
export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/dashboard", icon: House },
  {
    label: "Issues",
    href: "/dashboard/issues",
    icon: CircleDot,
    allowedOrgRoles: ["MEMBER"],
  },
  {
    label: "Organization",
    href: "/dashboard/organization",
    icon: Building2,
    allowedOrgRoles: ["ADMIN"],
  },
  {
    label: "Knowledge base",
    href: "/dashboard/knowledge-base",
    icon: BookOpen,
    allowedOrgRoles: ["MEMBER"],
  },
  {
    label: "Insights",
    href: "/dashboard/insights",
    icon: ChartLine,
    allowedOrgRoles: ["MEMBER"],
  },
  {
    label: "Plugins",
    href: "/dashboard/plugins",
    icon: Puzzle,
    allowedOrgRoles: ["MEMBER"],
  },
  {
    label: "Organization settings",
    href: "/dashboard/settings",
    icon: Settings,
    allowedOrgRoles: ["ADMIN"],
  },
  {
    label: "Billing",
    href: "/dashboard/billing",
    icon: CreditCard,
    allowedOrgRoles: ["ADMIN"],
  },
  {
    label: "Staff tools",
    href: "/dashboard/staff",
    icon: Wrench,
    allowedGlobalRoles: ["STAFF"],
  },
]

export const getVisibleNavItems = (
  globalRole: GlobalRole | undefined,
  orgRole: OrgRole | undefined,
): NavItem[] => {
  return NAV_ITEMS.filter((item) => {
    if (
      item.allowedGlobalRoles &&
      !item.allowedGlobalRoles.includes(globalRole as GlobalRole)
    ) {
      return false
    }
    if (
      item.allowedOrgRoles &&
      !item.allowedOrgRoles.includes(orgRole as OrgRole)
    ) {
      return false
    }
    return true
  })
}
