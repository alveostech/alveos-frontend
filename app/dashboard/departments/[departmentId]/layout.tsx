"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useDepartmentHealth } from "@/app/_lib/issues/use-department-health"
import { IssueFiltersProvider } from "@/app/_providers/issue-filters-provider"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { NewIssueButton } from "@/app/_components/new-issue-modal/NewIssueButton"
import type { DepartmentSchema } from "@/sdk/api"
import type { OrganizationMembership } from "@/app/_types/session"
import { DepartmentProvider } from "./department-context"
import { getDepartmentTabs } from "./_tabs/tab-items"

// Accessible to department admins and organization admins only. The
// underlying API also allows any department/organization member to read
// this data (for a future team-directory view), so admin access is
// enforced here rather than by narrowing that shared endpoint. Resolved
// directly from the current user's own session membership data — no need
// to fetch the department's member list just to answer this.
const isAuthorized = (
  department: DepartmentSchema,
  membership: OrganizationMembership | undefined,
): membership is OrganizationMembership => {
  if (!membership) {
    return false
  }
  if (membership.role === "ADMIN") {
    return true
  }
  return membership.departmentUsers.some(
    (departmentUser) =>
      departmentUser.departmentId === department.id && departmentUser.role === "ADMIN",
  )
}

const DepartmentLayout = ({
  children,
  params,
}: LayoutProps<"/dashboard/departments/[departmentId]">) => {
  const t = useTranslations("department")
  const tDepartments = useTranslations("departments")
  const format = useFormatter()
  const { departmentId } = use(params)
  const targetDepartmentId = Number(departmentId)
  const router = useRouter()
  const pathname = usePathname()
  const { loading: sessionLoading, memberships } = useSession()

  const [loadingDepartment, setLoadingDepartment] = useState(true)
  const [denied, setDenied] = useState(false)
  const [department, setDepartment] = useState<DepartmentSchema | null>(null)
  const [memberCount, setMemberCount] = useState<number | null>(null)
  const [memberCountKey, setMemberCountKey] = useState(0)

  const loading = loadingDepartment || sessionLoading
  const health = useDepartmentHealth(targetDepartmentId)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoadingDepartment(true)
        setDenied(false)
        return client.departments.getDepartment({
          handler: { targetDepartmentId },
        })
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setDenied(true)
          return
        }
        setDepartment(data)
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingDepartment(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [targetDepartmentId])

  // The Members tab's count: the list endpoint's total, from a one-row page.
  // A hint only — on failure the tab just shows no count.
  useEffect(() => {
    let cancelled = false

    void client.departments
      .listDepartmentUsers({ handler: { targetDepartmentId }, nItems: 1 })
      .then(({ status, data }) => {
        if (!cancelled) {
          setMemberCount(status === 200 ? data.pagination.totalItems : null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMemberCount(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [targetDepartmentId, memberCountKey])

  const membership = department
    ? memberships.find((m) => m.organizationId === department.organizationId)
    : undefined

  const authorized =
    !loading &&
    !denied &&
    department !== null &&
    isAuthorized(department, membership)

  useEffect(() => {
    if (!loading && (denied || !authorized)) {
      router.replace("/dashboard")
    }
  }, [loading, denied, authorized, router])

  if (loading) {
    return (
      <div className="flex flex-1 flex-col gap-2 bg-zinc-50 p-8 font-sans dark:bg-black">
        {showLoadingSkeleton && <Skeleton count={4} />}
      </div>
    )
  }

  if (!authorized || department === null || !membership) {
    return null
  }

  // Back to the departments list, which both org and department admins can open.
  const breadcrumbItems = [
    { href: "/dashboard/departments", label: tDepartments("title") },
    { href: `/dashboard/departments/${department.id}`, label: department.name },
  ]

  const tabs = getDepartmentTabs(department.id)
  // The issues board scrolls inside its columns, so that tab fills the viewport.
  const onIssuesTab = tabs.some((tab) => tab.labelKey === "issues" && tab.href === pathname)

  return (
    // Shares "+ Filter"'s filters between the Issues tab's filter bar and its "Save view".
    <IssueFiltersProvider>
      <DashboardPage
        title={department.name}
        breadcrumbLeadAsTitle
        hideTitle
        breadcrumbItems={breadcrumbItems}
        fillViewport={onIssuesTab}
        headerBottom={
          <div className="mt-4 -mb-px flex items-center gap-4">
            <nav className="flex min-w-0 gap-1 overflow-x-auto">
              {tabs.map((tab) => {
                // Settings stays active on its sections too (e.g. /settings/knowledge).
                const active = pathname === tab.href
                  || (tab.labelKey === "settings" && pathname.startsWith(`${tab.href}/`))
                // Open issues and team members.
                const count =
                  tab.labelKey === "issues" ? health?.open ?? null
                    : tab.labelKey === "members" ? memberCount
                      : null
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-2 text-sm ${
                      active
                        ? "border-black font-medium text-black dark:border-white dark:text-zinc-50"
                        : "border-transparent text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
                    }`}
                  >
                    {t(`tabs.${tab.labelKey}`)}
                    {/* Settings is for admins only: "Admin" sits raised next to the label, like an exponent. */}
                    {tab.labelKey === "settings" && (
                      <span className="-ml-1 -translate-y-1.5 self-start rounded-full bg-blue-50 px-1.5 text-[10px] leading-4 font-medium text-blue-800 dark:bg-blue-500/15 dark:text-blue-300">
                        {t("adminBadge")}
                      </span>
                    )}
                    {count !== null && (
                      <span className="font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400">
                        {format.number(count)}
                      </span>
                    )}
                  </Link>
                )
              })}
            </nav>
            {/* "New issue" on the right of the tabs, on the Issues tab only. */}
            {onIssuesTab && (
              <div className="ml-auto flex shrink-0 items-center gap-2 pb-1">
                <NewIssueButton departmentId={department.id} />
              </div>
            )}
          </div>
        }
      >
        <DepartmentProvider
          value={{
            department,
            membership,
            memberCount,
            refreshMemberCount: () => setMemberCountKey((key) => key + 1),
            updateDepartment: setDepartment,
          }}
        >
          {children}
        </DepartmentProvider>
      </DashboardPage>
    </IssueFiltersProvider>
  )
}

export default DepartmentLayout
