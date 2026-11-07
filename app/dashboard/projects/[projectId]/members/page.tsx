"use client"

import { useState } from "react"
import { MoreHorizontal, Plus, ShieldCheck, ShieldMinus, UserMinus } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { AddProjectMembersModal } from "@/app/_components/add-project-members-modal/AddProjectMembersModal"
import { Button } from "@/app/_components/button/Button"
import { Chip } from "@/app/_components/chip/Chip"
import { DepartmentChip } from "@/app/_components/department-chip/DepartmentChip"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { MemberStatus } from "@/app/_components/member-status/MemberStatus"
import { Menu } from "@/app/_components/menu/Menu"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { Table, type TableColumn, type TableSorter } from "@/app/_components/table/Table"
import { UserIdentity } from "@/app/_components/user-identity/UserIdentity"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDebouncedValue } from "@/app/_hooks/use-debounced-value"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useOrganizationDepartments } from "@/app/_hooks/use-organization-departments"
import { useOrganizationPeople } from "@/app/_hooks/use-organization-people"
import { notifyProjectsChanged } from "@/app/_lib/issues/project-events"
import type { ProjectMember, ProjectRole } from "@/app/_lib/issues/types"
import { useProjectMembers } from "@/app/_lib/issues/use-project-members"
import { useSession } from "@/app/_providers/session-provider"
import type { ProjectSummarySchema } from "@/sdk/api"
import client from "@/sdk/client"
import { useProject } from "../project-context"

/**
 * The project's members, like a department's team: list, add, change roles, remove. The project
 * always keeps at least one admin. Who supervises it and who sees it in each department come with
 * its Access settings.
 */
