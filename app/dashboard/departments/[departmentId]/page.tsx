"use client"

import { use, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { Table, TableColumn, TablePagination, TableSorter } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import type { DepartmentSchema, DepartmentUserPublicSchema } from "@/sdk/api"
import type { OrganizationMembership } from "@/app/_types/session"

type ListDepartmentUsersSorter = Parameters<
  typeof client.departments.listDepartmentUsers
>[0]["sorter"]

// Accessible to department admins and organization admins only. The
// underlying API also allows any department/organization member to read
// this data (for a future team-directory view), so admin access is
// enforced here rather than by narrowing that shared endpoint. Resolved
// directly from the current user's own session membership data — no need
// to fetch the department's member list just to answer this.
const isAuthorized = (
  department: DepartmentSchema,
  membership: OrganizationMembership | undefined,
): boolean => {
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

const DepartmentPage = ({
  params,
}: PageProps<"/dashboard/departments/[departmentId]">) => {
  const t = useTranslations("department")
  const tMembers = useTranslations("members")
  const tRoles = useTranslations("common.roles")
  const tTabs = useTranslations("organization.tabs")
  const format = useFormatter()
  const { departmentId } = use(params)
  const targetDepartmentId = Number(departmentId)
  const router = useRouter()
  const { loading: sessionLoading, memberships } = useSession()
  const [{ page, sorter }, setQueryState] = useTableQueryState()

  const [loadingDepartment, setLoadingDepartment] = useState(true)
  const [denied, setDenied] = useState(false)
  const [department, setDepartment] = useState<DepartmentSchema | null>(null)

  const [loadingMembers, setLoadingMembers] = useState(true)
  const [members, setMembers] = useState<DepartmentUserPublicSchema[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)

  const loading = loadingDepartment || sessionLoading
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const showTableLoading = useDelayedFlag(loadingMembers, 1000)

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

  useEffect(() => {
    if (!authorized) {
      return
    }

    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoadingMembers(true)
        return client.departments.listDepartmentUsers({
          handler: { targetDepartmentId },
          page,
          sorter: (sorter ?? undefined) as ListDepartmentUsersSorter,
        })
      })
      .then(({ status, data }) => {
        if (cancelled || status !== 200) {
          return
        }
        setMembers(data.items)
        setPagination(data.pagination)
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingMembers(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [authorized, targetDepartmentId, page, sorter])

  const columns: TableColumn<DepartmentUserPublicSchema>[] = [
    {
      key: "name",
      header: tMembers("columns.name"),
      accessor: (member) => member.name,
      sortable: true,
    },
    {
      key: "email",
      header: tMembers("columns.email"),
      accessor: (member) => member.email,
      sortable: true,
    },
    { key: "role", header: tMembers("columns.role"), accessor: (member) => tRoles(member.role) },
    {
      key: "blocked",
      header: tMembers("columns.status"),
      accessor: (member) => (
        <span
          className={
            member.blocked
              ? "text-red-600 dark:text-red-400"
              : "text-zinc-600 dark:text-zinc-400"
          }
        >
          {member.blocked ? tMembers("status.blocked") : tMembers("status.active")}
        </span>
      ),
    },
    {
      key: "creationTimestamp",
      header: tMembers("columns.joined"),
      accessor: (member) => format.dateTime(new Date(member.creationTimestamp), NUMERIC_DATE),
      sortable: true,
    },
  ]

  if (loading) {
    return (
      <div className="flex flex-1 flex-col gap-2 bg-zinc-50 p-8 font-sans dark:bg-black">
        {showLoadingSkeleton && <Skeleton count={4} />}
      </div>
    )
  }

  if (!authorized || department === null) {
    return null
  }

  return (
    <DashboardPage
      title={department.name}
      breadcrumbItems={[
        { href: "/dashboard/organization/departments", label: tTabs("departments") },
        { href: `/dashboard/departments/${department.id}`, label: department.name },
      ]}
    >
      <h2 className="mb-4 text-sm font-medium text-zinc-500">{t("members")}</h2>

      {loadingMembers && pagination === null ? (
        showTableLoading && <Skeleton count={4} />
      ) : (
        <Table
          columns={columns}
          data={members}
          rowKey={(member) => member.id}
          sorter={sorter as TableSorter | undefined}
          onSortChange={(nextSorter) => setQueryState({ sorter: nextSorter, page: 1 })}
          pagination={pagination ?? undefined}
          onPageChange={(nextPage) => setQueryState({ page: nextPage })}
          emptyMessage={t("empty")}
          loading={showTableLoading}
        />
      )}
    </DashboardPage>
  )
}

export default DepartmentPage
