import type { Messages } from "next-intl"

export type IssuesTab = {
  /** Stable view id, used to pin the view to the sidebar. */
  id: string
  labelKey: keyof Messages["issues"]["tabs"]
  href: string
}

// The default views; custom saved views will join them here once they exist.
export const ISSUES_TABS: IssuesTab[] = [
  { id: "my-work", labelKey: "myWork", href: "/dashboard/issues/my-work" },
  { id: "all", labelKey: "all", href: "/dashboard/issues/all" },
  { id: "triage", labelKey: "triage", href: "/dashboard/issues/triage" },
  { id: "mentions", labelKey: "mentions", href: "/dashboard/issues/mentions" },
]
