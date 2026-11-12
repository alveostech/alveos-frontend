"use client"

import { useEffect, useState } from "react"
import { Plus, Users } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import type { DepartmentSummarySchema } from "@/sdk/api"
import { Button } from "@/app/_components/button/Button"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { EmptyState } from "@/app/_components/empty-state/EmptyState"
import { LoadError } from "@/app/_components/load-error/LoadError"
import { DepartmentCard } from "@/app/_components/department-card/DepartmentCard"
import { DepartmentCreateModal } from "@/app/_components/department-create-modal/DepartmentCreateModal"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useMyDepartments } from "@/app/_hooks/use-my-departments"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { useSession } from "@/app/_providers/session-provider"

// One page of the org-admin list, sorted by name — enough at MVP sizes.
const DEPARTMENTS_PAGE_SIZE = 100

type DepartmentItem = {
  id: number
  name: string
  createdAt: string
  /** Only for departments the user can open. */
  href?: string
  /** Only where the user can read the department's members. */
  adminNames?: string[]
  memberCount?: number
}

const departmentHref = (departmentId: number) => `/dashboard/departments/${departmentId}`

/**
 * The departments the user can see: every one of the organization for its admins
 * (with admins and member counts), else those the user belongs to. Only the ones
 * the user administers open — a department's page is for its admins.
 */
const DepartmentsPage = () => {
  const t = useTranslations("departments")
  const tOrganization = useTranslations("organization.departments")
  const { isPinned, togglePin } = usePinnedViews()
  const { memberships, activeOrganizationId } = useSession()
  const myDepartments = useMyDepartments()
  const isOrganizationAdmin =
    memberships.find((m) => m.organizationId === activeOrganizationId)?.role === "ADMIN"
  const [organizationDepartments, setOrganizationDepartments] = useState<DepartmentSummarySchema[] | null>(null)
  const [error, setError] = useState(false)
  const [search, setSearch] = useState("")
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  // Only org admins can create departments for now. TODO: extend to department admins once the
  // org admin can grant them that right (no such permission exists in the API yet).
  const canCreateDepartments = isOrganizationAdmin
  const loading = isOrganizationAdmin && organizationDepartments === null && !error
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  useEffect(() => {
    if (!isOrganizationAdmin || activeOrganizationId === null) {
      return
    }

    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setOrganizationDepartments(null)
        setError(false)
        return client.departments.listOrganizationDepartments({
          handler: { targetOrganizationId: activeOrganizationId },
          nItems: DEPARTMENTS_PAGE_SIZE,
          sorter: "name",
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
        setOrganizationDepartments(data.items)
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [isOrganizationAdmin, activeOrganizationId, reloadKey])

  const departments: DepartmentItem[] = isOrganizationAdmin
    ? (organizationDepartments ?? []).map((department) => ({
      id: department.id,
      name: department.name,
      createdAt: department.creationTimestamp,
      href: departmentHref(department.id),
      adminNames: department.admins.map(({ name }) => name),
      memberCount: department.memberCount,
    }))
    : myDepartments.map((department) => ({
      id: department.id,
      name: department.name,
      createdAt: department.createdAt,
      href: department.role === "ADMIN" ? departmentHref(department.id) : undefined,
    }))

  const query = search.trim().toLocaleLowerCase()
  const visible = departments.filter((department) => department.name.toLocaleLowerCase().includes(query))

  const content = () => {
    if (loading) {
      return showLoadingSkeleton ? <Skeleton count={4} /> : null
    }
    if (error) {
      return <LoadError message={t("loadError")} onRetry={() => setReloadKey((key) => key + 1)} />
    }
    if (departments.length === 0) {
      // Nothing at all, not a search with no match: what departments are for, and the way to the first one.
      return (
        <EmptyState icon={Users} title={t("empty")} description={canCreateDepartments ? t("emptyDescriptionAdmin") : t("emptyDescription")}>
          {canCreateDepartments && (
            <Button variant="accent" icon={Plus} onClick={() => setCreateModalOpen(true)}>
              {tOrganization("newDepartment")}
            </Button>
          )}
        </EmptyState>
      )
    }
    if (visible.length === 0) {
      return <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("noResults")}</p>
    }
    return (
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((department) => {
          const id = String(department.id)
          return (
            <li key={department.id}>
              <DepartmentCard
                departmentId={department.id}
                name={department.name}
                href={department.href}
                adminNames={department.adminNames}
                memberCount={department.memberCount}
                createdAt={department.createdAt}
                // Only a department that opens is worth pinning to the sidebar.
                action={
                  department.href && (
                    <PinButton
                      name={department.name}
                      pinned={isPinned("departments", id)}
                      onToggle={() => togglePin("departments", id)}
                    />
                  )
                }
              />
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <DashboardPage
      title={
        <span className="flex items-center gap-2.5 text-xl">
          {/* The sidebar's icon for departments. */}
          <Users aria-hidden className="size-5 shrink-0" />
          {t("title")}
        </span>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBar
          id="departments-search"
          size="sm"
          shortcut={false}
          placeholder={t("searchPlaceholder")}
          value={search}
          onChange={setSearch}
          className="w-72"
        />
        {canCreateDepartments && (
          <Button size="sm" variant="accent" icon={Plus} onClick={() => setCreateModalOpen(true)} className="ml-auto">
            {tOrganization("newDepartment")}
          </Button>
        )}
      </div>
      {content()}
      {canCreateDepartments && activeOrganizationId !== null && (
        <DepartmentCreateModal
          open={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          organizationId={activeOrganizationId}
          onSaved={() => {
            setCreateModalOpen(false)
            setReloadKey((key) => key + 1)
          }}
        />
      )}
    </DashboardPage>
  )
}

export default DepartmentsPage
