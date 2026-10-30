"use client"

import { useEffect, useMemo, useState } from "react"
import { Ban, CircleCheck, MoreHorizontal, Plus, Send, User, UserCog, UserMinus } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { Table, TableColumn, TablePagination, TableSorter } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Chip } from "@/app/_components/chip/Chip"
import { DepartmentDot } from "@/app/_components/department-chip/DepartmentChip"
import { mockUserOpenIssues } from "@/app/_lib/issues/user-access-mock"
import { userProjects, useProjects } from "@/app/_lib/issues/use-projects"
import { UserIdentity } from "@/app/_components/user-identity/UserIdentity"
import { MemberStatus } from "@/app/_components/member-status/MemberStatus"
import { Menu } from "@/app/_components/menu/Menu"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { RemovePersonModal } from "@/app/_components/remove-person-modal/RemovePersonModal"
import { ManageUserDrawer } from "@/app/_components/manage-user-drawer/ManageUserDrawer"
import { AddUserModal } from "@/app/_components/add-user-modal/AddUserModal"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { Button } from "@/app/_components/button/Button"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { Select } from "@/app/_components/input/Select"
import { useOrganizationDepartments } from "@/app/_hooks/use-organization-departments"
import { useOrganizationSummary } from "../_summary/summary-context"
import type { OrganizationUserPublicSchema } from "@/sdk/api"

type ListOrganizationUsersSorter = Parameters<
  typeof client.organizations.listOrganizationUsers
>[0]["sorter"]

// "revoke" removes someone who never completed their invite (the API then deletes their pending account)
type UserDialog = { kind: "block" | "remove" | "revoke", user: OrganizationUserPublicSchema }

const ROLES = ["ADMIN", "MEMBER"] as const
const ANY = "any"

