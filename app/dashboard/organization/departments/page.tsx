"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ExternalLink, Globe, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { Table, TableColumn, TablePagination, TableSorter } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Button } from "@/app/_components/button/Button"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { Menu } from "@/app/_components/menu/Menu"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { DepartmentModal } from "@/app/_components/department-modal/DepartmentModal"
import type { DepartmentSummarySchema } from "@/sdk/api"
import { useOrganizationSummary } from "../_summary/summary-context"

type ListOrganizationDepartmentsSorter = Parameters<
  typeof client.departments.listOrganizationDepartments
>[0]["sorter"]

const departmentHref = (departmentId: number) => `/dashboard/departments/${departmentId}`

const OrganizationDepartmentsPage = () => {
  const t = useTranslations("organization.departments")
  const format = useFormatter()
  const router = useRouter()
  const { activeOrganizationId } = useSession()
  const { refreshSummary } = useOrganizationSummary()
  const [{ page, sorter }, setQueryState] = useTableQueryState()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [departments, setDepartments] = useState<DepartmentSummarySchema[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  // Dialog contents are kept apart from their open flags, so they survive the exit animation.
  const [editedDepartment, setEditedDepartment] = useState<DepartmentSummarySchema | null>(null)
  const [departmentModalOpen, setDepartmentModalOpen] = useState(false)
  const [deletedDepartment, setDeletedDepartment] = useState<DepartmentSummarySchema | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(false)
  // Toolbar search — UI only for now, not applied to the listing (see the toolbar below).
  const [search, setSearch] = useState("")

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
  }, [activeOrganizationId, page, sorter, reloadKey])

  // After a change: reload the list and the layout's summary counts.
  const reload = () => {
    setReloadKey((key) => key + 1)
    refreshSummary()
  }

  const openDepartmentModal = (department: DepartmentSummarySchema | null) => {
    setEditedDepartment(department)
    setDepartmentModalOpen(true)
  }

  const openDelete = (department: DepartmentSummarySchema) => {
    setDeletedDepartment(department)
    setDeleteError(false)
    setDeleteOpen(true)
  }

  const confirmDelete = () => {
    if (!deletedDepartment || activeOrganizationId === null) {
      return
    }
    setDeleting(true)
    setDeleteError(false)
    void client.departments.deleteDepartment({
      handler: { targetOrganizationId: activeOrganizationId },
      departmentId: deletedDepartment.id,
    })
      .then(({ status }) => {
        if (status !== 200) {
          setDeleteError(true)
          return
        }
        setDeleteOpen(false)
        reload()
      })
      .catch(() => setDeleteError(true))
      .finally(() => setDeleting(false))
  }

  const columns: TableColumn<DepartmentSummarySchema>[] = [
    {
      key: "name",
      header: t("columns.name"),
      sortable: true,
      accessor: (department) => (
        // a real link keeps open-in-new-tab; the row already navigates on a plain click
        <Link
          href={departmentHref(department.id)}
          onClick={(event) => event.stopPropagation()}
          className="font-medium text-black hover:underline dark:text-zinc-50"
        >
          {department.name}
        </Link>
      ),
    },
    {
      key: "memberCount",
      header: t("columns.members"),
      accessor: (department) => (
        <span className="font-mono">{format.number(department.memberCount)}</span>
      ),
    },
    {
      key: "admins",
      header: t("columns.admins"),
      accessor: (department) => department.admins.length > 0
        ? format.list(department.admins.map(({ name }) => name))
        : <span className="text-zinc-400 dark:text-zinc-600">{t("noAdmins")}</span>,
    },
    {
      key: "publicPage",
      header: t("columns.publicPage"),
      // no public pages backend yet, so no department has a published page
      accessor: () => <span className="text-zinc-400 dark:text-zinc-600">{t("publicPageNotSetUp")}</span>,
    },
    {
      key: "creationTimestamp",
      header: t("columns.created"),
      sortable: true,
      accessor: (department) =>
        format.dateTime(new Date(department.creationTimestamp), NUMERIC_DATE),
    },
    {
      key: "actions",
      header: "",
      accessor: (department) => (
        // the row navigates: keep the menu's clicks and keys from reaching it
        <div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
          <Menu
            id={`department-actions-${department.id}`}
            align="end"
            trigger={{
              variant: "ghost",
              size: "sm",
              square: true,
              icon: MoreHorizontal,
              "aria-label": t("actions.label", { name: department.name }),
            }}
            items={[
              { id: "open", label: t("actions.open"), icon: ExternalLink, onSelect: () => router.push(departmentHref(department.id)) },
              { id: "rename", label: t("actions.rename"), icon: Pencil, onSelect: () => openDepartmentModal(department) },
              { id: "public-page", label: t("actions.publicPage"), icon: Globe, onSelect: () => router.push(`${departmentHref(department.id)}/public-page`) },
              { id: "delete", label: t("actions.delete"), icon: Trash2, danger: true, onSelect: () => openDelete(department) },
            ]}
          />
        </div>
      ),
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
      {/* the page header is shared by both tabs, so tab actions sit in a toolbar above the table */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {/* UI only: search isn't applied yet — it needs a shared filter pattern
            in Table + CrudMixin first (see the KB's table guide) */}
        <SearchBar
          id="organization-departments-search"
          size="sm"
          shortcut={false}
          placeholder={t("toolbar.searchPlaceholder")}
          value={search}
          onChange={setSearch}
          className="w-72"
        />
        <Button size="sm" icon={Plus} onClick={() => openDepartmentModal(null)} className="ml-auto">
          {t("newDepartment")}
        </Button>
      </div>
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
        onRowClick={(department) => router.push(departmentHref(department.id))}
      />
      {activeOrganizationId !== null && (
        <DepartmentModal
          open={departmentModalOpen}
          onClose={() => setDepartmentModalOpen(false)}
          organizationId={activeOrganizationId}
          department={editedDepartment}
          onSaved={() => {
            setDepartmentModalOpen(false)
            reload()
          }}
        />
      )}
      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
        title={t("deleteModal.title", { name: deletedDepartment?.name ?? "" })}
        confirmLabel={t("deleteModal.confirm")}
        confirmIcon={Trash2}
        variant="danger"
        loading={deleting}
        error={deleteError ? t("deleteModal.error") : undefined}
      >
        <p>{t("deleteModal.body", { count: deletedDepartment?.memberCount ?? 0 })}</p>
      </ConfirmModal>
    </>
  )
}

export default OrganizationDepartmentsPage
