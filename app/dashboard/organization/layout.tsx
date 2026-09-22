"use client"

import { useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useSession } from "@/app/_providers/session-provider"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { ORGANIZATION_TABS } from "./_tabs/tab-items"

const OrganizationLayout = ({
  children,
}: LayoutProps<"/dashboard/organization">) => {
  const { loading, effectiveOrgRole } = useSession()
  const router = useRouter()
  const pathname = usePathname()

  // Deliberately the effective role, not the real one: an admin who turns on
  // "view as member" gets bounced out of this section exactly like a member
  // would be, which is the point of the preview.
  const isOrgAdmin = effectiveOrgRole === "ADMIN"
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
      title="Organization"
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
                {tab.label}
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
