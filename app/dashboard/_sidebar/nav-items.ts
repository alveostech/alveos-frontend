import {
  LayoutDashboard,
  Building2,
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

// Mock items — replace with real destinations once the corresponding pages exist.
export const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  {
    label: "Organization",
    href: "/dashboard/organization",
    icon: Building2,
    allowedOrgRoles: ["ADMIN"],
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
