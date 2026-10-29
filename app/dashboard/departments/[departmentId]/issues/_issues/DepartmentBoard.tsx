"use client"

import { useTranslations } from "next-intl"
import { IssueBoard } from "@/app/_components/issue-board/IssueBoard"
import { IssueCard } from "@/app/_components/issue-card/IssueCard"
import { ScrollSentinel } from "@/app/_components/scroll-sentinel/ScrollSentinel"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { toApiFilters } from "@/app/_lib/issues/issue-api-filters"
import { useBoardOrder } from "@/app/_lib/issues/use-board-order"
import { useDepartmentIssues } from "@/app/_lib/issues/use-department-issues"
import { useIssueFilters } from "@/app/_providers/issue-filters-provider"
import { useDepartment } from "../../department-context"

// One column per department status, each loading its issues as it scrolls. Dropping a card on
// another column saves its new status; the order inside a column stays local (the API keeps none).
// TODO(phase 5): the Needs triage banner, once customer issues can miss required fields
export const DepartmentBoard = () => {
  const t = useTranslations("department.issues")
  const { department } = useDepartment()
  const { applied } = useIssueFilters()
  const { data, loading, error, loadMore, moveIssue } = useDepartmentIssues(department.id, toApiFilters(applied))
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const order = useBoardOrder()
  const { openIssue } = useIssueDrawerQueryState()
  const { toast, show: showToast, dismiss: dismissToast } = useToast()

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }
  if (!data || loading) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  const columnIssues = (statusId: number) => order.sort(data.byStatus[statusId]?.issues ?? [])
  const allIds = data.statuses.flatMap((status) => columnIssues(status.id).map((issue) => issue.id))

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <IssueBoard
        label={t("boardLabel", { department: department.name })}
        columns={data.statuses.map((status) => {
          const column = data.byStatus[status.id]
          return {
            id: String(status.id),
            title: status.name,
            kind: status.kind,
            total: column?.total,
            cards: columnIssues(status.id).map((issue) => ({
              id: issue.id,
              content: <IssueCard issue={issue} now={data.now} draggable onOpen={() => openIssue(issue.id)} />,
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
        // Its own column reorders the card; another one also moves it to that status.
        onDropIssue={(columnId, issueId, index) => {
          const statusId = Number(columnId)
          const columnIds = columnIssues(statusId).map((issue) => issue.id).filter((id) => id !== issueId)
          order.place(allIds, issueId, columnIds, index)
          void moveIssue(issueId, statusId).then((ok) => {
            if (!ok) {
              showToast(t("moveError"))
            }
          })
        }}
      />
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}
