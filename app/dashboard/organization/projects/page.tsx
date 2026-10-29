"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ExternalLink, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { FilterChip } from "@/app/_components/filter-chip/FilterChip"
import { Menu } from "@/app/_components/menu/Menu"
import { ProjectCard } from "@/app/_components/project-card/ProjectCard"
import { ProjectCreateModal } from "@/app/_components/project-create-modal/ProjectCreateModal"
import { ProjectRenameModal } from "@/app/_components/project-rename-modal/ProjectRenameModal"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { useOrganizationDepartments } from "@/app/_hooks/use-organization-departments"
import { useOrganizationPeople } from "@/app/_hooks/use-organization-people"
import { MOCK_PROJECTS } from "@/app/_lib/issues/projects-mock"
import type { ProjectSummary } from "@/app/_lib/issues/types"
import { useSession } from "@/app/_providers/session-provider"

const projectHref = (projectId: number) => `/dashboard/projects/${projectId}`

const OrganizationProjectsPage = () => {
  const t = useTranslations("organization.projects")
  const tProjects = useTranslations("projects")
  const router = useRouter()
  const { user, activeOrganizationId } = useSession()
  const [newProjectOpen, setNewProjectOpen] = useState(false)
  // Loaded up front: the modal must open with its lists complete, so the button waits for them.
  const organizationId = activeOrganizationId ?? 0
  const { departments } = useOrganizationDepartments(activeOrganizationId !== null, organizationId)
  const { people } = useOrganizationPeople(activeOrganizationId !== null, organizationId)
  const [leadId, setLeadId] = useState<number | null>(null)
  const [search, setSearch] = useState("")
  // A local copy of the mock, so rename and delete show until the API has projects (a refresh restores it).
  const [allProjects, setAllProjects] = useState<ProjectSummary[]>(MOCK_PROJECTS)

  // Dialog contents are kept apart from their open flags, so they survive the exit animation.
  const [renamedProject, setRenamedProject] = useState<ProjectSummary | null>(null)
  const [renameOpen, setRenameOpen] = useState(false)
  const [deletedProject, setDeletedProject] = useState<ProjectSummary | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)

  // Every lead department among the projects, once each, in list order.
  const leadDepartments = allProjects.map((project) => project.leadDepartment).filter(
    (department, index, all) => all.findIndex(({ id }) => id === department.id) === index,
  )
  const lead = leadDepartments.find(({ id }) => id === leadId)
  const query = search.trim().toLocaleLowerCase()
  const projects = allProjects.filter(
    (project) =>
      (leadId === null || project.leadDepartment.id === leadId) && project.name.toLocaleLowerCase().includes(query),
  )

  const openRename = (project: ProjectSummary) => {
    setRenamedProject(project)
    setRenameOpen(true)
  }

  const rename = (name: string) => {
    setAllProjects((current) => current.map((project) => (project.id === renamedProject?.id ? { ...project, name } : project)))
    setRenameOpen(false)
  }

  const openDelete = (project: ProjectSummary) => {
    setDeletedProject(project)
    setDeleteOpen(true)
  }

  const confirmDelete = () => {
    setAllProjects((current) => current.filter((project) => project.id !== deletedProject?.id))
    setDeleteOpen(false)
  }

  const actionsMenu = (project: ProjectSummary) => (
    <Menu
      id={`project-actions-${project.id}`}
      align="end"
      trigger={{
        variant: "ghost",
        size: "sm",
        square: true,
        icon: MoreHorizontal,
        "aria-label": t("actions.label", { name: project.name }),
      }}
      items={[
        { id: "open", label: t("actions.open"), icon: ExternalLink, onSelect: () => router.push(projectHref(project.id)) },
        { id: "rename", label: t("actions.rename"), icon: Pencil, onSelect: () => openRename(project) },
        { id: "delete", label: t("actions.delete"), icon: Trash2, danger: true, onSelect: () => openDelete(project) },
      ]}
    />
  )

  return (
    <>
      {/* the page header is shared by every tab, so tab actions sit in a toolbar above the cards */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBar
          id="organization-projects-search"
          size="sm"
          shortcut={false}
          placeholder={tProjects("searchPlaceholder")}
          value={search}
          onChange={setSearch}
          className="w-72"
        />
        <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
          <FilterChip
            id="organization-projects-filter-lead"
            label={lead ? tProjects("leadIs", { department: lead.name }) : tProjects("leadAny")}
            items={[
              { id: "any", label: t("anyDepartment"), onSelect: () => setLeadId(null) },
              ...leadDepartments.map((department) => ({
                id: String(department.id),
                label: department.name,
                onSelect: () => setLeadId(department.id),
              })),
            ]}
          />
          <Button size="sm" icon={Plus} loading={departments === null || people === null} onClick={() => setNewProjectOpen(true)}>
            {tProjects("newProject")}
          </Button>
        </div>
      </div>

      {projects.length === 0 ? (
        <p className="text-sm text-zinc-500">{t("empty")}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <li key={project.id}>
              <ProjectCard project={project} href={projectHref(project.id)} compact action={actionsMenu(project)} />
            </li>
          ))}
        </ul>
      )}

      <ProjectCreateModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        departments={departments ?? []}
        people={people ?? []}
        currentUserId={user?.id ?? null}
      />
      <ProjectRenameModal
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        project={renamedProject}
        onRename={rename}
      />
      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
        title={t("deleteModal.title", { name: deletedProject?.name ?? "" })}
        confirmLabel={t("deleteModal.confirm")}
        confirmIcon={Trash2}
        variant="danger"
      >
        <p>{t("deleteModal.body")}</p>
      </ConfirmModal>
    </>
  )
}

export default OrganizationProjectsPage
