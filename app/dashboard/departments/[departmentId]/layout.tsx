"use client"

import { use, useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Archive, ArrowUpRight, Users } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useDepartmentHealth } from "@/app/_lib/issues/use-department-health"
import { IssueFiltersProvider } from "@/app/_providers/issue-filters-provider"
import { Banner } from "@/app/_components/banner/Banner"
import { Button } from "@/app/_components/button/Button"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { NewIssueButton } from "@/app/_components/new-issue-modal/NewIssueButton"
import { PageTabs } from "@/app/_components/page-tabs/PageTabs"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { useAlvyFocus } from "@/app/_components/alvy-launcher/alvy-focus"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"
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
  const { isPinned, togglePin } = usePinnedViews()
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
  useAlvyFocus(department && { kind: "department", ref: department.name })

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
  // The issues board scrolls inside its columns, so that page fills the viewport. It has no tab: pinned views lead to it.
  const onIssuesPage = pathname === `/dashboard/departments/${department.id}/issues`

  return (
    // Shares "+ Filter"'s filters between the Issues tab's filter bar and its "Save view".
    <IssueFiltersProvider>
      <DashboardPage
        title={
          // In the spot and size of a project's title, its icon included.
          <span className="flex items-center gap-2.5 text-xl">
            <Users aria-hidden className="size-5 shrink-0" />
            {department.name}
          </span>
        }
        breadcrumbItems={breadcrumbItems}
        fillViewport={onIssuesPage}
        headerActions={
          <>
            {/* "New issue" on the department's issues page only. */}
            {/* an archived department takes no new issues */}
            {onIssuesPage && !department.archivedAt && <NewIssueButton departmentId={department.id} />}
            <PinButton
              name={department.name}
              pinned={isPinned("departments", String(department.id))}
              onToggle={() => togglePin("departments", String(department.id))}
              boxed
            />
            {/* To the organization's issues, with this department picked. */}
            <Button
              variant="secondary"
              size="sm"
              // Filled on hover: white on the dark theme.
              className="group/open hover:border-black! hover:bg-black! hover:text-white! dark:hover:border-zinc-50! dark:hover:bg-zinc-50! dark:hover:text-black!"
              onClick={() => router.push(`/dashboard/issues/all?department=${department.id}`)}
            >
              {t("openIssues")}
              {health && (
                <span className="rounded-md bg-black/5 px-1.5 text-xs leading-[18px] font-normal tabular-nums group-hover/open:bg-white/15 dark:bg-white/10 dark:group-hover/open:bg-black/10">
                  {format.number(health.open)}
                </span>
              )}
              <ArrowUpRight aria-hidden className="size-3.5 shrink-0" />
            </Button>
          </>
        }
        // The tabs sit on the title's row, as on a project.
        titleAside={
          <PageTabs
            variant="pill"
            label={t("tabsLabel")}
            items={tabs.map((tab) => ({
              href: tab.href,
              label: t(`tabs.${tab.labelKey}`),
              icon: tab.icon,
              // Overview is the others' parent, so it's active on its own path only.
              exact: tab.labelKey === "overview",
              count: tab.labelKey === "members" ? memberCount ?? undefined : undefined,
              badge: tab.labelKey === "settings" ? t("adminBadge") : undefined,
            }))}
          />
        }
      >
        {department.archivedAt && (
          // read-only until an org admin restores it, from its settings or the organization's archived departments
          <div className="mb-4">
            <Banner icon={Archive}>{t("archivedBanner")}</Banner>
          </div>
        )}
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
