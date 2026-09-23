import {
  LayoutDashboard,
  Building2,
  Settings,
  CreditCard,
  Wrench,
  CircleAlert,
  BookOpen,
  ChartLine,
  Puzzle,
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

// Mock items — replace with real destinations once the corresponding pages exist.
export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  {
    label: "Issues",
    href: "/dashboard/issues",
    icon: CircleAlert,
    allowedOrgRoles: ["ADMIN", "MEMBER"],
  },
  {
    label: "Knowledge base",
    href: "/dashboard/knowledge-base",
    icon: BookOpen,
    allowedOrgRoles: ["ADMIN", "MEMBER"],
  },
  {
    label: "Insights",
    href: "/dashboard/insights",
    icon: ChartLine,
    allowedOrgRoles: ["ADMIN", "MEMBER"],
  },
  {
    label: "Plugins",
    href: "/dashboard/plugins",
    icon: Puzzle,
    allowedOrgRoles: ["ADMIN", "MEMBER"],
  },
  {
    label: "Organisation",
    href: "/dashboard/organization",
    icon: Building2,
    allowedOrgRoles: ["ADMIN"],
  },
  {
    label: "Organisation settings",
    href: "/dashboard/organization/settings",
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

// Pinned to the bottom of the sidebar, just above the user menu.
export const BOTTOM_NAV_ITEMS: NavItem[] = [
  { label: "Alveos settings", href: "/dashboard/settings", icon: Settings },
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
