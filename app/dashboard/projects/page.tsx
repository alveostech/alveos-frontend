"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { FilterChip } from "@/app/_components/filter-chip/FilterChip"
import { ProjectCreateModal } from "@/app/_components/project-create-modal/ProjectCreateModal"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { ProjectCard } from "@/app/_components/project-card/ProjectCard"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { useOrganizationDepartments } from "@/app/_hooks/use-organization-departments"
import { useOrganizationPeople } from "@/app/_hooks/use-organization-people"
import { MOCK_PROJECTS } from "@/app/_lib/issues/projects-mock"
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
  // Toolbar — UI only for now, not applied to the list (see the KB's table guide).
  const [scope, setScope] = useState<ProjectsScope>("mine")
  const [search, setSearch] = useState("")

  return (
    <DashboardPage
      title={t("title")}
      headerActions={
        <Button size="sm" icon={Plus} loading={departments === null || people === null} onClick={() => setNewProjectOpen(true)}>
          {t("newProject")}
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBar
          id="projects-search"
          size="sm"
          shortcut={false}
          placeholder={t("searchPlaceholder")}
          value={search}
          onChange={setSearch}
          className="w-64"
        />
        <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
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
          <FilterChip id="projects-filter-lead" label={t("leadAny")} items={[]} />
        </div>
      </div>

      <ul className="grid grid-cols-3 gap-3.5">
        {MOCK_PROJECTS.map((project) => {
          const id = String(project.id)
          return (
            <li key={project.id}>
              <ProjectCard
                project={project}
                href={`/dashboard/projects/${project.id}`}
                action={
                  <PinButton
                    name={project.name}
                    pinned={isPinned("projects", id)}
                    onToggle={() => togglePin("projects", id)}
                  />
                }
              />
            </li>
          )
        })}
      </ul>

      <ProjectCreateModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        departments={departments ?? []}
        people={people ?? []}
        currentUserId={user?.id ?? null}
      />
    </DashboardPage>
  )
}

export default ProjectsPage
