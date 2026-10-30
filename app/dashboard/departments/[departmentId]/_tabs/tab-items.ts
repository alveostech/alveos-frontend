import { CircleDot, LayoutGrid, Settings, Users, type LucideIcon } from "lucide-react"
import type { Messages } from "next-intl"

export type DepartmentTab = {
  labelKey: keyof Messages["department"]["tabs"]
  href: string
  icon: LucideIcon
}

export const getDepartmentTabs = (departmentId: number): DepartmentTab[] => [
  { labelKey: "overview", href: `/dashboard/departments/${departmentId}`, icon: LayoutGrid },
  { labelKey: "issues", href: `/dashboard/departments/${departmentId}/issues`, icon: CircleDot },
  { labelKey: "members", href: `/dashboard/departments/${departmentId}/members`, icon: Users },
  { labelKey: "settings", href: `/dashboard/departments/${departmentId}/settings`, icon: Settings },
]
