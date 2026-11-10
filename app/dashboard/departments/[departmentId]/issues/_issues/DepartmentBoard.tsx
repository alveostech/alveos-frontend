"use client"

import { useState } from "react"
import { Inbox } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Banner } from "@/app/_components/banner/Banner"
import { Button } from "@/app/_components/button/Button"
import { IssueBoard } from "@/app/_components/issue-board/IssueBoard"
import { IssueCard } from "@/app/_components/issue-card/IssueCard"
import { ReopenIssueModal } from "@/app/_components/reopen-issue-modal/ReopenIssueModal"
import { ScrollSentinel } from "@/app/_components/scroll-sentinel/ScrollSentinel"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { toApiFilters } from "@/app/_lib/issues/issue-api-filters"
import { isReopening, useCanReopen } from "@/app/_lib/issues/reopen"
import type { BoardIssue } from "@/app/_lib/issues/types"
import { useBoardOrder } from "@/app/_lib/issues/use-board-order"
import { useDepartmentIssues } from "@/app/_lib/issues/use-department-issues"
import { useDepartmentTriageCount } from "@/app/_lib/issues/use-needs-triage"
import { useIssueFilters } from "@/app/_providers/issue-filters-provider"
import { useDepartment } from "../../department-context"

// One column per department status, under a banner leading to the issues waiting in Needs triage,
// each loading its issues as it scrolls. Dropping a card on
// another column saves its new status; the order inside a column stays local (the API keeps none).
// A saved view can leave some columns out (`hiddenStatusIds`).
export const DepartmentBoard = ({ hiddenStatusIds = [] }: { hiddenStatusIds?: number[] }) => {
  const t = useTranslations("department.issues")
  const { department } = useDepartment()
  const router = useRouter()
  const needsTriage = useDepartmentTriageCount(department.id)
  const { applied } = useIssueFilters()
  const { data, loading, error, loadMore, moveIssue } = useDepartmentIssues(department.id, toApiFilters(applied))
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const order = useBoardOrder()
  const { openIssue } = useIssueDrawerQueryState()
  const { toast, show: showToast, dismiss: dismissToast } = useToast()
  const canReopen = useCanReopen()
  // a closed issue dropped out of Done, waiting for the reason it's reopened; kept apart from the open flag for the exit animation
  const [pendingReopen, setPendingReopen] = useState<{ issue: BoardIssue, statusId: number, index: number } | null>(null)
  const [reopenOpen, setReopenOpen] = useState(false)

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }
  if (!data || loading) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  const columnIssues = (statusId: number) => order.sort(data.byStatus[statusId]?.issues ?? [])
  const allIds = data.statuses.flatMap((status) => columnIssues(status.id).map((issue) => issue.id))
  const kindOf = (statusId: number) => data.statuses.find((status) => status.id === statusId)?.kind

  // Places the card where it landed and saves its new status.
  const drop = (issueId: number, statusId: number, index: number, reopenReason?: string) => {
    const columnIds = columnIssues(statusId).map((issue) => issue.id).filter((id) => id !== issueId)
    order.place(allIds, issueId, columnIds, index)
    void moveIssue(issueId, statusId, reopenReason).then((ok) => {
      if (!ok) {
        showToast(t("moveError"))
      }
    })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {needsTriage > 0 && (
        <Banner
          icon={Inbox}
          action={
            <Button variant="secondary" size="sm" onClick={() => router.push(`/dashboard/issues/triage?department=${department.id}`)}>
              {t("triage.review")}
            </Button>
          }
        >
          {t.rich("triage.message", {
            count: needsTriage,
            b: (chunks) => <span className="font-semibold">{chunks}</span>,
          })}
        </Banner>
      )}
      <IssueBoard
        label={t("boardLabel", { department: department.name })}
        columns={data.statuses.filter((status) => !hiddenStatusIds.includes(status.id)).map((status) => {
          const column = data.byStatus[status.id]
          return {
            id: String(status.id),
            title: status.name,
            kind: status.kind,
            total: column?.total,
            cards: columnIssues(status.id).map((issue) => ({
              id: issue.id,
              // a closed one stays in Done for whoever can't reopen it
              content: <IssueCard issue={issue} now={data.now} draggable={issue.status.kind !== "DONE" || canReopen(issue)} onOpen={() => openIssue(issue.id)} />,
            })),
            end: column && (
              <ScrollSentinel
                className="h-16"
                loading={column.loading}
                hasMore={column.page < column.totalPages}
                onLoadMore={() => loadMore(status.id)}
              />
            ),
          }
        })}
        // Its own column reorders the card; another one also moves it to that status. Out of Done, it asks why first.
        onDropIssue={(columnId, issueId, index) => {
          const statusId = Number(columnId)
          const issue = data.statuses.flatMap((status) => columnIssues(status.id)).find((candidate) => candidate.id === issueId)
          const to = kindOf(statusId)
          if (issue && to && isReopening(issue.status.kind, to)) {
            setPendingReopen({ issue, statusId, index })
            setReopenOpen(true)
            return
          }
          drop(issueId, statusId, index)
        }}
      />
      {pendingReopen && (
        <ReopenIssueModal
          key={`${pendingReopen.issue.id}-${pendingReopen.statusId}`}
          open={reopenOpen}
          onClose={() => setReopenOpen(false)}
          issueTitle={pendingReopen.issue.title}
          onConfirm={(reason) => {
            setReopenOpen(false)
            drop(pendingReopen.issue.id, pendingReopen.statusId, pendingReopen.index, reason)
          }}
        />
      )}
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}
