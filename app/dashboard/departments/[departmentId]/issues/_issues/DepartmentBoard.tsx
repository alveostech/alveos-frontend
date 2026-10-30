"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Inbox } from "lucide-react"
import { useTranslations } from "next-intl"
import { Banner } from "@/app/_components/banner/Banner"
import { Button } from "@/app/_components/button/Button"
import { IssueBoard } from "@/app/_components/issue-board/IssueBoard"
import { IssueCard } from "@/app/_components/issue-card/IssueCard"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { useBoardOrder } from "@/app/_lib/issues/use-board-order"
import { useDepartmentIssues } from "@/app/_lib/issues/use-department-issues"
import type { BoardIssue } from "@/app/_lib/issues/types"
import { useDepartment } from "../../department-context"

// One column per department status, under a banner leading to the issues waiting in Needs triage.
export const DepartmentBoard = () => {
  const t = useTranslations("department.issues")
  const { department } = useDepartment()
  const router = useRouter()
  const { data, loading } = useDepartmentIssues(department.id)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  // Moved and reordered locally only, until changes can be saved: issue id → status id.
  const [movedTo, setMovedTo] = useState<Record<number, number>>({})
  const order = useBoardOrder()
  const { openIssue } = useIssueDrawerQueryState()

  if (!data) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  const statusIdOf = (issue: BoardIssue) => movedTo[issue.id] ?? issue.status.id
  const issues = order.sort(data.issues)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {data.needsTriage > 0 && (
        <Banner
          icon={Inbox}
          action={
            <Button variant="secondary" size="sm" onClick={() => router.push(`/dashboard/issues/triage?department=${department.id}`)}>
              {t("triage.review")}
            </Button>
          }
        >
          {t.rich("triage.message", {
            count: data.needsTriage,
            b: (chunks) => <span className="font-semibold">{chunks}</span>,
          })}
        </Banner>
      )}

      <IssueBoard
        label={t("boardLabel", { department: department.name })}
        columns={data.statuses.map((status) => ({
          id: String(status.id),
          title: status.name,
          kind: status.kind,
          cards: issues
            .filter((issue) => statusIdOf(issue) === status.id)
            .map((issue) => ({
              id: issue.id,
              content: <IssueCard issue={issue} now={data.now} draggable onOpen={() => openIssue(issue.id)} />,
            })),
        }))}
        // Its own column reorders the card; another one also moves it to that status.
        onDropIssue={(columnId, issueId, index) => {
          const statusId = Number(columnId)
          const columnIds = issues
            .filter((issue) => statusIdOf(issue) === statusId && issue.id !== issueId)
            .map((issue) => issue.id)
          order.place(issues.map((issue) => issue.id), issueId, columnIds, index)
          setMovedTo((current) => ({ ...current, [issueId]: statusId }))
        }}
      />
    </div>
  )
}
