"use client"

import { useFormatter, useTranslations } from "next-intl"
import { HeadlineStats } from "@/app/_components/headline-stats/HeadlineStats"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useDepartmentOverview } from "@/app/_lib/issues/use-department-overview"
import { AboutSection } from "./_overview/AboutSection"
import { AccessSection } from "./_overview/AccessSection"
import { AttentionSection } from "./_overview/AttentionSection"
import { ProjectsSection } from "./_overview/ProjectsSection"
import { RecurringProblems } from "./_overview/RecurringProblems"
import { SourcesSection } from "./_overview/SourcesSection"
import { StatusSection } from "./_overview/StatusSection"
import { TeamLoadSection } from "./_overview/TeamLoadSection"
import { useDepartment } from "./department-context"

// The Overview tab, the department's default page. The layout has already loaded the department and checked access.
const DepartmentOverviewPage = () => {
  const t = useTranslations("department.overview")
  const format = useFormatter()
  const { department, membership, memberCount } = useDepartment()
  const data = useDepartmentOverview(department.id)
  const showLoadingSkeleton = useDelayedFlag(data === null, 1000)
  const base = `/dashboard/departments/${department.id}`
  // The organization's issues, with this department picked.
  const issuesHref = `/dashboard/issues/all?department=${department.id}`

  if (!data) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <HeadlineStats
          items={[
            {
              label: t("stats.open"),
              value: format.number(data.open),
              footnote: t("stats.openSinceYesterday", { count: data.openSinceYesterday }),
              href: `${issuesHref}&open=true`,
            },
            {
              // this week's, on the SLA clock; nothing yet without SLA or new issues
              label: t("stats.firstReply"),
              value: data.firstReplyOnTime === null ? t("stats.none") : t("stats.percent", { value: data.firstReplyOnTime }),
              tone: data.breached > 0 ? "warning" : "success",
              footnote: t("stats.breachedNow", { count: data.breached }),
            },
            {
              label: t("stats.medianFix"),
              value: data.medianFixMinutes === null
                ? t("stats.none")
                : t("stats.duration", { hours: Math.floor(data.medianFixMinutes / 60), minutes: data.medianFixMinutes % 60 }),
              ...(data.medianFixDelta !== null && {
                tone: data.medianFixDelta <= 0 ? "success" as const : "warning" as const,
                footnote: data.medianFixDelta <= 0
                  ? t("stats.fixFaster", { minutes: -data.medianFixDelta })
                  : t("stats.fixSlower", { minutes: data.medianFixDelta }),
              }),
            },
          ]}
        />
        <AttentionSection
          items={data.attention}
          more={data.moreAttention}
          href={issuesHref}
          triageHref={`/dashboard/issues/triage?department=${department.id}`}
          now={data.now}
        />
        <div className="grid items-start gap-4 md:grid-cols-2">
          <StatusSection issuesHref={issuesHref} statuses={data.statuses} types={data.types}>
            <RecurringProblems problems={data.recurring} />
          </StatusSection>
          <SourcesSection channels={data.channels} projects={data.projects} />
        </div>
      </div>
      {/* One card for the side column, its sections split by dividers. */}
      <div data-panel className="flex min-w-0 flex-col divide-y divide-black/8 rounded-xl border border-black/8 bg-white px-4 dark:divide-white/[.145] dark:border-white/[.145] dark:bg-black">
        <AboutSection
          departmentId={department.id}
          departmentName={department.name}
          organizationName={membership.organization.name}
          createdAt={department.creationTimestamp}
          memberCount={memberCount}
          membersHref={`${base}/members`}
        />
        <TeamLoadSection load={data.teamLoad} />
        <ProjectsSection projects={data.projects} />
        <AccessSection departmentName={department.name} />
      </div>
    </div>
  )
}

export default DepartmentOverviewPage
