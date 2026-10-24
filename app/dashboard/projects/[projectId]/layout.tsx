"use client"

import { use } from "react"
import { notFound, usePathname } from "next/navigation"
import { Lock, Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { PageTabs } from "@/app/_components/page-tabs/PageTabs"
import { PinButton } from "@/app/_components/pin-button/PinButton"
import { findMockProject } from "@/app/_lib/issues/projects-mock"
import { usePinnedViews } from "@/app/_providers/pinned-views-provider"
import { ProjectProvider } from "./project-context"

// Reads the mock projects until the API has them. "New issue" doesn't open anything yet.
const ProjectLayout = ({ children, params }: LayoutProps<"/dashboard/projects/[projectId]">) => {
  const t = useTranslations("project")
  const tProjects = useTranslations("projects")
  const { projectId } = use(params)
  const { isPinned, togglePin } = usePinnedViews()
  const pathname = usePathname()
  const project = findMockProject(Number(projectId))

  if (!project) {
    notFound()
  }

  const baseHref = `/dashboard/projects/${project.id}`
  const pinId = String(project.id)

  return (
    <DashboardPage
      title={project.name}
      // The issues board scrolls inside its columns, so that tab fills the viewport.
      fillViewport={pathname === `${baseHref}/issues`}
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
  )
}

export default ProjectLayout
