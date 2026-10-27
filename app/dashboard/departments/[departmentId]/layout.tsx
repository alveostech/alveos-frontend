"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssuesViewQueryState } from "@/app/_hooks/use-issues-view-query-state"
import { useDepartmentStatuses } from "@/app/_lib/issues/use-department-statuses"
import { IssueFiltersProvider } from "@/app/_providers/issue-filters-provider"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { NewIssueButton } from "@/app/_components/new-issue-modal/NewIssueButton"
import { SaveViewButton } from "@/app/_components/save-view-button/SaveViewButton"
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
  const tTabs = useTranslations("organization.tabs")
  const format = useFormatter()
  const { departmentId } = use(params)
  const targetDepartmentId = Number(departmentId)
  const router = useRouter()
  const pathname = usePathname()
  const { loading: sessionLoading, memberships } = useSession()
  const [{ layout: issuesLayout }] = useIssuesViewQueryState()
  const { statuses } = useDepartmentStatuses(targetDepartmentId)

  const [loadingDepartment, setLoadingDepartment] = useState(true)
  const [denied, setDenied] = useState(false)
  const [department, setDepartment] = useState<DepartmentSchema | null>(null)
  const [memberCount, setMemberCount] = useState<number | null>(null)
  const [memberCountKey, setMemberCountKey] = useState(0)

  const loading = loadingDepartment || sessionLoading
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

  // Department admins who aren't org admins can't open the Organization page, so the trail
  // back to it only makes sense for org admins (a single crumb would link nowhere useful).
  const breadcrumbItems = membership.role === "ADMIN"
    ? [
        { href: "/dashboard/organization/departments", label: tTabs("departments") },
        { href: `/dashboard/departments/${department.id}`, label: department.name },
      ]
    : undefined

  const tabs = getDepartmentTabs(department.id)
  // The issues board scrolls inside its columns, so that tab fills the viewport.
  const onIssuesTab = tabs.some((tab) => tab.labelKey === "issues" && tab.href === pathname)

  return (
    // Shares "+ Filter"'s filters between the Issues tab and "Save view" in the header.
    <IssueFiltersProvider>
      <DashboardPage
        title={department.name}
        breadcrumbItems={breadcrumbItems}
        fillViewport={onIssuesTab}
        headerActions={<NewIssueButton departmentId={department.id} />}
        headerBottom={
          <div className="mt-4 -mb-px flex items-center gap-4">
            <nav className="flex min-w-0 gap-1 overflow-x-auto">
              {tabs.map((tab) => {
                const active = pathname === tab.href
                const count = tab.labelKey === "members" ? memberCount : null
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
                    {count !== null && (
                      <span className="font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400">
                        {format.number(count)}
                      </span>
                    )}
                  </Link>
                )
              })}
            </nav>
            {/* "Save view" for the Issues tab, on the right of the tabs. */}
            {onIssuesTab && (
              <div className="ml-auto flex shrink-0 items-center gap-2 pb-1">
                <SaveViewButton
                  layout={issuesLayout}
                  columns={statuses.map((status) => ({ id: String(status.id), label: status.name }))}
                  audience={{ kind: "department", name: department.name }}
                />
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
            renameDepartment: (name) => setDepartment((current) => (current ? { ...current, name } : current)),
          }}
        >
          {children}
        </DepartmentProvider>
      </DashboardPage>
    </IssueFiltersProvider>
  )
}

export default DepartmentLayout
