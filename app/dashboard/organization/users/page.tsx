"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { Table, TableColumn, TablePagination, TableSorter } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import type { OrganizationUserPublicSchema } from "@/sdk/api"

type ListOrganizationUsersSorter = Parameters<
  typeof client.organizations.listOrganizationUsers
>[0]["sorter"]

const columns: TableColumn<OrganizationUserPublicSchema>[] = [
  { key: "name", header: "Name", accessor: (user) => user.name, sortable: true },
  { key: "email", header: "Email", accessor: (user) => user.email, sortable: true },
  { key: "role", header: "Role", accessor: (user) => user.role },
  {
    key: "blocked",
    header: "Status",
    accessor: (user) => (
      <span
        className={
          user.blocked
            ? "text-red-600 dark:text-red-400"
            : "text-zinc-600 dark:text-zinc-400"
        }
      >
        {user.blocked ? "Blocked" : "Active"}
      </span>
    ),
  },
  {
    key: "creationTimestamp",
    header: "Joined",
    accessor: (user) => new Date(user.creationTimestamp).toLocaleDateString(),
    sortable: true,
  },
]

const OrganizationUsersPage = () => {
  const { activeOrganizationId } = useSession()
  const [{ page, sorter }, setQueryState] = useTableQueryState()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [users, setUsers] = useState<OrganizationUserPublicSchema[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  useEffect(() => {
    if (activeOrganizationId === null) {
      return
    }

    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        setError(null)
        return client.organizations.listOrganizationUsers({
          handler: { targetOrganizationId: activeOrganizationId },
          page,
          sorter: (sorter ?? undefined) as ListOrganizationUsersSorter,
        })
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError("Failed to load users.")
          return
        }
        setUsers(data.items)
        setPagination(data.pagination)
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeOrganizationId, page, sorter])

  if (loading && pagination === null) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
  }

  return (
    <Table
      columns={columns}
      data={users}
      rowKey={(user) => user.id}
      sorter={sorter as TableSorter | undefined}
      onSortChange={(nextSorter) => setQueryState({ sorter: nextSorter, page: 1 })}
      pagination={pagination ?? undefined}
      onPageChange={(nextPage) => setQueryState({ page: nextPage })}
      emptyMessage="No users yet."
      loading={showLoadingSkeleton}
    />
  )
}

export default OrganizationUsersPage
