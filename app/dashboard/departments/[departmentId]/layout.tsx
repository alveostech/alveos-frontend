"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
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
  const { departmentId } = use(params)
  const targetDepartmentId = Number(departmentId)
  const router = useRouter()
  const pathname = usePathname()
  const { loading: sessionLoading, memberships } = useSession()

  const [loadingDepartment, setLoadingDepartment] = useState(true)
  const [denied, setDenied] = useState(false)
  const [department, setDepartment] = useState<DepartmentSchema | null>(null)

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

  return (
    <DashboardPage
      title={department.name}
      breadcrumbItems={[
        { href: "/dashboard/organization/departments", label: tTabs("departments") },
        { href: `/dashboard/departments/${department.id}`, label: department.name },
      ]}
      headerBottom={
        <nav className="mt-4 -mb-px flex gap-1">
          {getDepartmentTabs(department.id).map((tab) => {
            const active = pathname === tab.href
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
      <DepartmentProvider value={{ department, membership }}>
        {children}
      </DepartmentProvider>
    </DashboardPage>
  )
}

export default DepartmentLayout
