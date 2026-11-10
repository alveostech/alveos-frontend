import { Bot, Building2, CircleDollarSign, LayoutDashboard, ScrollText, ShieldCheck, Users, type LucideIcon } from "lucide-react"
import type { Messages } from "next-intl"

export type StaffTab = {
  labelKey: keyof Messages["staff"]["tabs"]
  icon: LucideIcon
  href: string
}

// The first tab is where /dashboard/staff opens.
export const STAFF_TABS: StaffTab[] = [
  { labelKey: "overview", icon: LayoutDashboard, href: "/dashboard/staff/overview" },
  { labelKey: "organizations", icon: Building2, href: "/dashboard/staff/organizations" },
  { labelKey: "users", icon: Users, href: "/dashboard/staff/users" },
  { labelKey: "team", icon: ShieldCheck, href: "/dashboard/staff/team" },
  { labelKey: "prompts", icon: Bot, href: "/dashboard/staff/prompts" },
  { labelKey: "prices", icon: CircleDollarSign, href: "/dashboard/staff/prices" },
  { labelKey: "audit", icon: ScrollText, href: "/dashboard/staff/audit" },
]