const OrganizationUsersPage = () => {
  const t = useTranslations("organization.users")
  const tMembers = useTranslations("members")
  const tRoles = useTranslations("common.roles")
  const format = useFormatter()
  const { user: currentUser, memberships, activeOrganizationId } = useSession()
  const { projects: organizationProjects } = useProjects("organization")
  const { refreshSummary } = useOrganizationSummary()
  const [{ page, sorter }, setQueryState] = useTableQueryState()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [users, setUsers] = useState<OrganizationUserPublicSchema[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  // Kept apart from the open flag, so the modal keeps its content through the exit animation.
  const [dialog, setDialog] = useState<UserDialog | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState(false)
  const [managedUser, setManagedUser] = useState<OrganizationUserPublicSchema | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const { toast, show: showToast, dismiss: dismissToast } = useToast()

  // Toolbar state — UI only for now, not applied to the listing (see the toolbar below).
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState(ANY)
  const [departmentFilter, setDepartmentFilter] = useState(ANY)
  // Also feeds the Add user modal, so it opens with its department list already there.
  const { departments: departmentOptions, error: departmentOptionsError } = useOrganizationDepartments(
    activeOrganizationId !== null,
    activeOrganizationId ?? 0,
  )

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
  }, [activeOrganizationId, page, sorter, reloadKey])

  // No sort picked: the current user first, then org admins, then members — within
  // the loaded page, keeping the API's order inside each group.
  const sortedUsers = useMemo(() => {
    if (sorter) {
      return users
    }
    const rank = (user: OrganizationUserPublicSchema) =>
      user.id === currentUser?.id ? 0 : user.role === "ADMIN" ? 1 : 2
    return [...users].sort((a, b) => rank(a) - rank(b))
  }, [users, sorter, currentUser?.id])

  const openDialog = (kind: UserDialog["kind"], user: OrganizationUserPublicSchema) => {
    setDialog({ kind, user })
    setActionError(false)
    setDialogOpen(true)
  }

  const closeDialog = () => setDialogOpen(false)

  // Remove has its own modal; block and revoke share the confirm one.
  const confirmKind = dialog && dialog.kind !== "remove" ? dialog.kind : null
  const organizationName = memberships.find((membership) => membership.organizationId === activeOrganizationId)?.organization.name ?? ""
  // whoever can take over a removed person's work: the active people on this page
  const assignees = users.filter((user) => user.id !== dialog?.user.id && user.accountCompleted && !user.blocked)

  // After a change: reload the list and the layout's summary counts.
  const reload = () => {
    setReloadKey((key) => key + 1)
    refreshSummary()
  }

  const openDrawer = (user: OrganizationUserPublicSchema) => {
    setManagedUser(user)
    setDrawerOpen(true)
  }

  const closeDrawer = () => setDrawerOpen(false)

  // Block and remove go through a confirmation; unblock doesn't, so it runs without the modal.
  const runAction = (request: () => Promise<{ status: number }>, onDone?: () => void) => {
    setActionLoading(true)
    setActionError(false)
    void request()
      .then(({ status }) => {
        if (status !== 200) {
          setActionError(true)
          return
        }
        onDone?.()
        reload()
      })
      .catch(() => setActionError(true))
      .finally(() => setActionLoading(false))
  }

  const confirmDialog = () => {
    if (!dialog || activeOrganizationId === null) {
      return
    }
    const handler = { targetOrganizationId: activeOrganizationId }
    const userId = dialog.user.id
    runAction(
      () => dialog.kind === "block"
        ? client.organizations.updateOrganizationUser({ handler, userId, blocked: true })
        : client.organizations.removeOrganizationUser({ handler, userId }),
      closeDialog,
    )
  }

  const resendInvite = (user: OrganizationUserPublicSchema) => {
    if (activeOrganizationId === null) {
      return
    }
    runAction(
      () => client.organizations.resendOrganizationInvite({ handler: { targetOrganizationId: activeOrganizationId }, userId: user.id }),
      () => showToast(t("inviteResent", { email: user.email })),
    )
  }

  const unblock = (user: OrganizationUserPublicSchema) => {
    if (activeOrganizationId === null) {
      return
    }
    runAction(() => client.organizations.updateOrganizationUser({
      handler: { targetOrganizationId: activeOrganizationId },
      userId: user.id,
      blocked: false,
    }))
  }

  const columns: TableColumn<OrganizationUserPublicSchema>[] = [
    {
      key: "name",
      header: t("columns.person"),
      sortable: true,
      accessor: (user) => (
        <UserIdentity
          name={user.name}
          email={user.email}
          avatarColor={user.avatarColor}
          badge={user.id === currentUser?.id && <Chip>{t("you")}</Chip>}
        />
      ),
    },
    {
      key: "role",
      header: t("columns.organizationRole"),
      accessor: (user) => (
        <span className={user.role === "ADMIN" ? "font-medium text-black dark:text-zinc-50" : "text-zinc-700 dark:text-zinc-300"}>
          {t(`orgRoles.${user.role}`)}
        </span>
      ),
    },
    {
      key: "departments",
      header: t("columns.departments"),
      accessor: (user) => {
        if (user.departments.length === 0) {
          // org admins see every department anyway; a member with none can't see any
          return user.role === "ADMIN"
            ? <span className="text-zinc-500">{t("allDepartments")}</span>
            : <span className="text-amber-700 dark:text-amber-400">{t("noDepartments")}</span>
        }
        return (
          <div className="flex flex-wrap gap-1">
            {user.departments.map((department) => (
              // a borderless pill, lighter than a Chip
              <span
                key={department.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/[.05] px-2.5 py-0.5 text-xs whitespace-nowrap text-zinc-700 dark:bg-white/[.08] dark:text-zinc-300"
              >
                <DepartmentDot departmentId={department.id} />
                {department.name}
                {department.role === "ADMIN" && (
                  <span>
                    · <span className="font-semibold text-black dark:text-zinc-50">{t("departmentAdmin")}</span>
                  </span>
                )}
              </span>
            ))}
          </div>
        )
      },
    },
    // no project membership or assignment counts in the API yet: mock figures, as in the drawer
    {
      key: "projects",
      header: t("columns.projects"),
      accessor: (user) => <span className="tabular-nums">{format.number(userProjects(organizationProjects ?? [], user.id).member.length)}</span>,
    },
    {
      key: "openIssues",
      header: t("columns.openIssues"),
      accessor: (user) => <span className="tabular-nums">{format.number(mockUserOpenIssues(user.id))}</span>,
    },
    {
      key: "blocked",
      header: tMembers("columns.status"),
      accessor: (user) => <MemberStatus blocked={user.blocked} accountCompleted={user.accountCompleted} />,
    },
    {
      key: "creationTimestamp",
      header: tMembers("columns.joined"),
      accessor: (user) => format.dateTime(new Date(user.creationTimestamp), NUMERIC_DATE),
      sortable: true,
    },
    {
      key: "actions",
      header: "",
      accessor: (user) => {
        // you can't block or remove yourself (the API refuses it too)
        const isSelf = user.id === currentUser?.id
        return (
          // the row opens the drawer: keep the menu's clicks and keys from reaching it
          <div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
            <Menu
              id={`user-actions-${user.id}`}
              align="end"
              trigger={{
                variant: "ghost",
                size: "sm",
                square: true,
                icon: MoreHorizontal,
                "aria-label": t("actions.label", { name: user.name }),
              }}
              items={
                user.accountCompleted
                  ? [
                      { id: "manage", label: t("actions.manage"), icon: UserCog, onSelect: () => openDrawer(user) },
                      user.blocked
                        ? { id: "unblock", label: t("actions.unblock"), icon: CircleCheck, disabled: isSelf, onSelect: () => unblock(user) }
                        : { id: "block", label: t("actions.block"), icon: Ban, disabled: isSelf, onSelect: () => openDialog("block", user) },
                      { id: "remove", label: t("actions.remove"), icon: User, danger: true, disabled: isSelf, onSelect: () => openDialog("remove", user) },
                    ]
                  : [
                      { id: "manage", label: t("actions.manage"), icon: UserCog, onSelect: () => openDrawer(user) },
                      { id: "resend", label: t("actions.resendInvite"), icon: Send, onSelect: () => resendInvite(user) },
                      { id: "revoke", label: t("actions.revokeInvite"), icon: UserMinus, danger: true, onSelect: () => openDialog("revoke", user) },
                    ]
              }
            />
          </div>
        )
      },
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
      {/* an unblock failure has no modal to show it in */}
      {/* the page header is shared by both tabs, so tab actions sit in a toolbar above the table */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {/* UI only: search and filters aren't applied yet — they need a shared filter pattern
            in Table + CrudMixin first (see the KB's table guide) */}
        <SearchBar
          id="organization-users-search"
          size="sm"
          shortcut={false}
          placeholder={t("toolbar.searchPlaceholder")}
          value={search}
          onChange={setSearch}
          className="w-72"
        />
        <div className="w-56">
          <Select
            id="organization-users-department-filter"
            size="sm"
            prefix={t("toolbar.departmentPrefix")}
            value={departmentFilter}
            onChange={setDepartmentFilter}
            options={[
              { value: ANY, label: t("toolbar.any") },
              ...(departmentOptions ?? []).map(({ id, name }) => ({ value: String(id), label: name })),
            ]}
          />
        </div>
        <div className="w-44">
          <Select
            id="organization-users-role-filter"
            size="sm"
            prefix={t("toolbar.rolePrefix")}
            value={roleFilter}
            onChange={setRoleFilter}
            options={[
              { value: ANY, label: t("toolbar.any") },
              ...ROLES.map((role) => ({ value: role, label: tRoles(role) })),
            ]}
          />
        </div>
        <Button
          size="sm"
          icon={Plus}
          onClick={() => setAddOpen(true)}
          loading={departmentOptions === null && !departmentOptionsError}
          className="ml-auto"
        >
          {t("addUser")}
        </Button>
      </div>
      {actionError && !dialogOpen && (
        <p className="mb-3 text-sm text-red-600 dark:text-red-400">{t("actionError")}</p>
      )}
      <Table
        columns={columns}
        data={sortedUsers}
        rowKey={(user) => user.id}
        sorter={sorter as TableSorter | undefined}
        onSortChange={(nextSorter) => setQueryState({ sorter: nextSorter, page: 1 })}
        pagination={pagination ?? undefined}
        onPageChange={(nextPage) => setQueryState({ page: nextPage })}
        emptyMessage={t("empty")}
        loading={showLoadingSkeleton}
        onRowClick={openDrawer}
      />
      <ConfirmModal
        open={dialogOpen && confirmKind !== null}
        onClose={closeDialog}
        onConfirm={confirmDialog}
        title={confirmKind && dialog ? t(`${confirmKind}Modal.title`, { name: dialog.user.name }) : ""}
        confirmLabel={confirmKind ? t(`${confirmKind}Modal.confirm`) : undefined}
        confirmIcon={dialog?.kind === "block" ? Ban : UserMinus}
        variant="danger"
        loading={actionLoading}
        error={actionError ? t("actionError") : undefined}
      >
        {confirmKind && <p>{t(`${confirmKind}Modal.body`)}</p>}
      </ConfirmModal>
      <RemovePersonModal
        open={dialogOpen && dialog?.kind === "remove"}
        onClose={closeDialog}
        onConfirm={confirmDialog}
        person={dialog?.kind === "remove" ? dialog.user : null}
        organizationName={organizationName}
        assignees={assignees}
        loading={actionLoading}
        error={actionError}
      />
      {activeOrganizationId !== null && (
        <AddUserModal
          open={addOpen}
          onClose={() => setAddOpen(false)}
          organizationId={activeOrganizationId}
          departments={departmentOptions ?? []}
          onInvited={(results) => {
            reload()
            if (results.length > 1) {
              showToast(t("invitesSent", { count: results.length }))
              return
            }
            const [{ status, email }] = results
            showToast(status === "INVITED" ? t("inviteSent", { email }) : t("memberAdded", { email }))
          }}
        />
      )}
      {activeOrganizationId !== null && (
        <ManageUserDrawer
          open={drawerOpen}
          onClose={closeDrawer}
          user={managedUser}
          organizationId={activeOrganizationId}
          departments={departmentOptions ?? []}
          isSelf={managedUser?.id === currentUser?.id}
          onSaved={() => {
            closeDrawer()
            reload()
          }}
          // the drawer hands access changes back to the page's own confirm/unblock flow
          onBlock={(user) => {
            closeDrawer()
            openDialog("block", user)
          }}
          onUnblock={(user) => {
            closeDrawer()
            unblock(user)
          }}
          onRemove={(user) => {
            closeDrawer()
            openDialog("remove", user)
          }}
        />
      )}
      <Toast toast={toast} onDismiss={dismissToast} />
    </>
  )
}

export default OrganizationUsersPage
