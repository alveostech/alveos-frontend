"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ArrowUpRight, Globe, History } from "lucide-react"
import { useTranslations } from "next-intl"
import { useSession } from "@/app/_providers/session-provider"
import { ORGANIZATION_SPACE_PARAM } from "@/app/_lib/knowledge/spaces"
import { Button } from "@/app/_components/button/Button"
import { Chip } from "@/app/_components/chip/Chip"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { PageTabs } from "@/app/_components/page-tabs/PageTabs"
import { ORGANIZATION_TABS } from "./_tabs/tab-items"
import { SUBSCRIPTION } from "./billing/billing-data"
import { OrganizationSummaryProvider } from "./_summary/summary-context"
import { useSummaryCounts } from "./_summary/use-summary-counts"

const OrganizationLayout = ({
  children,
}: LayoutProps<"/dashboard/organization">) => {
  const t = useTranslations("organization")
  const tRoles = useTranslations("organization.roles")
  const tBilling = useTranslations("billing")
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
      // The header's px-6 plus 8px: on the left edge of the page content (main's p-8).
      title={<span className="pl-2">{organizationName}</span>}
      titleAside={
        <Link
          href="/dashboard/organization/billing"
          className="inline-flex rounded transition-opacity duration-150 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black dark:focus-visible:outline-zinc-50"
        >
          <Chip tone="accent">
            {t("activePlan", { plan: tBilling(`plans.names.${SUBSCRIPTION.planId}`) })}
          </Chip>
        </Link>
      }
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
          <ArrowUpRight size={14} className="text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
        </Link>
      )}
      headerBottom={
        <PageTabs
          variant="browser"
          className="ml-2" // On the content's left edge, like the title.
          label={t("tabsLabel")}
          items={ORGANIZATION_TABS.map((tab) => ({
            href: tab.href,
            label: t(`tabs.${tab.labelKey}`),
            icon: tab.icon,
          }))}
        />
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
