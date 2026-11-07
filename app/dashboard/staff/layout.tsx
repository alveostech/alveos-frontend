"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useSession } from "@/app/_providers/session-provider"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { PageTabs } from "@/app/_components/page-tabs/PageTabs"
import { STAFF_TABS } from "./_tabs/tab-items"

/** The staff dashboard: Alveos staff only, across every organization (the API refuses everyone else too). */
const StaffLayout = ({ children }: LayoutProps<"/dashboard/staff">) => {
  const t = useTranslations("staff")
  const { loading, user } = useSession()
  const router = useRouter()
  const denied = !loading && user?.role !== "STAFF"

  useEffect(() => {
    if (denied) {
      router.replace("/dashboard")
    }
  }, [denied, router])

  // render nothing while the role check is pending or failed, rather than flashing the tabs first
  if (loading || denied) {
    return null
  }

  return (
    <DashboardPage
      // The header's px-6 plus 8px: on the left edge of the page content (main's p-8).
      title={<span className="pl-2">{t("title")}</span>}
      headerBottom={
        <PageTabs
          variant="browser"
          className="ml-2"
          label={t("tabsLabel")}
          items={STAFF_TABS.map((tab) => ({ href: tab.href, label: t(`tabs.${tab.labelKey}`), icon: tab.icon }))}
        />
      }
    >
      {children}
    </DashboardPage>
  )
}

export default StaffLayout
