"use client"

import { use, type ReactNode } from "react"
import { notFound, usePathname, useRouter } from "next/navigation"
import { Archive, ArchiveRestore, ArrowUpRight, BookOpen, Folder, LayoutGrid, Settings, Users } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Banner } from "@/app/_components/banner/Banner"
import { Button } from "@/app/_components/button/Button"
import { Chip } from "@/app/_components/chip/Chip"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { StatusKindBadge } from "@/app/_components/issue-fields/StatusKindBadge"
import { NewIssueButton } from "@/app/_components/new-issue-modal/NewIssueButton"
import { PageTabs } from "@/app/_components/page-tabs/PageTabs"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { SaveViewButton } from "@/app/_components/save-view-button/SaveViewButton"
import { ShareButton } from "@/app/_components/share-button/ShareButton"
import { useProjectIssuesQueryState } from "@/app/_hooks/use-project-issues-query-state"
import { useAlvyFocus } from "@/app/_components/alvy-launcher/alvy-focus"
import { saveProject, toProjectSummary, type ProjectChanges } from "@/app/_lib/issues/projects-api"
import { ISSUE_STATUS_KINDS, type ProjectSummary } from "@/app/_lib/issues/types"
import { useIssueChipFilters } from "@/app/_lib/issues/use-issue-chip-filters"
import { useCanManageProject, useProjectDetail } from "@/app/_lib/issues/use-projects"
import { IssueFiltersProvider } from "@/app/_providers/issue-filters-provider"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"
import type { ProjectSummarySchema } from "@/sdk/api"
import { ProjectProvider } from "./project-context"

type LoadedProjectLayoutProps = {
  project: ProjectSummary
  setProject: (project: ProjectSummary) => void
  children: ReactNode
}

const LoadedProjectLayout = ({ project, setProject, children }: LoadedProjectLayoutProps) => {
  const t = useTranslations("project")
  const tProjects = useTranslations("projects")
  const tStatusKind = useTranslations("statusKind")
  const format = useFormatter()
  const { isPinned, togglePin } = usePinnedViews()
  const pathname = usePathname()
  const router = useRouter()
  const [issuesQuery, setIssuesQuery] = useProjectIssuesQueryState()
  const { activeFilters } = useIssueChipFilters(issuesQuery, setIssuesQuery, project.departments, { perDepartment: true })
  const canManage = useCanManageProject(project)
  useAlvyFocus({ kind: "project", ref: project.name })

  const showSaved = (saved: ProjectSummarySchema) =>
    setProject(toProjectSummary(saved))

  const saveChanges = async(changes: ProjectChanges) => {
    const saved = await saveProject(project.id, changes)
    if (saved) {
      showSaved(saved)
    }
    return saved !== null
  }

  const baseHref = `/dashboard/projects/${project.id}`
  const pinId = String(project.id)
  const issuesTab = pathname === `${baseHref}/issues`
  const issueCount = Object.values(project.issueCounts).reduce((sum, count) => sum + count, 0)
  const boardColumns = ISSUE_STATUS_KINDS.map((kind) => ({ id: kind, label: tStatusKind(kind) }))

  return (
    // Shares "+ Filter"'s filters between the Issues tab and "Save view" in the header.
    <IssueFiltersProvider>
      <DashboardPage
        title={
          // In the spot and size of the projects list's title, its icon included.
          <span className="flex items-center gap-2.5 text-xl">
            <Folder aria-hidden className="size-5 shrink-0" />
            {project.name}
            {project.status === "COMPLETED" && <StatusKindBadge kind="DONE" />}
            {project.status === "ARCHIVED" && <Chip>{t("archived")}</Chip>}
          </span>
        }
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
              boxed
            />
            {/* On the Issues tab only: saves its filters and layout as a view. */}
            {issuesTab && (
              <SaveViewButton
                layout={issuesQuery.layout}
                columns={boardColumns}
                audience={{ kind: "project", name: project.name }}
                activeFilters={activeFilters}
              />
            )}
            <ShareButton href={baseHref} />
            {/* To the organization's issues, with this project picked. */}
            <Button
              variant="secondary"
              size="sm"
              // Filled on hover: white on the dark theme.
              className="group/open hover:border-black! hover:bg-black! hover:text-white! dark:hover:border-zinc-50! dark:hover:bg-zinc-50! dark:hover:text-black!"
              onClick={() => router.push(`/dashboard/issues/all?project=${project.id}`)}
            >
              {t("openIssues")}
              <span className="rounded-md bg-black/5 px-1.5 text-xs leading-[18px] font-normal tabular-nums group-hover/open:bg-white/15 dark:bg-white/10 dark:group-hover/open:bg-black/10">
                {format.number(issueCount)}
              </span>
              <ArrowUpRight aria-hidden className="size-3.5 shrink-0" />
            </Button>
            {issuesTab && <NewIssueButton departmentId={project.leadDepartment.id} projectId={project.id} />}
          </>
        }
        // The tabs sit on the title's row, so the header has no row under it.
        titleAside={
          <PageTabs
            variant="pill"
            label={t("tabsLabel")}
            items={[
              { href: baseHref, label: t("tabs.overview"), icon: LayoutGrid, exact: true },
              { href: `${baseHref}/members`, label: t("tabs.members"), icon: Users, count: project.members.length },
              { href: `${baseHref}/knowledge`, label: t("tabs.knowledge"), icon: BookOpen },
              ...(canManage ? [{ href: `${baseHref}/settings`, label: t("tabs.settings"), icon: Settings, badge: t("adminBadge") }] : []),
            ]}
          />
        }
      >
        {project.status === "ARCHIVED" && (
          <div className="mb-4">
            <Banner
              icon={Archive}
              action={
                <Button variant="secondary" size="sm" icon={ArchiveRestore} disabled={!canManage} onClick={() => void saveChanges({ status: "ACTIVE" })}>
                  {t("restore")}
                </Button>
              }
            >
              {t("archivedBanner")}
            </Banner>
          </div>
        )}
        <ProjectProvider value={{ project, canManage, updateProject: setProject, saveChanges, showSaved }}>{children}</ProjectProvider>
      </DashboardPage>
    </IssueFiltersProvider>
  )
}

// Loads the project; a project the user can't reach is a 404, like one that doesn't exist.
const ProjectLayout = ({ children, params }: LayoutProps<"/dashboard/projects/[projectId]">) => {
  const { projectId } = use(params)
  const { project, notFound: missing, setProject } = useProjectDetail(Number(projectId))

  if (missing) {
    notFound()
  }
  return project ? <LoadedProjectLayout project={project} setProject={setProject}>{children}</LoadedProjectLayout> : null
}

export default ProjectLayout
