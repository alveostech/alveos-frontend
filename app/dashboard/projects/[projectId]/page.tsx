"use client"

import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { useProjectIssues } from "@/app/_lib/issues/use-project-issues"
import { useProjectOverview } from "@/app/_lib/issues/use-project-overview"
import { AboutSection } from "./_overview/AboutSection"
import { ActivitySection } from "./_overview/ActivitySection"
import { AttentionSection } from "./_overview/AttentionSection"
import { OverdueSection } from "./_overview/OverdueSection"
import { ProgressSection } from "./_overview/ProgressSection"
import { useProject } from "./project-context"

// The Overview tab, the project's default page. The layout has already loaded the project.
const ProjectOverviewPage = () => {
  const { project } = useProject()
  const { data, loading } = useProjectOverview(project)
  // Progress counts the same issues as the Issues tab, under the lead department's statuses.
  const { data: issues } = useProjectIssues(project)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const { openIssue } = useIssueDrawerQueryState()
  // The organization's issues, with this project picked.
  const issuesHref = `/dashboard/issues/all?project=${project.id}`

  if (!data) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  return (
    // A wide main column and a side column for About, as on the department's Overview.
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <AttentionSection
          items={data.attention}
          more={data.moreAttention}
          moreHref={issuesHref}
          now={data.now}
          today={data.today}
          onOpenIssue={openIssue}
        />
        {/* Side by side, as the department's "Work by status" and sources. */}
        <div className="grid items-start gap-4 md:grid-cols-2">
          <ProgressSection
            issuesHref={issuesHref}
            statuses={issues?.departments[0]?.statuses ?? []}
            leadDepartmentId={project.leadDepartment.id}
            issues={issues?.issues ?? []}
          >
            <OverdueSection items={data.overdue} today={data.today} onOpenIssue={openIssue} />
          </ProgressSection>
          <ActivitySection activity={data.activity} now={data.now} />
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <AboutSection project={project} />
      </div>
      <UrlIssueDrawer />
    </div>
  )
}

export default ProjectOverviewPage
