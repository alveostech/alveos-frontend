import type { Messages } from "next-intl"

export type OrganizationTab = {
  labelKey: keyof Messages["organization"]["tabs"]
  href: string
}

export const ORGANIZATION_TABS: OrganizationTab[] = [
  { labelKey: "departments", href: "/dashboard/organization/departments" },
  { labelKey: "projects", href: "/dashboard/organization/projects" },
  { labelKey: "users", href: "/dashboard/organization/users" },
  { labelKey: "roles", href: "/dashboard/organization/roles" },
  { labelKey: "settings", href: "/dashboard/organization/settings" },
]
