"use client"

import { useEffect, useMemo, useState } from "react"
import { MoreHorizontal, Plus, ShieldCheck, ShieldMinus, UserMinus } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import { NUMERIC_DATE } from "@/i18n/config"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { Table, TableColumn, TablePagination, TableSorter } from "@/app/_components/table/Table"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Button } from "@/app/_components/button/Button"
import { Chip } from "@/app/_components/chip/Chip"
import { PersonChip } from "@/app/_components/person-chip/PersonChip"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { UserIdentity } from "@/app/_components/user-identity/UserIdentity"
import { MemberStatus } from "@/app/_components/member-status/MemberStatus"
import { Menu } from "@/app/_components/menu/Menu"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import {
  AddDepartmentMembersModal,
  type DepartmentMemberCandidate,
} from "@/app/_components/add-department-members-modal/AddDepartmentMembersModal"
import type { DepartmentSchema, DepartmentUserPublicSchema } from "@/sdk/api"

type ListDepartmentUsersSorter = Parameters<
  typeof client.departments.listDepartmentUsers
>[0]["sorter"]

// Candidates for "Add members": one page of the organization's members — enough at MVP sizes.
const CANDIDATES_PAGE_SIZE = 100
// Read to find the department's admins: one page — enough at MVP sizes.
const ADMINS_PAGE_SIZE = 100

// The API counts open issues but can't sort by them: sorted on the client, so only within the
// loaded page, and never sent to listDepartmentUsers.
const OPEN_ISSUES_KEY = "openIssueCount"

type DepartmentMembersManagerProps = {
  /** Already loaded, and the current user's access already checked. */
  department: DepartmentSchema
  /** Called after members are added or removed, e.g. to update a member count elsewhere. */
  onMembersChanged?: () => void
  /** Shows who the department's admins are, and what each role can do, above the list. */
  showAdmins?: boolean
  /** Keeps a project's Team tab width: the table leaves an empty side column on wide screens. */
  narrowTable?: boolean
}

/**
 * A department's members: list, add, change roles, remove. The department
 * always keeps at least one admin: the last one can't be demoted or removed.
 */
