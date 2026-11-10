"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Ban, MoreHorizontal, ShieldCheck } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { type PlatformUser, usdCost } from "@/app/_lib/staff/platform"
import { useDebouncedValue } from "@/app/_hooks/use-debounced-value"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { useSession } from "@/app/_providers/session-provider"
import { BlockReasonModal } from "@/app/_components/block-reason-modal/BlockReasonModal"
import { Chip } from "@/app/_components/chip/Chip"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { Menu } from "@/app/_components/menu/Menu"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { Select } from "@/app/_components/input/Select"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Table, type TableColumn, type TablePagination, type TableSorter } from "@/app/_components/table/Table"
import { UserIdentity } from "@/app/_components/user-identity/UserIdentity"

type ListPlatformUsersInput = Parameters<typeof client.staff.listPlatformUsers>[0]
type UsersSorter = ListPlatformUsersInput["sorter"]

const ROLES = ["CUSTOMER", "STAFF"] as const
const ANY = "any"

type PlatformUsersTableProps = {
  /** Only this organization's members; its column is left out then. */
  organizationId?: number
}

/**
 * The platform's accounts, or one organization's members: role, state, organizations, last activity and AI
 * cost this month. Searchable by name or email, filterable by role, sortable. Loads its own rows.
 */
