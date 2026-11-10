"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Archive, ArchiveRestore, ExternalLink, Globe, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import type { TablePagination } from "@/app/_components/table/Table"
import { DepartmentCard } from "@/app/_components/department-card/DepartmentCard"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Button } from "@/app/_components/button/Button"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { Menu } from "@/app/_components/menu/Menu"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { DepartmentModal } from "@/app/_components/department-modal/DepartmentModal"
import { DepartmentCreateModal } from "@/app/_components/department-create-modal/DepartmentCreateModal"
import { DepartmentDeleteModal } from "@/app/_components/department-delete-modal/DepartmentDeleteModal"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { ArchiveDeletionNote } from "@/app/_components/archive-deletion-note/ArchiveDeletionNote"
import type { DepartmentSummarySchema } from "@/sdk/api"
import { useOrganizationSummary } from "../_summary/summary-context"

const departmentHref = (departmentId: number) => `/dashboard/departments/${departmentId}`

const OrganizationDepartmentsPage = () => {
  const t = useTranslations("organization.departments")
  const router = useRouter()
  const { activeOrganizationId, memberships } = useSession()
  const retentionDays = memberships.find((membership) => membership.organizationId === activeOrganizationId)?.organization.archivedDepartmentsRetentionDays ?? null
  const { refreshSummary } = useOrganizationSummary()
  const tTable = useTranslations("table")
  const [{ page }, setQueryState] = useTableQueryState()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [departments, setDepartments] = useState<DepartmentSummarySchema[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  // Dialog contents are kept apart from their open flags, so they survive the exit animation.
  const [renamedDepartment, setRenamedDepartment] = useState<DepartmentSummarySchema | null>(null)
  const [renameModalOpen, setRenameModalOpen] = useState(false)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [deletedDepartment, setDeletedDepartment] = useState<DepartmentSummarySchema | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [archivedDepartment, setArchivedDepartment] = useState<DepartmentSummarySchema | null>(null)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [archiving, setArchiving] = useState(false)
  const [archiveError, setArchiveError] = useState(false)
  // the active departments, or the archived ones: restored or deleted from there
  const [view, setView] = useState<"active" | "archived">("active")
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
          // cards have no column headers to sort by: always by name
          sorter: "name",
          archived: view === "archived",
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
  }, [activeOrganizationId, page, reloadKey, view])

  // After a change: reload the list and the layout's summary counts.
  const reload = () => {
    setReloadKey((key) => key + 1)
    refreshSummary()
  }

  const openRenameModal = (department: DepartmentSummarySchema) => {
    setRenamedDepartment(department)
    setRenameModalOpen(true)
  }

  const openDelete = (department: DepartmentSummarySchema) => {
    setDeletedDepartment(department)
    setDeleteOpen(true)
  }

  const openArchive = (department: DepartmentSummarySchema) => {
    setArchivedDepartment(department)
    setArchiveError(false)
    setArchiveOpen(true)
  }

  const confirmArchive = () => {
    if (!archivedDepartment || activeOrganizationId === null) {
      return
    }
    setArchiving(true)
    setArchiveError(false)
    void client.departments.archiveDepartment({ handler: { targetOrganizationId: activeOrganizationId }, departmentId: archivedDepartment.id })
      .then(({ status }) => {
        if (status !== 200) {
          setArchiveError(true)
          return
        }
        setArchiveOpen(false)
        reload()
      })
      .catch(() => setArchiveError(true))
      .finally(() => setArchiving(false))
  }

  const restore = (department: DepartmentSummarySchema) => {
    if (activeOrganizationId === null) {
      return
    }
    void client.departments.restoreDepartment({ handler: { targetOrganizationId: activeOrganizationId }, departmentId: department.id })
      .then(({ status }) => {
        if (status === 200) {
          reload()
        }
      })
  }

  const actionsMenu = (department: DepartmentSummarySchema) => (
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
      items={department.archivedAt
        // archived: read-only until restored, or deleted for good
        ? [
          { id: "open", label: t("actions.open"), icon: ExternalLink, onSelect: () => router.push(departmentHref(department.id)) },
          { id: "restore", label: t("actions.restore"), icon: ArchiveRestore, onSelect: () => restore(department) },
          { id: "delete", label: t("actions.delete"), icon: Trash2, danger: true, onSelect: () => openDelete(department) },
        ]
        : [
          { id: "open", label: t("actions.open"), icon: ExternalLink, onSelect: () => router.push(departmentHref(department.id)) },
          { id: "rename", label: t("actions.rename"), icon: Pencil, onSelect: () => openRenameModal(department) },
          { id: "public-page", label: t("actions.publicPage"), icon: Globe, onSelect: () => router.push(`${departmentHref(department.id)}/settings/public-page`) },
          { id: "archive", label: t("actions.archive"), icon: Archive, danger: true, onSelect: () => openArchive(department) },
        ]}
    />
  )

  if (loading && pagination === null) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }

  return (
    <>
      {/* the page header is shared by both tabs, so tab actions sit in a toolbar above the cards */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {/* UI only: search isn't applied yet — it needs a shared filter pattern
            in Table + CrudMixin first (see the KB's table guide) */}
        <SegmentedControl<"active" | "archived">
          label={t("view.label")}
          size="sm"
          items={[{ value: "active", label: t("view.active") }, { value: "archived", label: t("view.archived") }]}
          value={view}
          onChange={(next) => {
            setView(next)
            setQueryState({ page: 1 })
          }}
        />
        <SearchBar
          id="organization-departments-search"
          size="sm"
          shortcut={false}
          placeholder={t("toolbar.searchPlaceholder")}
          value={search}
          onChange={setSearch}
          className="w-72"
        />
        <Button size="sm" variant="accent" icon={Plus} onClick={() => setCreateModalOpen(true)} className="ml-auto">
          {t("newDepartment")}
        </Button>
      </div>
      {departments.length === 0 ? (
        <p className="text-sm text-zinc-500">{view === "archived" ? t("emptyArchived") : t("empty")}</p>
      ) : (
        <div
          className={`grid gap-4 transition-opacity duration-150 sm:grid-cols-2 xl:grid-cols-3 ${
            showLoadingSkeleton ? "pointer-events-none opacity-50" : ""
          }`}
        >
          {departments.map((department) => (
            <div key={department.id}>
              <DepartmentCard
                departmentId={department.id}
                name={department.name}
                href={departmentHref(department.id)}
                adminNames={department.admins.map(({ name }) => name)}
                memberCount={department.memberCount}
                createdAt={department.creationTimestamp}
                action={actionsMenu(department)}
              />
              {view === "archived" && <ArchiveDeletionNote archivedAt={department.archivedAt as string | null} retentionDays={retentionDays} />}
            </div>
          ))}
        </div>
      )}
      {pagination && pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-zinc-500">
          <span>
            {tTable("range", {
              from: (pagination.page - 1) * pagination.nItems + 1,
              to: Math.min(pagination.page * pagination.nItems, pagination.totalItems),
              total: pagination.totalItems,
            })}
          </span>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => setQueryState({ page: pagination.page - 1 })}
            >
              {tTable("previous")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setQueryState({ page: pagination.page + 1 })}
            >
              {tTable("next")}
            </Button>
          </div>
        </div>
      )}
      {activeOrganizationId !== null && (
        <>
          <DepartmentCreateModal
            open={createModalOpen}
            onClose={() => setCreateModalOpen(false)}
            organizationId={activeOrganizationId}
            onSaved={() => {
              setCreateModalOpen(false)
              reload()
            }}
          />
          <DepartmentModal
            open={renameModalOpen}
            onClose={() => setRenameModalOpen(false)}
            department={renamedDepartment}
            onSaved={() => {
              setRenameModalOpen(false)
              reload()
            }}
          />
        </>
      )}
      <ConfirmModal
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onConfirm={confirmArchive}
        title={t("archiveModal.title", { name: archivedDepartment?.name ?? "" })}
        confirmLabel={t("archiveModal.confirm")}
        confirmIcon={Archive}
        loading={archiving}
        error={archiveError ? t("archiveModal.error") : undefined}
      >
        <p>{t("archiveModal.body")}</p>
      </ConfirmModal>
      {activeOrganizationId !== null && (
        <DepartmentDeleteModal
          key={deletedDepartment?.id ?? 0}
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          organizationId={activeOrganizationId}
          department={deletedDepartment}
          onDeleted={() => {
            setDeleteOpen(false)
            reload()
          }}
        />
      )}
    </>
  )
}

export default OrganizationDepartmentsPage
