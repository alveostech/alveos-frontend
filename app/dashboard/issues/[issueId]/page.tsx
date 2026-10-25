"use client"

import { use } from "react"
import { notFound } from "next/navigation"
import { Ellipsis, Share2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDetail } from "@/app/_lib/issues/use-issue-detail"
import { IssueDetailView } from "./IssueDetailView"

// An issue's full page. Share and "More actions" don't do anything yet.
const IssuePage = ({ params }: PageProps<"/dashboard/issues/[issueId]">) => {
  const t = useTranslations("issueDetail")
  const { issueId } = use(params)
  const { data, notFound: missing, loading } = useIssueDetail(Number(issueId))
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  if (missing) {
    notFound()
  }

  const issue = data?.issue

  return (
    <DashboardPage
      title={issue?.title ?? ""}
      breadcrumbItems={
        issue && [
          { href: `/dashboard/departments/${issue.department.id}`, label: issue.department.name },
          ...(issue.project ? [{ href: `/dashboard/projects/${issue.project.id}`, label: issue.project.name }] : []),
          { href: `/dashboard/issues/${issue.id}`, label: issue.title },
        ]
      }
      headerActions={
        <>
          <Button variant="secondary" size="sm" icon={Share2}>
            {t("share")}
          </Button>
          <Button variant="secondary" size="sm" square icon={Ellipsis} aria-label={t("moreActions")} />
        </>
      }
    >
      {data ? (
        <IssueDetailView data={data} />
      ) : (
        showLoadingSkeleton && <Skeleton count={6} />
      )}
    </DashboardPage>
  )
}

export default IssuePage
