"use client"

import { use } from "react"
import { notFound, useRouter } from "next/navigation"
import { useAlvyFocus } from "@/app/_components/alvy-launcher/alvy-focus"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { PinIssueButton } from "@/app/_components/issue-detail/PinIssueButton"
import { useIssueManageActions } from "@/app/_components/issue-detail/use-issue-manage-actions"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDetail } from "@/app/_lib/issues/use-issue-detail"
import { IssueDetailView } from "./IssueDetailView"

// An issue's full page. Someone it was shared with can't share or move it, or reach its department.
const IssuePage = ({ params }: PageProps<"/dashboard/issues/[issueId]">) => {
  const router = useRouter()
  const { issueId } = use(params)
  const { data, notFound: missing, loading, reload } = useIssueDetail(Number(issueId))
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  const issue = data?.issue
  useAlvyFocus(issue ? { kind: "issue", ref: issue.title } : null)
  const actions = useIssueManageActions({
    issue: data?.departmentAccess ? data.issue : null,
    idPrefix: "issue-page",
    onShared: reload,
    onMoved: () => issue && router.push(`/dashboard/departments/${issue.department.id}/issues`),
  })

  if (missing) {
    notFound()
  }

  return (
    <DashboardPage
      title={issue?.title ?? ""}
      breadcrumbItems={
        issue && [
          ...(data && !data.departmentAccess ? [] : [{ href: `/dashboard/departments/${issue.department.id}`, label: issue.department.name }]),
          ...(issue.project ? [{ href: `/dashboard/projects/${issue.project.id}`, label: issue.project.name }] : []),
          { href: `/dashboard/issues/${issue.id}`, label: issue.title },
        ]
      }
      headerActions={
        <>
          {issue && <PinIssueButton issueId={issue.id} title={issue.title} />}
          {actions.buttons}
        </>
      }
    >
      {data ? (
        <IssueDetailView data={data} onManageAccess={actions.openShare} onReload={reload} />
      ) : (
        showLoadingSkeleton && <Skeleton count={6} />
      )}
      {actions.modals}
    </DashboardPage>
  )
}

export default IssuePage
