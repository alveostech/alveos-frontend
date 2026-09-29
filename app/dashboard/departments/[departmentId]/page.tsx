"use client"

import { useEffect, useState } from "react"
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
import { Menu } from "@/app/_components/menu/Menu"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import {
  AddDepartmentMembersModal,
  type DepartmentMemberCandidate,
} from "@/app/_components/add-department-members-modal/AddDepartmentMembersModal"
import type { DepartmentUserPublicSchema } from "@/sdk/api"
import { useDepartment } from "./department-context"

type ListDepartmentUsersSorter = Parameters<
  typeof client.departments.listDepartmentUsers
>[0]["sorter"]

// Candidates for "Add members": one page of the organization's members — enough at MVP sizes.
const CANDIDATES_PAGE_SIZE = 100

// The layout has already loaded the department and checked access.
const DepartmentMembersPage = () => {
  const t = useTranslations("department")
  const tMembers = useTranslations("members")
  const tDepartmentRoles = useTranslations("manageUserDrawer.departmentRoles")
  const format = useFormatter()
  const { user: currentUser } = useSession()
  const { department, refreshMemberCount } = useDepartment()
  const [{ page, sorter }, setQueryState] = useTableQueryState()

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
  }, [department.id, page, sorter, reloadKey])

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
            .map(({ id, name, email }) => ({ id, name, email }))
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

  // After a change: reload the list, the candidates and the tab's member count.
  const reload = () => {
    setReloadKey((key) => key + 1)
    refreshMemberCount()
  }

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

  const changeRole = (member: DepartmentUserPublicSchema, role: DepartmentUserPublicSchema["role"]) =>
    runAction(() => client.departments.updateDepartmentUser({
      handler: { targetDepartmentId: department.id },
      userId: member.id,
      role,
    }))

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
      () => setRemoveOpen(false),
    )
  }

  const columns: TableColumn<DepartmentUserPublicSchema>[] = [
    {
      key: "name",
      header: tMembers("columns.name"),
      sortable: true,
      accessor: (member) => (
        <div className="flex flex-col">
          <span className="flex items-center gap-2 font-medium text-black dark:text-zinc-50">
            {member.name}
            {member.id === currentUser?.id && <Chip>{t("you")}</Chip>}
          </span>
          <span className="text-xs text-zinc-500">{member.email}</span>
        </div>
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
    {
      key: "actions",
      header: "",
      accessor: (member) => {
        // nobody changes their own department membership (the API refuses it too)
        const isSelf = member.id === currentUser?.id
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
                ? { id: "make-member", label: t("actions.makeMember"), icon: ShieldMinus, disabled: isSelf, onSelect: () => changeRole(member, "MEMBER") }
                : { id: "make-admin", label: t("actions.makeAdmin"), icon: ShieldCheck, disabled: isSelf, onSelect: () => changeRole(member, "ADMIN") },
              { id: "remove", label: t("actions.remove"), icon: UserMinus, danger: true, disabled: isSelf, onSelect: () => openRemove(member) },
            ]}
          />
        )
      },
    },
  ]

  return (
    <>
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

export default DepartmentMembersPage
