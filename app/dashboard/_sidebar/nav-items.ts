import {
  House,
  Building2,
  Wrench,
  CircleAlert,
  BookOpen,
  ChartLine,
  Puzzle,
  type LucideIcon,
} from "lucide-react"
import type { Messages } from "next-intl"
import type { GlobalRole, OrgRole } from "@/app/_types/session"

export type NavItem = {
  labelKey: keyof Messages["sidebar"]["nav"]
  href: string
  icon: LucideIcon
  allowedGlobalRoles?: GlobalRole[]
  allowedOrgRoles?: OrgRole[]
  /** Listed under the sidebar's "Admin" label rather than at its top. */
  section?: "admin"
}

// Mock items — replace with real destinations once the corresponding pages exist.
export const NAV_ITEMS: NavItem[] = [
  { labelKey: "home", href: "/dashboard", icon: House },
  {
    labelKey: "issues",
    href: "/dashboard/issues",
    icon: CircleAlert,
    allowedOrgRoles: ["ADMIN", "MEMBER"],
  },
  {
    labelKey: "knowledgeBase",
    href: "/dashboard/knowledge-base",
    icon: BookOpen,
    allowedOrgRoles: ["ADMIN", "MEMBER"],
  },
  {
    labelKey: "insights",
    href: "/dashboard/insights",
    icon: ChartLine,
    allowedOrgRoles: ["ADMIN", "MEMBER"],
  },
  {
    labelKey: "plugins",
    href: "/dashboard/plugins",
    icon: Puzzle,
    allowedOrgRoles: ["ADMIN", "MEMBER"],
  },
  {
    labelKey: "organization",
    href: "/dashboard/organization",
    icon: Building2,
    allowedOrgRoles: ["ADMIN"],
    section: "admin",
  },
  {
    labelKey: "staffTools",
    href: "/dashboard/staff",
    icon: Wrench,
    allowedGlobalRoles: ["STAFF"],
    section: "admin",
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
