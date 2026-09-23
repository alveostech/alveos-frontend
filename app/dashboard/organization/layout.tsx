"use client"

import { useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useSession } from "@/app/_providers/session-provider"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { ORGANIZATION_TABS } from "./_tabs/tab-items"

const OrganizationLayout = ({
  children,
}: LayoutProps<"/dashboard/organization">) => {
  const t = useTranslations("organization")
  const { loading, memberships, activeOrganizationId } = useSession()
  const router = useRouter()
  const pathname = usePathname()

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
  if (loading || denied) {
    return null
  }

  return (
    <DashboardPage
      title={t("title")}
      headerBottom={
        <nav className="mt-4 -mb-px flex gap-1">
          {ORGANIZATION_TABS.map((tab) => {
            const active =
              pathname === tab.href || pathname.startsWith(`${tab.href}/`)
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`border-b-2 px-3 py-2 text-sm ${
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
      {children}
    </DashboardPage>
  )
}

export default OrganizationLayout
