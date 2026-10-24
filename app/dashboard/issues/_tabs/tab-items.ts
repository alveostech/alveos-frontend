import type { Messages } from "next-intl"

export type IssuesTab = {
  labelKey: keyof Messages["issues"]["tabs"]
  href: string
}

export const ISSUES_TABS: IssuesTab[] = [
  { labelKey: "myWork", href: "/dashboard/issues/my-work" },
  { labelKey: "all", href: "/dashboard/issues/all" },
  { labelKey: "triage", href: "/dashboard/issues/triage" },
  { labelKey: "mentions", href: "/dashboard/issues/mentions" },
]
