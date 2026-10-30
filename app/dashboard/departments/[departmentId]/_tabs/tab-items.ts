import type { Messages } from "next-intl"

export type DepartmentTab = {
  labelKey: keyof Messages["department"]["tabs"]
  href: string
}

export const getDepartmentTabs = (departmentId: number): DepartmentTab[] => [
  { labelKey: "overview", href: `/dashboard/departments/${departmentId}` },
  { labelKey: "issues", href: `/dashboard/departments/${departmentId}/issues` },
  { labelKey: "members", href: `/dashboard/departments/${departmentId}/members` },
  { labelKey: "knowledge", href: `/dashboard/departments/${departmentId}/knowledge` },
  { labelKey: "publicPage", href: `/dashboard/departments/${departmentId}/public-page` },
  { labelKey: "settings", href: `/dashboard/departments/${departmentId}/settings` },
]
