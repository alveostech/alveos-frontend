"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ArrowUpRight, Globe } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { useSession } from "@/app/_providers/session-provider"
import { ORGANIZATION_SPACE_PARAM } from "@/app/_lib/knowledge/spaces"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { ORGANIZATION_TABS, type OrganizationTab } from "./_tabs/tab-items"
import { OrganizationSummaryProvider } from "./_summary/summary-context"
import { useSummaryCounts } from "./_summary/use-summary-counts"

const OrganizationLayout = ({
  children,
}: LayoutProps<"/dashboard/organization">) => {
  const t = useTranslations("organization")
  const format = useFormatter()
  const { loading, memberships, activeOrganizationId } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const [summaryKey, setSummaryKey] = useState(0)
  const summary = useSummaryCounts(activeOrganizationId, summaryKey)

  const activeMembership = memberships.find(
    (m) => m.organizationId === activeOrganizationId,
  )
  const isOrgAdmin = activeMembership?.role === "ADMIN"
  const denied = !loading && !isOrgAdmin

  useEffect(() => {
    if (denied) {
      router.replace("/dashboard")
    }
  }, [denied, router])

  // Admin-only section: render nothing while the role check is pending or
  // failed, rather than flashing the tabs/content before the redirect fires.
  if (loading || denied || activeOrganizationId === null) {
    return null
  }

  // Each tab shows the count of what it lists; no count until the summary has loaded.
  const tabCounts: Partial<Record<OrganizationTab["labelKey"], number>> = summary
    ? { users: summary.users, departments: summary.departments }
    : {}

  return (
    <DashboardPage
      title={t("title")}
      headerActions={
        <Link
          href={`/dashboard/knowledge-base?space=${ORGANIZATION_SPACE_PARAM}`}
          title={t("contextLink.hint")}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-black/8 bg-white px-3 text-sm font-medium text-black hover:bg-black/5 dark:border-white/[.145] dark:bg-black dark:text-zinc-50 dark:hover:bg-white/10"
        >
          <Globe size={16} aria-hidden="true" />
          {t("contextLink.label")}
          <ArrowUpRight size={14} className="text-zinc-400" aria-hidden="true" />
        </Link>
      }
      headerBottom={
        <nav className="mt-4 -mb-px flex gap-1">
          {ORGANIZATION_TABS.map((tab) => {
            const active =
              pathname === tab.href || pathname.startsWith(`${tab.href}/`)
            const count = tabCounts[tab.labelKey]
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 border-b-2 px-3 py-2 text-sm ${
                  active
                    ? "border-black font-medium text-black dark:border-white dark:text-zinc-50"
                    : "border-transparent text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
                }`}
              >
                {t(`tabs.${tab.labelKey}`)}
                {count !== undefined && (
                  <span className="font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400">
                    {format.number(count)}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>
      }
    >
      <OrganizationSummaryProvider
        value={{ summary, refreshSummary: () => setSummaryKey((key) => key + 1) }}
      >
        {children}
      </OrganizationSummaryProvider>
    </DashboardPage>
  )
}

export default OrganizationLayout
