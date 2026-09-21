export type OrganizationTab = {
  label: string
  href: string
}

export const ORGANIZATION_TABS: OrganizationTab[] = [
  { label: "Users", href: "/dashboard/organization/users" },
  { label: "Departments", href: "/dashboard/organization/departments" },
]
