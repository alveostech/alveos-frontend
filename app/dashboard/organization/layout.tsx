"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ArrowUpRight, Globe, History } from "lucide-react"
import { useTranslations } from "next-intl"
import { useSession } from "@/app/_providers/session-provider"
import { ORGANIZATION_SPACE_PARAM } from "@/app/_lib/knowledge/spaces"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { ORGANIZATION_TABS } from "./_tabs/tab-items"
import { OrganizationSummaryProvider } from "./_summary/summary-context"
import { useSummaryCounts } from "./_summary/use-summary-counts"

const OrganizationLayout = ({
  children,
}: LayoutProps<"/dashboard/organization">) => {
  const t = useTranslations("organization")
  const tRoles = useTranslations("organization.roles")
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

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)
  const activeTab = ORGANIZATION_TABS.find((tab) => isActive(tab.href))
  const organizationName = activeMembership?.organization.name ?? ""

  return (
    <DashboardPage
      title={
        <span className="flex items-center gap-2.5">
          <Avatar name={organizationName} size="lg" decorative />
          {organizationName}
        </span>
      }
      breadcrumbItems={activeTab && [
        { href: ORGANIZATION_TABS[0].href, label: t("title") },
        { href: activeTab.href, label: t(`tabs.${activeTab.labelKey}`) },
      ]}
      headerActions={activeTab?.labelKey === "roles" ? (
        // no role history in the API yet
        <Button variant="secondary" size="sm" icon={History} disabled title={tRoles("history.comingSoon")}>
          {tRoles("history.label")}
        </Button>
      ) : (
        <Link
          href={`/dashboard/knowledge-base?space=${ORGANIZATION_SPACE_PARAM}`}
          title={t("contextLink.hint")}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-black/8 bg-white px-3 text-sm font-medium text-black hover:bg-black/5 dark:border-white/[.145] dark:bg-black dark:text-zinc-50 dark:hover:bg-white/10"
        >
          <Globe size={16} aria-hidden="true" />
          {t("contextLink.label")}
          <ArrowUpRight size={14} className="text-zinc-400" aria-hidden="true" />
        </Link>
      )}
      headerBottom={
        <nav className="mt-4 -mb-px flex gap-1">
          {ORGANIZATION_TABS.map((tab) => {
            const active = tab === activeTab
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
