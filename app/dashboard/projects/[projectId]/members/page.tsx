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
import { SupervisionCard, WhoSeesItCard } from "@/app/_components/project-audience/ProjectAudienceCards"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { Table, type TableColumn, type TableSorter } from "@/app/_components/table/Table"
import { UserIdentity } from "@/app/_components/user-identity/UserIdentity"
import { toDateKey } from "@/app/_lib/issues/my-work"
import { MOCK_PEOPLE, mockProjectAudience } from "@/app/_lib/issues/people-mock"
import type { ProjectMember, ProjectRole } from "@/app/_lib/issues/types"
import { useProject } from "../project-context"

const PAGE_SIZE = 20

/**
 * The project's members, like a department's team: list, add, change roles, remove. The
 * project always keeps at least one admin. In memory only until the API has projects.
 */
const ProjectMembersPage = () => {
  const t = useTranslations("project.members")
  const tMembers = useTranslations("members")
  const format = useFormatter()
  const { project, updateProject } = useProject()
  const [{ page, sorter }, setQueryState] = useTableQueryState()
  const [search, setSearch] = useState("")
  const [addOpen, setAddOpen] = useState(false)

  // Kept apart from the open flag, so the modal keeps its content through the exit animation.
  const [removedMember, setRemovedMember] = useState<ProjectMember | null>(null)
  const [removeOpen, setRemoveOpen] = useState(false)

  const { members } = project
  const audience = mockProjectAudience(members, project.leadDepartment.id)
  const adminCount = members.filter((member) => member.role === "ADMIN").length
  const candidates = MOCK_PEOPLE.filter((person) => !members.some(({ id }) => id === person.id))
  const wholeDepartments = project.access.wholeDepartment
    ? [...new Map(candidates.map(({ department }) => [department.id, department])).values()]
    : undefined

  const query = search.trim().toLowerCase()
  const matches = members.filter(
    (member) => member.name.toLowerCase().includes(query) || member.email.toLowerCase().includes(query),
  )
  const sortKey = sorter?.replace(/^-/, "")
  const descending = sorter?.startsWith("-") ? -1 : 1
  const sorted = sortKey === "name"
    ? [...matches].sort((a, b) => a.name.localeCompare(b.name) * descending)
    : matches
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const rows = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const setMembers = (next: ProjectMember[]) => updateProject({ ...project, members: next })

  const changeRole = (member: ProjectMember, role: ProjectRole) =>
    setMembers(members.map((candidate) => (candidate.id === member.id ? { ...candidate, role } : candidate)))

  const openRemove = (member: ProjectMember) => {
    setRemovedMember(member)
    setRemoveOpen(true)
  }

  const confirmRemove = () => {
    if (removedMember) {
      setMembers(members.filter(({ id }) => id !== removedMember.id))
    }
    setRemoveOpen(false)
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
      accessor: (member) => <DepartmentChip department={member.department} />,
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
    {
      key: "actions",
      header: "",
      accessor: (member) => {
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
              member.role === "ADMIN"
                ? { id: "make-member", label: t("actions.makeMember"), icon: ShieldMinus, disabled: lastAdmin, onSelect: () => changeRole(member, "MEMBER") }
                : { id: "make-admin", label: t("actions.makeAdmin"), icon: ShieldCheck, onSelect: () => changeRole(member, "ADMIN") },
              { id: "remove", label: t("actions.remove"), icon: UserMinus, danger: true, disabled: lastAdmin, onSelect: () => openRemove(member) },
            ]}
          />
        )
      },
    },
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
        <Button size="sm" icon={Plus} onClick={() => setAddOpen(true)} className="ml-auto">
          {t("addMembers")}
        </Button>
      </div>

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        {/* Takes the room left by the cards, which sit at the right edge under "Add members". */}
        <div className="min-w-0 flex-1">
          <Table
            columns={columns}
            data={rows}
            rowKey={(member) => member.id}
            sorter={sorter as TableSorter | undefined}
            onSortChange={(nextSorter) => setQueryState({ sorter: nextSorter, page: 1 })}
            pagination={{ page: currentPage, totalPages, totalItems: sorted.length, nItems: PAGE_SIZE }}
            onPageChange={(nextPage) => setQueryState({ page: nextPage })}
            emptyMessage={query ? t("noMatch") : t("empty")}
          />
        </div>

        {/* Who supervises the project through their role, and who sees it in each department. */}
        <aside className="flex w-full flex-col gap-4 xl:w-96 xl:shrink-0">
          <SupervisionCard audience={audience} />
          <WhoSeesItCard audience={audience} />
        </aside>
      </div>

      <AddProjectMembersModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        candidates={candidates}
        departments={wholeDepartments}
        defaultRole={project.access.defaultRole}
        onAdd={(people, role) => {
          const joinedAt = toDateKey(new Date())
          setMembers([...members, ...people.map((person) => ({ ...person, role, joinedAt, issues: { OPEN: 0, WAITING: 0, DONE: 0 }, late: 0 }))])
          setAddOpen(false)
        }}
      />
      <ConfirmModal
        open={removeOpen}
        onClose={() => setRemoveOpen(false)}
        onConfirm={confirmRemove}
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
