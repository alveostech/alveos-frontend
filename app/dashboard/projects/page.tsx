"use client"

import { useState } from "react"
import { Folders, Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { EmptyState } from "@/app/_components/empty-state/EmptyState"
import { FilterChip } from "@/app/_components/filter-chip/FilterChip"
import { LoadError } from "@/app/_components/load-error/LoadError"
import { ProjectCreateModal } from "@/app/_components/project-create-modal/ProjectCreateModal"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { ProjectCard } from "@/app/_components/project-card/ProjectCard"
import { ProjectCardMenu } from "@/app/_components/project-card-menu/ProjectCardMenu"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { useOrganizationDepartments } from "@/app/_hooks/use-organization-departments"
import { useOrganizationPeople } from "@/app/_hooks/use-organization-people"
import { useDebouncedValue } from "@/app/_hooks/use-debounced-value"
import { useOpenableDepartments } from "@/app/_hooks/use-my-departments"
import { useProjects } from "@/app/_lib/issues/use-projects"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { useSession } from "@/app/_providers/session-provider"

type ProjectsScope = "mine" | "all"

const ProjectsPage = () => {
  const t = useTranslations("projects")
  const { isPinned, togglePin } = usePinnedViews()
  const { user, activeOrganizationId } = useSession()
  const [newProjectOpen, setNewProjectOpen] = useState(false)
  // Loaded up front: the modal must open with its lists complete, so the button waits for them.
  const organizationId = activeOrganizationId ?? 0
  const { departments } = useOrganizationDepartments(activeOrganizationId !== null, organizationId)
  const { people } = useOrganizationPeople(activeOrganizationId !== null, organizationId)
  const [scope, setScope] = useState<ProjectsScope>("mine")
  const [leadId, setLeadId] = useState<number | null>(null)
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebouncedValue(search)
  // "All" adds the projects the user supervises without being in them; archived ones only show in the organization's tab.
  const { projects, error, reload } = useProjects(scope === "all" ? "visible" : "mine", { search: debouncedSearch, leadDepartmentId: leadId })
  const lead = departments?.find(({ id }) => id === leadId)
  // Department admins lead projects from their own departments; org admins from any.
  const leadable = useOpenableDepartments()
  const leadOptions = (departments ?? []).filter(({ id }) => leadable?.some((department) => department.id === id))

  return (
    // Sized and laid out like a project's own title (icon, then name), which takes this spot when one is open.
    <DashboardPage
      title={
        <span className="flex items-center gap-2.5 text-xl">
          {/* The sidebar's icon for the projects list. */}
          <Folders aria-hidden className="size-5 shrink-0" />
          {t("title")}
        </span>
      }
    >
      {/* Search and filters side by side, the new-project button at the end of the same row. */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBar
          id="projects-search"
          size="sm"
          shortcut={false}
          placeholder={t("searchPlaceholder")}
          value={search}
          onChange={setSearch}
          className="w-72"
        />
        <SegmentedControl<ProjectsScope>
          label={t("scopeLabel")}
          size="md"
          value={scope}
          onChange={setScope}
          items={[
            { value: "mine", label: t("scopes.mine") },
            { value: "all", label: t("scopes.all") },
          ]}
        />
        <FilterChip
          id="projects-filter-lead"
          label={lead ? t("leadIs", { department: lead.name }) : t("leadAny")}
          items={[
            { id: "any", label: t("leadAny"), onSelect: () => setLeadId(null) },
            ...(departments ?? []).map((department) => ({
              id: String(department.id),
              label: department.name,
              onSelect: () => setLeadId(department.id),
            })),
          ]}
        />
        {(leadable === null || leadable.length > 0) && (
          <Button
            size="sm"
            variant="accent"
            icon={Plus}
            loading={departments === null || people === null || leadable === null}
            onClick={() => setNewProjectOpen(true)}
            className="ml-auto"
          >
            {t("newProject")}
          </Button>
        )}
      </div>

      {error ? (
        <LoadError message={t("loadError")} onRetry={reload} />
      ) : !projects ? null : projects.length === 0 ? (
        debouncedSearch.trim() || leadId !== null ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("noResults")}</p>
        ) : (
          // Nothing at all, not a search with no match: what projects are for, and the way to the first one.
          <EmptyState icon={Folders} title={t("empty")} description={t("emptyDescription")}>
            {leadable !== null && leadable.length > 0 && (
              <Button variant="accent" icon={Plus} onClick={() => setNewProjectOpen(true)}>
                {t("newProject")}
              </Button>
            )}
          </EmptyState>
        )
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => {
            const id = String(project.id)
            return (
              <li key={project.id}>
                <ProjectCard
                  project={project}
                  href={`/dashboard/projects/${project.id}`}
                  compact
                  action={
                    // the pin for everyone; the "⋯" only for whoever manages the project
                    <div className="flex items-center gap-0.5">
                      <PinButton
                        name={project.name}
                        pinned={isPinned("projects", id)}
                        onToggle={() => togglePin("projects", id)}
                      />
                      <ProjectCardMenu project={project} />
                    </div>
                  }
                />
              </li>
            )
          })}
        </ul>
      )}

      <ProjectCreateModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        departments={leadOptions}
        people={people ?? []}
        currentUserId={user?.id ?? null}
        onCreated={reload}
      />
    </DashboardPage>
  )
}

export default ProjectsPage
