"use client"

import { useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useSession } from "@/app/_providers/session-provider"
import { ORGANIZATION_TABS } from "./_tabs/tab-items"

const OrganizationLayout = ({
  children,
}: LayoutProps<"/dashboard/organization">) => {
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
    <div className="flex flex-1 flex-col bg-zinc-50 font-sans dark:bg-black">
      <header className="border-b border-black/8 px-8 pt-4 dark:border-white/[.145]">
        <h1 className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
          Organization
        </h1>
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
      </header>

      <main className="flex-1 p-8">{children}</main>
    </div>
  )
}

export default OrganizationLayout
