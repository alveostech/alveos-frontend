"use client"

import { useEffect, useState } from "react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { Table, TableColumn, TablePagination, TableSorter } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import type { DepartmentUserPublicSchema } from "@/sdk/api"
import { useDepartment } from "./department-context"

type ListDepartmentUsersSorter = Parameters<
  typeof client.departments.listDepartmentUsers
>[0]["sorter"]

// The layout has already loaded the department and checked access.
const DepartmentMembersPage = () => {
  const t = useTranslations("department")
  const tMembers = useTranslations("members")
  const tRoles = useTranslations("common.roles")
  const format = useFormatter()
  const { department } = useDepartment()
  const [{ page, sorter }, setQueryState] = useTableQueryState()

  const [loadingMembers, setLoadingMembers] = useState(true)
  const [members, setMembers] = useState<DepartmentUserPublicSchema[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const showTableLoading = useDelayedFlag(loadingMembers, 1000)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoadingMembers(true)
        return client.departments.listDepartmentUsers({
          handler: { targetDepartmentId: department.id },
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
  }, [department.id, page, sorter])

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

  return (
    <>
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
    </>
  )
}

export default DepartmentMembersPage
