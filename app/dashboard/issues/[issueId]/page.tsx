"use client"

import { use, useState } from "react"
import { notFound, useRouter } from "next/navigation"
import { ArrowRightLeft, Ellipsis, Share2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DashboardPage } from "@/app/_components/dashboard-page/DashboardPage"
import { Menu } from "@/app/_components/menu/Menu"
import { MoveIssueModal } from "@/app/_components/move-issue-modal/MoveIssueModal"
import { ShareIssueModal } from "@/app/_components/share-issue-modal/ShareIssueModal"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { notifyIssuesChanged } from "@/app/_lib/issues/issue-events"
import { useIssueDetail } from "@/app/_lib/issues/use-issue-detail"
import { IssueDetailView } from "./IssueDetailView"

// An issue's full page. Someone it was shared with can't share or move it, or reach its department.
const IssuePage = ({ params }: PageProps<"/dashboard/issues/[issueId]">) => {
  const t = useTranslations("issueDetail")
  const router = useRouter()
  const { issueId } = use(params)
  const { data, notFound: missing, loading, reload } = useIssueDetail(Number(issueId))
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const [shareKey, setShareKey] = useState<number | null>(null)
  const [moveKey, setMoveKey] = useState<number | null>(null)

  if (missing) {
    notFound()
  }

  const issue = data?.issue
  const canManage = data !== null && data.live && data.departmentAccess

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
        canManage && (
          <>
            <Button variant="secondary" size="sm" icon={Share2} onClick={() => setShareKey(Date.now())}>
              {t("share")}
            </Button>
            <Menu
              id="issue-more-actions"
              align="end"
              trigger={{ variant: "secondary", size: "sm", square: true, icon: Ellipsis, "aria-label": t("moreActions") }}
              items={[{ id: "move", label: t("moveToDepartment"), icon: ArrowRightLeft, onSelect: () => setMoveKey(Date.now()) }]}
            />
          </>
        )
      }
    >
      {data ? (
        <IssueDetailView data={data} onManageAccess={canManage ? () => setShareKey(Date.now()) : undefined} />
      ) : (
        showLoadingSkeleton && <Skeleton count={6} />
      )}
      {issue && shareKey !== null && (
        <ShareIssueModal
          key={shareKey}
          open
          onClose={() => setShareKey(null)}
          issueId={issue.id}
          sharedWith={issue.visibility.sharedWith}
          onChange={() => {
            reload()
            notifyIssuesChanged()
          }}
        />
      )}
      {issue && moveKey !== null && (
        <MoveIssueModal
          key={moveKey}
          open
          onClose={() => setMoveKey(null)}
          issueId={issue.id}
          onMoved={() => {
            notifyIssuesChanged()
            router.push(`/dashboard/departments/${issue.department.id}/issues`)
          }}
        />
      )}
    </DashboardPage>
  )
}

export default IssuePage
