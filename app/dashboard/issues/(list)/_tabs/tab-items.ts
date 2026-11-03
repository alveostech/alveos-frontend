import { AtSign, Inbox, List, User, type LucideIcon } from "lucide-react"
import type { Messages } from "next-intl"

export type IssuesTab = {
  /** Stable view id, used to pin the view to the sidebar. */
  id: string
  labelKey: keyof Messages["issues"]["tabs"]
  icon: LucideIcon
  href: string
}

// The default views; custom saved views will join them here once they exist.
export const ISSUES_TABS: IssuesTab[] = [
  { id: "my-work", labelKey: "myWork", icon: User, href: "/dashboard/issues/my-work" },
  { id: "all", labelKey: "all", icon: List, href: "/dashboard/issues/all" },
  { id: "triage", labelKey: "triage", icon: Inbox, href: "/dashboard/issues/triage" },
  { id: "mentions", labelKey: "mentions", icon: AtSign, href: "/dashboard/issues/mentions" },
]
