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
import { useDebouncedValue } from "@/app/_hooks/use-debounced-value"
import { deleteProject, saveProject } from "@/app/_lib/issues/projects-api"
import { useProjects } from "@/app/_lib/issues/use-projects"
import type { ProjectSummary } from "@/app/_lib/issues/types"
import { useSession } from "@/app/_providers/session-provider"

const projectHref = (projectId: number) => `/dashboard/projects/${projectId}`

const OrganizationProjectsPage = () => {
  const t = useTranslations("organization.projects")
  const tProjects = useTranslations("projects")
  const tProject = useTranslations("project")
  const router = useRouter()
  const { user, activeOrganizationId } = useSession()
  const [newProjectOpen, setNewProjectOpen] = useState(false)
  // Loaded up front: the modal must open with its lists complete, so the button waits for them.
  const organizationId = activeOrganizationId ?? 0
  const { departments } = useOrganizationDepartments(activeOrganizationId !== null, organizationId)
  const { people } = useOrganizationPeople(activeOrganizationId !== null, organizationId)
  const [leadId, setLeadId] = useState<number | null>(null)
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebouncedValue(search)
  const { projects, error, reload } = useProjects("organization", { search: debouncedSearch, leadDepartmentId: leadId })
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  // Dialog contents are kept apart from their open flags, so they survive the exit animation.
  const [renamedProject, setRenamedProject] = useState<ProjectSummary | null>(null)
  const [renameOpen, setRenameOpen] = useState(false)
  const [deletedProject, setDeletedProject] = useState<ProjectSummary | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const lead = departments?.find(({ id }) => id === leadId)

  const openRename = (project: ProjectSummary) => {
    setRenamedProject(project)
    setRenameOpen(true)
  }

  const rename = async(name: string) => {
    if (!renamedProject) {
      return
    }
    setSaveFailed(false)
    if (await saveProject(renamedProject.id, { name })) {
      reload()
    } else {
      setSaveFailed(true)
    }
    setRenameOpen(false)
  }

  const openDelete = (project: ProjectSummary) => {
    setDeletedProject(project)
    setDeleteOpen(true)
  }

  const confirmDelete = async() => {
    if (!deletedProject) {
      return
    }
    setSaving(true)
    setSaveFailed(false)
    const deleted = await deleteProject(organizationId, deletedProject.id)
    setSaving(false)
    setSaveFailed(!deleted)
    if (deleted) {
      setDeleteOpen(false)
      reload()
    }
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
              ...(departments ?? []).map((department) => ({
                id: String(department.id),
                label: department.name,
                onSelect: () => setLeadId(department.id),
              })),
            ]}
          />
          <Button size="sm" variant="accent" icon={Plus} loading={departments === null || people === null} onClick={() => setNewProjectOpen(true)}>
            {tProjects("newProject")}
          </Button>
        </div>
      </div>

      {saveFailed && !deleteOpen && <p className="mb-4 text-sm text-red-600 dark:text-red-400">{tProject("saveError")}</p>}

      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{tProjects("loadError")}</p>
      ) : !projects ? null : projects.length === 0 ? (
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
        onCreated={reload}
      />
      <ProjectRenameModal
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        project={renamedProject}
        onRename={(name) => void rename(name)}
      />
      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void confirmDelete()}
        loading={saving}
        error={saveFailed && tProject("saveError")}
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
