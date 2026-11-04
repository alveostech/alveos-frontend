import { Building2, CreditCard, FolderKanban, LayoutGrid, Settings, Shield, Users, type LucideIcon } from "lucide-react"
import type { Messages } from "next-intl"

export type OrganizationTab = {
  labelKey: keyof Messages["organization"]["tabs"]
  icon: LucideIcon
  href: string
}

export const ORGANIZATION_TABS: OrganizationTab[] = [
  { labelKey: "overview", icon: LayoutGrid, href: "/dashboard/organization/overview" },
  { labelKey: "billing", icon: CreditCard, href: "/dashboard/organization/billing" },
  { labelKey: "departments", icon: Building2, href: "/dashboard/organization/departments" },
  { labelKey: "projects", icon: FolderKanban, href: "/dashboard/organization/projects" },
  { labelKey: "users", icon: Users, href: "/dashboard/organization/users" },
  { labelKey: "roles", icon: Shield, href: "/dashboard/organization/roles" },
  { labelKey: "settings", icon: Settings, href: "/dashboard/organization/settings" },
]
