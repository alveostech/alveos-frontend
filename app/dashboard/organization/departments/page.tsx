"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { Table, TableColumn, TablePagination, TableSorter } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import type { DepartmentSchema } from "@/sdk/api"

type ListOrganizationDepartmentsSorter = Parameters<
  typeof client.departments.listOrganizationDepartments
>[0]["sorter"]

const OrganizationDepartmentsPage = () => {
  const t = useTranslations("organization.departments")
  const format = useFormatter()
  const { activeOrganizationId } = useSession()
  const [{ page, sorter }, setQueryState] = useTableQueryState()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [departments, setDepartments] = useState<DepartmentSchema[]>([])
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
        return client.departments.listOrganizationDepartments({
          handler: { targetOrganizationId: activeOrganizationId },
          page,
          sorter: (sorter ?? undefined) as ListOrganizationDepartmentsSorter,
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
        setDepartments(data.items)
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

  const columns: TableColumn<DepartmentSchema>[] = [
    {
      key: "name",
      header: t("columns.name"),
      sortable: true,
      accessor: (department) => (
        <Link
          href={`/dashboard/departments/${department.id}`}
          className="text-black hover:underline dark:text-zinc-50"
        >
          {department.name}
        </Link>
      ),
    },
    {
      key: "creationTimestamp",
      header: t("columns.created"),
      sortable: true,
      accessor: (department) =>
        format.dateTime(new Date(department.creationTimestamp), NUMERIC_DATE),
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
      data={departments}
      rowKey={(department) => department.id}
      sorter={sorter as TableSorter | undefined}
      onSortChange={(nextSorter) => setQueryState({ sorter: nextSorter, page: 1 })}
      pagination={pagination ?? undefined}
      onPageChange={(nextPage) => setQueryState({ page: nextPage })}
      emptyMessage={t("empty")}
      loading={showLoadingSkeleton}
    />
  )
}

export default OrganizationDepartmentsPage
