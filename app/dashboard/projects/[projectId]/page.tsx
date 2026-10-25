"use client"

import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { useProjectOverview } from "@/app/_lib/issues/use-project-overview"
import { AboutSection } from "./_overview/AboutSection"
import { ActivitySection } from "./_overview/ActivitySection"
import { KnowledgeSection } from "./_overview/KnowledgeSection"
import { OverdueSection } from "./_overview/OverdueSection"
import { ProgressSection } from "./_overview/ProgressSection"
import { useProject } from "./project-context"

// The Overview tab, the project's default page. The layout has already loaded the project.
const ProjectOverviewPage = () => {
  const project = useProject()
  const { data, loading } = useProjectOverview(project)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const { openIssue } = useIssueDrawerQueryState()

  if (!data) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-4">
        <AboutSection project={project} startDate={data.startDate} />
        <ProgressSection progress={data.progress} />
        <OverdueSection items={data.overdue} today={data.today} onOpenIssue={openIssue} />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <ActivitySection activity={data.activity} now={data.now} />
        <KnowledgeSection articles={data.articles} />
      </div>
      <UrlIssueDrawer />
    </div>
  )
}

export default ProjectOverviewPage