export const DepartmentMembersManager = ({ department, onMembersChanged, showAdmins = false, narrowTable = false }: DepartmentMembersManagerProps) => {
  const t = useTranslations("department")
  const tMembers = useTranslations("members")
  const tDepartmentRoles = useTranslations("manageUserDrawer.departmentRoles")
  const tAdmins = useTranslations("departmentMembersManager")
  const format = useFormatter()
  const { user: currentUser, memberships, refresh: refreshSession } = useSession()
  // An org admin's rights don't come from the department: they can change their own membership too.
  const isOrganizationAdmin = memberships.some(({ organizationId, role }) => organizationId === department.organizationId && role === "ADMIN")
  const [{ page, sorter }, setQueryState] = useTableQueryState()

  // null while loading, or if loading failed: the last-admin guard then stays off.
  const [admins, setAdmins] = useState<DepartmentUserPublicSchema[] | null>(null)

  const [loadingMembers, setLoadingMembers] = useState(true)
  const [members, setMembers] = useState<DepartmentUserPublicSchema[]>([])
  const [pagination, setPagination] = useState<TablePagination | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const showTableLoading = useDelayedFlag(loadingMembers, 1000)

  // Loaded up front so the Add members modal opens with its list already there.
  const [candidates, setCandidates] = useState<DepartmentMemberCandidate[] | null>(null)
  const [addOpen, setAddOpen] = useState(false)

  // Kept apart from the open flag, so the modal keeps its content through the exit animation.
  const [removedMember, setRemovedMember] = useState<DepartmentUserPublicSchema | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [actionError, setActionError] = useState(false)

  // Toolbar search — UI only for now, not applied to the listing (see the toolbar below).
  const [search, setSearch] = useState("")

  const sortsByOpenIssues = sorter === OPEN_ISSUES_KEY || sorter === `-${OPEN_ISSUES_KEY}`
  const apiSorter = sortsByOpenIssues ? null : sorter

  const sortedMembers = useMemo(() => {
    if (sortsByOpenIssues) {
      const direction = sorter === `-${OPEN_ISSUES_KEY}` ? -1 : 1
      return [...members].sort((a, b) => direction * (a.openIssueCount - b.openIssueCount))
    }
    if (sorter) {
      return members
    }
    // No sort picked: the current user first, then admins, then members — within
    // the loaded page, keeping the API's order inside each group.
    const rank = (member: DepartmentUserPublicSchema) =>
      member.id === currentUser?.id ? 0 : member.role === "ADMIN" ? 1 : 2
    return [...members].sort((a, b) => rank(a) - rank(b))
  }, [members, sorter, sortsByOpenIssues, currentUser?.id])

  useEffect(() => {
    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setLoadingMembers(true)
        return client.departments.listDepartmentUsers({
          handler: { targetDepartmentId: department.id },
          page,
          sorter: (apiSorter ?? undefined) as ListDepartmentUsersSorter,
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
  }, [department.id, page, apiSorter, reloadKey])

  useEffect(() => {
    let cancelled = false

    void client.organizations
      .listOrganizationUsers({
        handler: { targetOrganizationId: department.organizationId },
        nItems: CANDIDATES_PAGE_SIZE,
        sorter: "name",
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        // organization members who aren't in this department yet
        setCandidates(status === 200
          ? data.items
            .filter((user) => !user.departments.some(({ id }) => id === department.id))
            .map(({ id, name, email, departments }) => ({
              id,
              name,
              email,
              departments: departments.map((other) => ({ id: other.id, name: other.name })),
            }))
          : [])
      })
      .catch(() => {
        if (!cancelled) {
          setCandidates([])
        }
      })

    return () => {
      cancelled = true
    }
  }, [department.id, department.organizationId, reloadKey])

  useEffect(() => {
    let cancelled = false

    void client.departments
      .listDepartmentUsers({
        handler: { targetDepartmentId: department.id },
        nItems: ADMINS_PAGE_SIZE,
        sorter: "name",
      })
      .then(({ status, data }) => {
        if (!cancelled) {
          setAdmins(status === 200 ? data.items.filter((member) => member.role === "ADMIN") : null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAdmins(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [department.id, reloadKey])

  // After a change: reload the list, the admins, the candidates and the member count; after a change to
  // the current user, the session too, which holds their department roles.
  const reload = (member?: DepartmentUserPublicSchema) => {
    setReloadKey((key) => key + 1)
    onMembersChanged?.()
    if (member?.id === currentUser?.id) {
      refreshSession()
    }
  }

  const runAction = (request: () => Promise<{ status: number }>, member: DepartmentUserPublicSchema, onDone?: () => void) => {
    setActionLoading(true)
    setActionError(false)
    void request()
      .then(({ status }) => {
        if (status !== 200) {
          setActionError(true)
          return
        }
        onDone?.()
        reload(member)
      })
      .catch(() => setActionError(true))
      .finally(() => setActionLoading(false))
  }

  const changeRole = (member: DepartmentUserPublicSchema, role: DepartmentUserPublicSchema["role"]) =>
    runAction(() => client.departments.updateDepartmentUser({
      handler: { targetDepartmentId: department.id },
      userId: member.id,
      role,
    }), member)

  const openRemove = (member: DepartmentUserPublicSchema) => {
    setRemovedMember(member)
    setActionError(false)
    setRemoveOpen(true)
  }

  const confirmRemove = () => {
    if (!removedMember) {
      return
    }
    runAction(
      () => client.departments.removeDepartmentUser({
        handler: { targetDepartmentId: department.id },
        userId: removedMember.id,
      }),
      removedMember,
      () => setRemoveOpen(false),
    )
  }

  const columns: TableColumn<DepartmentUserPublicSchema>[] = [
    {
      key: "name",
      header: tMembers("columns.name"),
      sortable: true,
      accessor: (member) => (
        <UserIdentity
          name={member.name}
          email={member.email}
          avatarColor={member.avatarColor}
          badge={member.id === currentUser?.id && <Chip>{t("you")}</Chip>}
        />
      ),
    },
    {
      key: "role",
      header: t("columns.role"),
      accessor: (member) => (
        <Chip tone={member.role === "ADMIN" ? "accent" : "default"}>{tDepartmentRoles(member.role)}</Chip>
      ),
    },
    {
      key: OPEN_ISSUES_KEY,
      header: t("columns.openIssues"),
      sortable: true,
      accessor: (member) => {
        const count = member.openIssueCount
        return count > 0
          ? <span className="tabular-nums">{format.number(count)}</span>
          : <span className="text-zinc-500 dark:text-zinc-600">—</span>
      },
    },
    {
      key: "blocked",
      header: tMembers("columns.status"),
      accessor: (member) => (
        <MemberStatus blocked={member.blocked} accountCompleted={member.accountCompleted} />
      ),
    },
    {
      key: "creationTimestamp",
      header: tMembers("columns.joined"),
      accessor: (member) => format.dateTime(new Date(member.creationTimestamp), NUMERIC_DATE),
      sortable: true,
    },
    {
      key: "actions",
      header: "",
      accessor: (member) => {
        // nobody changes their own department membership, except an org admin (the API applies the same rule)
        const lockedSelf = member.id === currentUser?.id && !isOrganizationAdmin
        // the department never loses its last admin
        const lastAdmin = member.role === "ADMIN" && admins !== null && admins.length <= 1
        const locked = lockedSelf || lastAdmin
        return (
          <Menu
            id={`department-member-actions-${member.id}`}
            align="end"
            trigger={{
              variant: "ghost",
              size: "sm",
              square: true,
              icon: MoreHorizontal,
              "aria-label": t("actions.label", { name: member.name }),
            }}
            items={[
              member.role === "ADMIN"
                ? { id: "make-member", label: t("actions.makeMember"), icon: ShieldMinus, disabled: locked, onSelect: () => changeRole(member, "MEMBER") }
                : { id: "make-admin", label: t("actions.makeAdmin"), icon: ShieldCheck, disabled: lockedSelf, onSelect: () => changeRole(member, "ADMIN") },
              { id: "remove", label: t("actions.remove"), icon: UserMinus, danger: true, disabled: locked, onSelect: () => openRemove(member) },
            ]}
          />
        )
      },
    },
  ]

  return (
    <>
      {showAdmins && (
        <div className="mb-4">
          <SectionCard
            title={tAdmins("admins")}
            meta={admins !== null && tAdmins("adminCount", { count: admins.length })}
          >
            {admins !== null && (
              admins.length === 0 ? (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">{tAdmins("noAdmins")}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {admins.map((admin) => (
                    <PersonChip
                      key={admin.id}
                      name={admin.name}
                      label={admin.id === currentUser?.id ? tAdmins("you", { name: admin.name }) : undefined}
                    />
                  ))}
                </div>
              )
            )}
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              {tAdmins.rich("roles", { b: (chunks) => <b className="font-medium text-zinc-800 dark:text-zinc-200">{chunks}</b> })}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">{tAdmins("lastAdmin")}</p>
          </SectionCard>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        {/* UI only: search isn't applied yet — it needs a shared filter pattern
            in Table + CrudMixin first (see the KB's table guide) */}
        <SearchBar
          id="department-members-search"
          size="sm"
          shortcut={false}
          placeholder={t("toolbar.searchPlaceholder")}
          value={search}
          onChange={setSearch}
          className="w-72"
        />
        <Button
          size="sm"
          variant="accent"
          icon={Plus}
          onClick={() => setAddOpen(true)}
          loading={candidates === null}
          className="ml-auto"
        >
          {t("addMembers")}
        </Button>
      </div>

      {/* a role change has no modal to show its failure in */}
      {actionError && !removeOpen && (
        <p className="mb-3 text-sm text-red-600 dark:text-red-400">{t("actionError")}</p>
      )}

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <div className="min-w-0 flex-1">
          {loadingMembers && pagination === null ? (
            showTableLoading && <Skeleton count={4} />
          ) : (
            <Table
              columns={columns}
              data={sortedMembers}
              rowKey={(member) => member.id}
              sorter={sorter as TableSorter | undefined}
              onSortChange={(nextSorter) => setQueryState({ sorter: nextSorter, page: 1 })}
              pagination={pagination ?? undefined}
              onPageChange={(nextPage) => setQueryState({ page: nextPage })}
              emptyMessage={t("empty")}
              loading={showTableLoading}
            />
          )}
        </div>
        {narrowTable && <div aria-hidden className="hidden xl:block xl:w-96 xl:shrink-0" />}
      </div>

      <AddDepartmentMembersModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        departmentId={department.id}
        candidates={candidates ?? []}
        onAdded={() => {
          setAddOpen(false)
          reload()
        }}
      />
      <ConfirmModal
        open={removeOpen}
        onClose={() => setRemoveOpen(false)}
        onConfirm={confirmRemove}
        title={t("removeModal.title", { name: removedMember?.name ?? "", department: department.name })}
        confirmLabel={t("removeModal.confirm")}
        confirmIcon={UserMinus}
        variant="danger"
        loading={actionLoading}
        error={actionError ? t("actionError") : undefined}
      >
        <p>{t("removeModal.body")}</p>
      </ConfirmModal>
    </>
  )
}
