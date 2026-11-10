"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import { type PlatformOrganization, usdCost } from "@/app/_lib/staff/platform"
import { useDebouncedValue } from "@/app/_hooks/use-debounced-value"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Table, type TableColumn, type TablePagination, type TableSorter } from "@/app/_components/table/Table"

type OrganizationsSorter = Parameters<typeof client.staff.listPlatformOrganizations>[0]["sorter"]

/** Every organization on the platform and how it uses it; a row opens its detail. */
const StaffOrganizationsPage = () => {
  const t = useTranslations("staff.organizations")
  const format = useFormatter()
  const router = useRouter()
  const [{ page, sorter }, setQueryState] = useTableQueryState()
  const [search, setSearch] = useState("")
  const q = useDebouncedValue(search.trim())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [organizations, setOrganizations] = useState<PlatformOrganization[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        setError(false)
        return client.staff.listPlatformOrganizations({ page, sorter: (sorter ?? undefined) as OrganizationsSorter, q: q || undefined })
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError(true)
          return
        }
        setOrganizations(data.items)
        setPagination(data.pagination)
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [page, sorter, q])

  const columns: TableColumn<PlatformOrganization>[] = [
    {
      key: "name",
      header: t("columns.name"),
      sortable: true,
      accessor: (organization) => (
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{organization.name}</span>
          <span className="text-xs text-fg-muted">{t("since", { date: format.dateTime(new Date(organization.creationTimestamp), NUMERIC_DATE) })}</span>
        </div>
      ),
    },
    {
      key: "members",
      header: t("columns.members"),
      caption: t("columns.activeCaption"),
      accessor: (organization) => (
        <span className="tabular-nums">{t("membersValue", { members: organization.members, active: organization.activeMembers })}</span>
      ),
    },
    { key: "departments", header: t("columns.departments"), accessor: (organization) => <span className="tabular-nums">{organization.departments}</span> },
    {
      key: "activity",
      header: t("columns.activity"),
      caption: t("columns.recentCaption"),
      accessor: (organization) => (
        <span className="tabular-nums">
          {t("activityValue", { issues: organization.issuesOpened, conversations: organization.assistantConversations })}
        </span>
      ),
    },
    {
      key: "lastActivity",
      header: t("columns.lastActivity"),
      sortable: true,
      accessor: (organization) =>
        organization.lastActivityAt
          ? <span className="whitespace-nowrap tabular-nums">{format.relativeTime(new Date(organization.lastActivityAt))}</span>
          : <span className="text-fg-subtle">{t("never")}</span>,
    },
    {
      key: "aiCost",
      header: t("columns.aiCost"),
      caption: t("columns.thisMonthCaption"),
      sortable: true,
      accessor: (organization) => <span className="tabular-nums">{format.number(organization.aiCostThisMonthUsd, usdCost(organization.aiCostThisMonthUsd))}</span>,
    },
  ]

  if (loading && pagination === null) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBar
          id="staff-organizations-search"
          size="sm"
          shortcut={false}
          placeholder={t("searchPlaceholder")}
          value={search}
          onChange={(value) => {
            setSearch(value)
            setQueryState({ page: 1 })
          }}
          className="w-72"
        />
      </div>
      <Table
        columns={columns}
        data={organizations}
        rowKey={(organization) => organization.id}
        sorter={(sorter ?? "name") as TableSorter}
        onSortChange={(nextSorter) => setQueryState({ sorter: nextSorter, page: 1 })}
        pagination={pagination ?? undefined}
        onPageChange={(nextPage) => setQueryState({ page: nextPage })}
        onRowClick={(organization) => router.push(`/dashboard/staff/organizations/${organization.id}`)}
        emptyMessage={q ? t("noMatch") : t("empty")}
        loading={showLoadingSkeleton}
      />
    </>
  )
}

export default StaffOrganizationsPage
