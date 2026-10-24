"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { FilterChip } from "@/app/_components/filter-chip/FilterChip"
import { ProjectCard } from "@/app/_components/project-card/ProjectCard"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import { MOCK_PROJECTS } from "@/app/_lib/issues/projects-mock"

type ProjectsScope = "mine" | "all"

// Every lead department among the projects, once each, in list order.
const LEAD_DEPARTMENTS = MOCK_PROJECTS.map((project) => project.leadDepartment).filter(
  (department, index, all) => all.findIndex(({ id }) => id === department.id) === index,
)

const OrganizationProjectsPage = () => {
  const t = useTranslations("organization.projects")
  const tProjects = useTranslations("projects")
  const [newProjectOpen, setNewProjectOpen] = useState(false)
  // UI only for now: the mock projects carry no membership to filter by.
  const [scope, setScope] = useState<ProjectsScope>("all")
  const [leadId, setLeadId] = useState<number | null>(null)

  const lead = LEAD_DEPARTMENTS.find(({ id }) => id === leadId)
  const projects = leadId === null ? MOCK_PROJECTS : MOCK_PROJECTS.filter((project) => project.leadDepartment.id === leadId)

  return (
    <>
      {/* the page header is shared by every tab, so tab actions sit in a toolbar above the cards */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("subtitle")}</p>
        <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
          <SegmentedControl<ProjectsScope>
            label={tProjects("scopeLabel")}
            size="md"
            value={scope}
            onChange={setScope}
            items={[
              { value: "mine", label: tProjects("scopes.mine") },
              { value: "all", label: tProjects("scopes.all") },
            ]}
          />
          <FilterChip
            id="organization-projects-filter-lead"
            label={lead ? tProjects("leadIs", { department: lead.name }) : tProjects("leadAny")}
            items={[
              { id: "any", label: t("anyDepartment"), onSelect: () => setLeadId(null) },
              ...LEAD_DEPARTMENTS.map((department) => ({
                id: String(department.id),
                label: department.name,
                onSelect: () => setLeadId(department.id),
              })),
            ]}
          />
          <Button size="sm" icon={Plus} onClick={() => setNewProjectOpen(true)}>
            {tProjects("newProject")}
          </Button>
        </div>
      </div>

      {projects.length === 0 ? (
        <p className="text-sm text-zinc-500">{t("empty")}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <li key={project.id}>
              <ProjectCard project={project} href={`/dashboard/projects/${project.id}`} />
            </li>
          ))}
        </ul>
      )}

      {/* Empty for now, like the projects page's: the project form comes later. */}
      <Modal open={newProjectOpen} onClose={() => setNewProjectOpen(false)} title={tProjects("newProject")}>
        {null}
      </Modal>
    </>
  )
}

export default OrganizationProjectsPage
