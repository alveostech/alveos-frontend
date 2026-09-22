"use client"

import { use, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { Table, TableColumn, TablePagination, TableSorter } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import type { DepartmentSchema, DepartmentUserPublicSchema } from "@/sdk/api"
import type { OrganizationMembership, OrgRole } from "@/app/_types/session"

type ListDepartmentUsersSorter = Parameters<
  typeof client.departments.listDepartmentUsers
>[0]["sorter"]

const columns: TableColumn<DepartmentUserPublicSchema>[] = [
  { key: "name", header: "Name", accessor: (member) => member.name, sortable: true },
  { key: "email", header: "Email", accessor: (member) => member.email, sortable: true },
  { key: "role", header: "Role", accessor: (member) => member.role },
  {
    key: "blocked",
    header: "Status",
    accessor: (member) => (
      <span
        className={
          member.blocked
            ? "text-red-600 dark:text-red-400"
            : "text-zinc-600 dark:text-zinc-400"
        }
      >
        {member.blocked ? "Blocked" : "Active"}
      </span>
    ),
  },
  {
    key: "creationTimestamp",
    header: "Joined",
    accessor: (member) => new Date(member.creationTimestamp).toLocaleDateString(),
    sortable: true,
  },
]

// Accessible to department admins and organization admins only. The
// underlying API also allows any department/organization member to read
// this data (for a future team-directory view), so admin access is
// enforced here rather than by narrowing that shared endpoint. Resolved
// directly from the current user's own session membership data — no need
// to fetch the department's member list just to answer this. `orgRole` is
// passed in rather than read off `membership` so the caller can hand over the
// effective role (see the member-preview mode) instead of the stored one.
const isAuthorized = (
  department: DepartmentSchema,
  membership: OrganizationMembership | undefined,
  orgRole: OrgRole | undefined,
): boolean => {
  if (!membership) {
    return false
  }
  if (orgRole === "ADMIN") {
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
  const { departmentId } = use(params)
  const targetDepartmentId = Number(departmentId)
  const router = useRouter()
  const { loading: sessionLoading, memberships, activeOrganizationId, viewAsMember } = useSession()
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

  // The member preview is scoped to the organization it was started in, and it
  // only suppresses the organization-admin shortcut: being admin of this
  // department is a role a plain member can legitimately hold, so it keeps
  // granting access even while previewing.
  const previewingThisOrganization =
    viewAsMember && department?.organizationId === activeOrganizationId
  const orgRole = previewingThisOrganization ? "MEMBER" : membership?.role

  const authorized =
    !loading &&
    !denied &&
    department !== null &&
    isAuthorized(department, membership, orgRole)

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
        { href: "/dashboard/organization/departments", label: "Departments" },
        { href: `/dashboard/departments/${department.id}`, label: department.name },
      ]}
    >
      <h2 className="mb-4 text-sm font-medium text-zinc-500">Members</h2>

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
          emptyMessage="No members yet."
          loading={showTableLoading}
        />
      )}
    </DashboardPage>
  )
}

export default DepartmentPage
