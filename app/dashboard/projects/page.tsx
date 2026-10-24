"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { Modal } from "@/app/_components/dialog/Modal"
import { FilterChip } from "@/app/_components/filter-chip/FilterChip"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { ProjectCard } from "@/app/_components/project-card/ProjectCard"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { MOCK_PROJECTS } from "@/app/_lib/issues/projects-mock"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"

type ProjectsScope = "mine" | "all"

const ProjectsPage = () => {
  const t = useTranslations("projects")
  const { isPinned, togglePin } = usePinnedViews()
  const [newProjectOpen, setNewProjectOpen] = useState(false)
  // Toolbar — UI only for now, not applied to the list (see the KB's table guide).
  const [scope, setScope] = useState<ProjectsScope>("mine")
  const [search, setSearch] = useState("")

  return (
    <DashboardPage
      title={t("title")}
      headerActions={
        <Button size="sm" icon={Plus} onClick={() => setNewProjectOpen(true)}>
          {t("newProject")}
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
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
        <SearchBar
          id="projects-search"
          size="sm"
          shortcut={false}
          placeholder={t("searchPlaceholder")}
          value={search}
          onChange={setSearch}
          className="w-64 sm:ml-auto"
        />
      </div>

      <ul className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3.5">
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

      {/* Empty for now, like the sidebar's: the project form comes later. */}
      <Modal open={newProjectOpen} onClose={() => setNewProjectOpen(false)} title={t("newProject")}>
        {null}
      </Modal>
    </DashboardPage>
  )
}

export default ProjectsPage
