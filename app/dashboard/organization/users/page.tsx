"use client"

import { useEffect, useState } from "react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { Table, TableColumn, TablePagination, TableSorter } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import type { OrganizationUserPublicSchema } from "@/sdk/api"

type ListOrganizationUsersSorter = Parameters<
  typeof client.organizations.listOrganizationUsers
>[0]["sorter"]

const OrganizationUsersPage = () => {
  const t = useTranslations("organization.users")
  const tMembers = useTranslations("members")
  const tRoles = useTranslations("common.roles")
  const format = useFormatter()
  const { activeOrganizationId } = useSession()
  const [{ page, sorter }, setQueryState] = useTableQueryState()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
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
        setError(false)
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
          setError(true)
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

  const columns: TableColumn<OrganizationUserPublicSchema>[] = [
    { key: "name", header: tMembers("columns.name"), accessor: (user) => user.name, sortable: true },
    {
      key: "email",
      header: tMembers("columns.email"),
      accessor: (user) => user.email,
      sortable: true,
    },
    { key: "role", header: tMembers("columns.role"), accessor: (user) => tRoles(user.role) },
    {
      key: "blocked",
      header: tMembers("columns.status"),
      accessor: (user) => (
        <span
          className={
            user.blocked
              ? "text-red-600 dark:text-red-400"
              : "text-zinc-600 dark:text-zinc-400"
          }
        >
          {user.blocked ? tMembers("status.blocked") : tMembers("status.active")}
        </span>
      ),
    },
    {
      key: "creationTimestamp",
      header: tMembers("columns.joined"),
      accessor: (user) => format.dateTime(new Date(user.creationTimestamp), NUMERIC_DATE),
      sortable: true,
    },
  ]

  if (loading && pagination === null) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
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
      emptyMessage={t("empty")}
      loading={showLoadingSkeleton}
    />
  )
}

export default OrganizationUsersPage