export const PlatformUsersTable = ({ organizationId }: PlatformUsersTableProps) => {
  const t = useTranslations("platformUsersTable")
  const tRoles = useTranslations("common.roles")
  const format = useFormatter()
  const [{ page, sorter }, setQueryState] = useTableQueryState()
  const [search, setSearch] = useState("")
  const q = useDebouncedValue(search.trim())
  const [role, setRole] = useState<(typeof ROLES)[number] | typeof ANY>(ANY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [users, setUsers] = useState<PlatformUser[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const [reloadKey, setReloadKey] = useState(0)
  const { user: currentUser } = useSession()

  // Kept apart from the open flags, so the modals keep their content through the exit animation.
  const [acting, setActing] = useState<PlatformUser | null>(null)
  const [blockOpen, setBlockOpen] = useState(false)
  const [unblockOpen, setUnblockOpen] = useState(false)
  const [unblocking, setUnblocking] = useState(false)
  const [unblockFailed, setUnblockFailed] = useState(false)
  const { toast, show: showToast, dismiss: dismissToast } = useToast()

  const openAction = (user: PlatformUser) => {
    setActing(user)
    setUnblockFailed(false)
    if (user.blocked) {
      setUnblockOpen(true)
    } else {
      setBlockOpen(true)
    }
  }

  const block = async(reason: string) => {
    if (!acting) {
      return false
    }
    const { status } = await client.staff.staffBlockUser({ userId: acting.id, reason })
    if (status !== 200) {
      return false
    }
    setReloadKey((key) => key + 1)
    showToast(t("blocked", { name: acting.name }))
    return true
  }

  const confirmUnblock = () => {
    if (!acting) {
      return
    }
    setUnblocking(true)
    setUnblockFailed(false)
    void client.staff.staffUnblockUser({ userId: acting.id })
      .then(({ status }) => {
        if (status !== 200) {
          setUnblockFailed(true)
          return
        }
        setUnblockOpen(false)
        setReloadKey((key) => key + 1)
        showToast(t("unblocked", { name: acting.name }))
      })
      .catch(() => setUnblockFailed(true))
      .finally(() => setUnblocking(false))
  }

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoading(true)
        setError(false)
        return client.staff.listPlatformUsers({
          page,
          sorter: (sorter ?? undefined) as UsersSorter,
          q: q || undefined,
          role: role === ANY ? undefined : role,
          organizationId,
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
  }, [page, sorter, q, role, organizationId, reloadKey])

  const stateOf = (user: PlatformUser) => {
    if (user.blocked) {
      return <Chip tone="warning">{t("states.blocked")}</Chip>
    }
    if (!user.accountCompleted) {
      return <Chip>{t("states.pending")}</Chip>
    }
    return null
  }

  const columns: TableColumn<PlatformUser>[] = [
    {
      key: "name",
      header: t("columns.person"),
      sortable: true,
      accessor: (user) => (
        <UserIdentity
          name={user.name}
          email={user.email}
          avatarColor={user.avatarColor}
          badge={
            <span className="flex items-center gap-1">
              {user.role === "STAFF" && <Chip tone="accent">{t("roles.STAFF")}</Chip>}
              {stateOf(user)}
            </span>
          }
        />
      ),
    },
    ...(organizationId === undefined
      ? [{
        key: "organizations",
        header: t("columns.organizations"),
        accessor: (user: PlatformUser) =>
          user.organizations.length === 0 ? (
            <span className="text-fg-subtle">—</span>
          ) : (
            <div className="flex min-w-0 flex-col">
              {user.organizations.slice(0, 2).map((organization) => (
                <Link
                  key={organization.id}
                  href={`/dashboard/staff/organizations/${organization.id}`}
                  className="truncate hover:underline"
                >
                  {organization.name}
                </Link>
              ))}
              {user.organizations.length > 2 && (
                <span className="text-xs text-fg-muted">{t("moreOrganizations", { count: user.organizations.length - 2 })}</span>
              )}
            </div>
          ),
      }]
      : [{
        key: "organizationRole",
        header: t("columns.organizationRole"),
        accessor: (user: PlatformUser) => {
          const membership = user.organizations.find((organization) => organization.id === organizationId)
          return membership ? tRoles(membership.role) : null
        },
      }]),
    {
      key: "lastActiveAt",
      header: t("columns.lastActive"),
      sortable: true,
      accessor: (user) =>
        user.lastActiveAt
          ? <span className="whitespace-nowrap tabular-nums">{format.relativeTime(new Date(user.lastActiveAt))}</span>
          : <span className="text-fg-subtle">{t("never")}</span>,
    },
    {
      key: "aiCost",
      header: t("columns.aiCost"),
      caption: t("columns.thisMonthCaption"),
      sortable: true,
      accessor: (user) => <span className="tabular-nums">{format.number(user.aiCostThisMonthUsd, usdCost(user.aiCostThisMonthUsd))}</span>,
    },
    {
      key: "actions",
      header: "",
      accessor: (user) => (
        <Menu
          id={`platform-user-actions-${organizationId ?? "all"}-${user.id}`}
          align="end"
          trigger={{ variant: "ghost", size: "sm", square: true, icon: MoreHorizontal, "aria-label": t("actions.label", { name: user.name }) }}
          items={[
            user.blocked
              ? { id: "unblock", label: t("actions.unblock"), icon: ShieldCheck, onSelect: () => openAction(user) }
              // you can't block yourself (the API refuses it too)
              : { id: "block", label: t("actions.block"), icon: Ban, danger: true, disabled: user.id === currentUser?.id, onSelect: () => openAction(user) },
          ]}
        />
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
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBar
          id={organizationId === undefined ? "staff-users-search" : `staff-organization-${organizationId}-users-search`}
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
        <div className="w-52">
          <Select
            id={organizationId === undefined ? "staff-users-role" : `staff-organization-${organizationId}-users-role`}
            size="sm"
            prefix={t("rolePrefix")}
            value={role}
            onChange={(value) => {
              setRole(value as (typeof ROLES)[number] | typeof ANY)
              setQueryState({ page: 1 })
            }}
            options={[{ value: ANY, label: t("anyRole") }, ...ROLES.map((value) => ({ value, label: t(`roles.${value}`) }))]}
          />
        </div>
      </div>
      <Table
        columns={columns}
        data={users}
        rowKey={(user) => user.id}
        sorter={(sorter ?? "name") as TableSorter}
        onSortChange={(nextSorter) => setQueryState({ sorter: nextSorter, page: 1 })}
        pagination={pagination ?? undefined}
        onPageChange={(nextPage) => setQueryState({ page: nextPage })}
        emptyMessage={q || role !== ANY ? t("noMatch") : t("empty")}
        loading={showLoadingSkeleton}
      />
      <BlockReasonModal
        open={blockOpen}
        onClose={() => setBlockOpen(false)}
        title={acting ? t("blockModal.title", { name: acting.name }) : ""}
        description={t("blockModal.body")}
        confirmLabel={t("blockModal.confirm")}
        onConfirm={block}
      />
      <ConfirmModal
        open={unblockOpen}
        onClose={() => setUnblockOpen(false)}
        onConfirm={confirmUnblock}
        title={acting ? t("unblockModal.title", { name: acting.name }) : ""}
        confirmLabel={t("unblockModal.confirm")}
        confirmIcon={ShieldCheck}
        loading={unblocking}
        error={unblockFailed ? t("actionError") : undefined}
      >
        <p>{t("unblockModal.body")}</p>
      </ConfirmModal>
      <Toast toast={toast} onDismiss={dismissToast} />
    </>
  )
}