const ProjectMembersPage = () => {
  const t = useTranslations("project.members")
  const tProject = useTranslations("project")
  const tMembers = useTranslations("members")
  const format = useFormatter()
  const { project, canManage, showSaved } = useProject()
  // Adding and removing people can be open to every member; roles stay with the project's managers.
  const canChangeMembers = canManage || (project.myRole !== null && project.access.manageMembers === "MEMBERS")
  const { activeOrganizationId } = useSession()
  const [{ page, sorter }, setQueryState] = useTableQueryState()
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebouncedValue(search)
  const [version, setVersion] = useState(0)
  const { members, pagination, loading, error } = useProjectMembers(project.id, { page, sorter: sorter ?? undefined, search: debouncedSearch }, version)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const [addOpen, setAddOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  // Loaded up front: the modal must open with its list complete, so the button waits for it.
  const { people } = useOrganizationPeople(canChangeMembers && activeOrganizationId !== null, activeOrganizationId ?? 0)
  const { departments: organizationDepartments } = useOrganizationDepartments(canChangeMembers && activeOrganizationId !== null, activeOrganizationId ?? 0)

  // Kept apart from the open flag, so the modal keeps its content through the exit animation.
  const [removedMember, setRemovedMember] = useState<ProjectMember | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)

  const adminCount = project.members.filter((member) => member.role === "ADMIN").length
  const candidates = (people ?? []).filter((person) => !project.members.some(({ id }) => id === person.id))
  const wholeDepartments = project.access.wholeDepartment
    ? (organizationDepartments ?? []).filter(({ id }) => candidates.some(({ departments }) => departments.some((department) => department.id === id)))
    : undefined

  const changeMembers = async(call: () => Promise<{ status: number, data: unknown }>) => {
    setSaving(true)
    setSaveFailed(false)
    const saved = await call().catch(() => null)
    setSaving(false)
    if (saved?.status !== 200) {
      setSaveFailed(true)
      return false
    }
    showSaved(saved.data as ProjectSummarySchema)
    setVersion((current) => current + 1)
    // e.g. someone who left no longer lists it among their projects
    notifyProjectsChanged()
    return true
  }

  const handler = { targetProjectId: project.id }

  const changeRole = (member: ProjectMember, role: ProjectRole) =>
    void changeMembers(() => client.projects.updateProjectMember({ handler, userId: member.id, role }))

  const openRemove = (member: ProjectMember) => {
    setRemovedMember(member)
    setRemoveOpen(true)
  }

  const confirmRemove = async() => {
    if (removedMember && await changeMembers(() => client.projects.removeProjectMember({ handler, userId: removedMember.id }))) {
      setRemoveOpen(false)
    }
  }

  const columns: TableColumn<ProjectMember>[] = [
    {
      key: "name",
      header: tMembers("columns.name"),
      sortable: true,
      accessor: (member) => <UserIdentity name={member.name} email={member.email} avatarColor={member.avatarColor} />,
    },
    {
      key: "department",
      header: t("columns.department"),
      accessor: (member) => (
        <span className="flex flex-wrap gap-1">
          {member.departments.map((department) => <DepartmentChip key={department.id} department={department} />)}
        </span>
      ),
    },
    {
      key: "role",
      header: t("columns.role"),
      accessor: (member) => <Chip tone={member.role === "ADMIN" ? "accent" : "default"}>{t(`roles.${member.role}`)}</Chip>,
    },
    {
      key: "issues",
      header: t("columns.issues"),
      accessor: (member) => <span className="tabular-nums">{format.number(member.issues.OPEN + member.issues.WAITING)}</span>,
    },
    {
      key: "late",
      header: t("columns.late"),
      accessor: (member) =>
        member.late > 0 ? (
          <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs font-medium tabular-nums text-red-700 dark:bg-red-500/15 dark:text-red-300">
            {format.number(member.late)}
          </span>
        ) : (
          <span aria-label={t("noneLate")}>—</span>
        ),
    },
    {
      key: "blocked",
      header: tMembers("columns.status"),
      accessor: (member) => <MemberStatus blocked={member.blocked} accountCompleted={member.accountCompleted} />,
    },
    ...(!canChangeMembers ? [] : [{
      key: "actions",
      header: "",
      accessor: (member: ProjectMember) => {
        // the project never loses its last admin
        const lastAdmin = member.role === "ADMIN" && adminCount <= 1
        return (
          <Menu
            id={`project-member-actions-${member.id}`}
            align="end"
            trigger={{
              variant: "ghost",
              size: "sm",
              square: true,
              icon: MoreHorizontal,
              "aria-label": t("actions.label", { name: member.name }),
            }}
            items={[
              ...(!canManage ? [] : [member.role === "ADMIN"
                ? { id: "make-member", label: t("actions.makeMember"), icon: ShieldMinus, disabled: lastAdmin, onSelect: () => changeRole(member, "MEMBER") }
                : { id: "make-admin", label: t("actions.makeAdmin"), icon: ShieldCheck, onSelect: () => changeRole(member, "ADMIN") }]),
              { id: "remove", label: t("actions.remove"), icon: UserMinus, danger: true, disabled: lastAdmin, onSelect: () => openRemove(member) },
            ]}
          />
        )
      },
    }]),
  ]

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBar
          id="project-members-search"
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
        {canChangeMembers && (
          <Button size="sm" variant="accent" icon={Plus} loading={people === null} onClick={() => setAddOpen(true)} className="ml-auto">
            {t("addMembers")}
          </Button>
        )}
      </div>

      {saveFailed && !addOpen && !removeOpen && <p className="mb-4 text-sm text-red-600 dark:text-red-400">{tProject("saveError")}</p>}

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        {/* As wide as when the side cards sat at the right edge: their column stays, empty. */}
        <div className="min-w-0 flex-1">
          {error ? (
            <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
          ) : members === null || pagination === null ? (
            showLoadingSkeleton && <Skeleton count={4} />
          ) : (
            <Table
              columns={columns}
              data={members}
              rowKey={(member) => member.id}
              sorter={sorter as TableSorter | undefined}
              onSortChange={(nextSorter) => setQueryState({ sorter: nextSorter, page: 1 })}
              pagination={pagination}
              onPageChange={(nextPage) => setQueryState({ page: nextPage })}
              loading={showLoadingSkeleton}
              emptyMessage={debouncedSearch ? t("noMatch") : t("empty")}
            />
          )}
        </div>
        <div aria-hidden className="hidden xl:block xl:w-96 xl:shrink-0" />
      </div>

      <AddProjectMembersModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        candidates={candidates}
        departments={wholeDepartments}
        defaultRole={project.access.defaultRole}
        saving={saving}
        error={saveFailed && tProject("saveError")}
        onAdd={(added, role) => {
          void changeMembers(() => client.projects.addProjectMembers({
            handler,
            members: added.map(({ id }) => ({ userId: id, role })),
          })).then((saved) => {
            if (saved) {
              setAddOpen(false)
            }
          })
        }}
      />
      <ConfirmModal
        open={removeOpen}
        onClose={() => setRemoveOpen(false)}
        onConfirm={() => void confirmRemove()}
        loading={saving}
        error={saveFailed && tProject("saveError")}
        title={t("removeModal.title", { name: removedMember?.name ?? "", project: project.name })}
        confirmLabel={t("removeModal.confirm")}
        confirmIcon={UserMinus}
        variant="danger"
      >
        <p>{t("removeModal.body")}</p>
      </ConfirmModal>
    </>
  )
}

export default ProjectMembersPage
