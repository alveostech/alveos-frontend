"use client"

import { use } from "react"
import { notFound, usePathname } from "next/navigation"
import { Lock, Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { PageTabs } from "@/app/_components/page-tabs/PageTabs"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { SaveViewButton } from "@/app/_components/save-view-button/SaveViewButton"
import { useProjectIssuesQueryState } from "@/app/_hooks/use-project-issues-query-state"
import { DEPARTMENT_STATUSES } from "@/app/_lib/issues/mock-config"
import { findMockProject } from "@/app/_lib/issues/projects-mock"
import { ISSUE_STATUS_KINDS } from "@/app/_lib/issues/types"
import { IssueFiltersProvider } from "@/app/_providers/issue-filters-provider"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { ProjectProvider } from "./project-context"

// Reads the mock projects until the API has them. "New issue" doesn't open anything yet.
const ProjectLayout = ({ children, params }: LayoutProps<"/dashboard/projects/[projectId]">) => {
  const t = useTranslations("project")
  const tProjects = useTranslations("projects")
  const tStatusKind = useTranslations("statusKind")
  const { projectId } = use(params)
  const { isPinned, togglePin } = usePinnedViews()
  const pathname = usePathname()
  const [{ layout: issuesLayout }] = useProjectIssuesQueryState()
  const project = findMockProject(Number(projectId))

  if (!project) {
    notFound()
  }

  const baseHref = `/dashboard/projects/${project.id}`
  const pinId = String(project.id)
  const issuesTab = pathname === `${baseHref}/issues`
  // One department: the board uses its statuses; several: one column per status kind.
  const boardColumns =
    project.departments.length <= 1
      ? (DEPARTMENT_STATUSES[project.leadDepartment.id] ?? []).map((status) => ({ id: String(status.id), label: status.name }))
      : ISSUE_STATUS_KINDS.map((kind) => ({ id: kind, label: tStatusKind(kind) }))

  return (
    // Shares "+ Filter"'s filters between the Issues tab and "Save view" in the header.
    <IssueFiltersProvider>
      <DashboardPage
        title={project.name}
        // The issues board scrolls inside its columns, so that tab fills the viewport.
        fillViewport={issuesTab}
        breadcrumbItems={[
          { href: "/dashboard/projects", label: tProjects("title") },
          { href: baseHref, label: project.name },
        ]}
        headerActions={
          <>
            <PinButton
              name={project.name}
              pinned={isPinned("projects", pinId)}
              onToggle={() => togglePin("projects", pinId)}
              revealOnHover={false}
            />
            <Button size="sm" icon={Plus}>
              {t("newIssue")}
            </Button>
          </>
        }
        headerBottom={
          <>
            {/* Who can see the project's issues: they are hidden from everyone else. */}
            <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <Lock aria-hidden className="size-3.5 shrink-0" />
              {t("visibility", { department: project.leadDepartment.name, count: project.members.length })}
            </p>
            <PageTabs
              label={t("tabsLabel")}
              trailing={
                issuesTab && (
                  <SaveViewButton
                    layout={issuesLayout}
                    columns={boardColumns}
                    audience={{ kind: "project", name: project.name }}
                  />
                )
              }
              items={[
                { href: baseHref, label: t("tabs.overview"), exact: true },
                { href: `${baseHref}/issues`, label: t("tabs.issues") },
                { href: `${baseHref}/members`, label: t("tabs.members"), count: project.members.length },
                { href: `${baseHref}/settings`, label: t("tabs.settings"), badge: t("adminBadge") },
              ]}
            />
          </>
        }
      >
        <ProjectProvider value={project}>{children}</ProjectProvider>
      </DashboardPage>
    </IssueFiltersProvider>
  )
}

export default ProjectLayout
