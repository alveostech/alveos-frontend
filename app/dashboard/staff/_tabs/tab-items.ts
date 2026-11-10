import { CircleDollarSign, ScrollText, ShieldCheck, type LucideIcon } from "lucide-react"
import type { Messages } from "next-intl"

export type StaffTab = {
  labelKey: keyof Messages["staff"]["tabs"]
  icon: LucideIcon
  href: string
}

// The first tab is where /dashboard/staff opens. Overview, organizations and users come in the next phases.
export const STAFF_TABS: StaffTab[] = [
  { labelKey: "team", icon: ShieldCheck, href: "/dashboard/staff/team" },
  { labelKey: "prices", icon: CircleDollarSign, href: "/dashboard/staff/prices" },
  { labelKey: "audit", icon: ScrollText, href: "/dashboard/staff/audit" },
]
