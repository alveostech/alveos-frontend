"use client"

import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import { IssueBoard, type IssueBoardColumn } from "@/app/_components/issue-board/IssueBoard"
import { prefsStore } from "@/app/_lib/issues/prefs-store"
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  type Issue,
  type IssuePriority,
  type IssueStatus,
} from "@/app/_lib/issues/types"
import {
  byDueThenUpdate,
  byPriorityThenUpdate,
  byRecentUpdate,
  isStatusLane,
  laneOf,
  laneOrder,
  visibleLanes,
  type BoardId,
  type LaneId,
} from "@/app/_lib/issues/views"
import { PageIssueCard, useIssuesPage } from "../issues-context"
import { OpenedFooter, OverdueFooter, StatusFooter, UpdatedByFooter, UpdatedFooter } from "./card-footers"
import { useLaneInfo, usePriorityColumnInfo } from "./lanes"

export type BoardMode = { kind: "lanes", board: BoardId } | { kind: "status" } | { kind: "priority" }

type BoardViewProps = {
  issues: Issue[]
  mode: BoardMode
  label: string
  sortByDue?: boolean
}

const openHours = (issues: Issue[]) =>
  issues.filter((issue) => issue.state === "open").reduce((sum, issue) => sum + (issue.effort ?? 0), 0)

/** Issues in columns — by lane (My work, Team), by status or by priority — with drag & drop between them. */
export const BoardView = ({ issues, mode, label, sortByDue = false }: BoardViewProps) => {
  const t = useTranslations("issues.board")
  const page = useIssuesPage()
  const laneInfo = useLaneInfo()
  const priorityInfo = usePriorityColumnInfo()
  const sort = sortByDue ? byDueThenUpdate : mode.kind === "priority" ? byRecentUpdate : byPriorityThenUpdate

  if (mode.kind === "priority") {
    const withNone = issues.some((issue) => !issue.priority)
    const priorities: (IssuePriority | null)[] = [...ISSUE_PRIORITIES, ...(withNone ? [null] : [])]
    const columns: IssueBoardColumn[] = priorities.map((priority) => {
      const items = issues.filter((issue) => issue.priority === priority).sort(sort)
      const info = priorityInfo(priority)
      return {
        id: priority ?? "none",
        ...info,
        count: items.length,
        acceptsDrop: true,
        emptyMessage: t("emptyDrop"),
        children: items.map((issue) => (
          <PageIssueCard key={issue.id} issue={issue} draggable footer={<UpdatedFooter issue={issue} />} />
        )),
      }
    })
    return (
      <IssueBoard
        label={label}
        columns={columns}
        fillHeight
        onDropIssue={(columnId, issueId) => {
          const issue = page.issues.find((item) => item.id === issueId)
          const priority = columnId === "none" ? null : (columnId as IssuePriority)
          if (issue && issue.priority !== priority) {
            page.setPriority(issue, priority)
          }
        }}
      />
    )
  }

  const board = mode.kind === "lanes" ? mode.board : null
  const layout = board ? page.prefs.layouts[board] : undefined
  const lanes: LaneId[] = board ? visibleLanes(board, layout) : [...ISSUE_STATUSES]
  const visible = new Set(lanes)
  const laneFor = (issue: Issue): LaneId =>
    board ? laneOf(board, issue, visible, { now: page.now, stars: page.stars, awaitingMyApproval: page.queryContext.awaitingMyApproval }) : issue.status

  const footerFor = (lane: LaneId, issue: Issue): ReactNode => {
    switch (lane) {
      case "_new":
        return <OpenedFooter issue={issue} />
      case "_approve":
        return <UpdatedFooter issue={issue} />
      case "_late":
        return <OverdueFooter issue={issue} />
      case "_urgent":
      case "_fav":
        return <StatusFooter issue={issue} />
    }
    if (board === "mine") {
      return null
    }
    return <UpdatedByFooter issue={issue} />
  }

  const columns: IssueBoardColumn[] = lanes.map((lane) => {
    const items = issues.filter((issue) => laneFor(issue) === lane).sort(sort)
    const info = laneInfo(lane)
    return {
      id: lane,
      ...info,
      count: items.length,
      hours: board === "mine" ? openHours(items) : undefined,
      acceptsDrop: isStatusLane(lane) || lane === "_fav",
      canQuickAdd: lane !== "_late" && lane !== "_approve",
      canHide: !!board && lanes.length > 1,
      emptyMessage:
        lane === "_approve" || lane === "_new" || lane === "_urgent" || lane === "_late" || lane === "_fav"
          ? t(`empty.${lane.slice(1) as "approve" | "new" | "urgent" | "late" | "fav"}`)
          : t("emptyDrop"),
      children: items.map((issue) => (
        <PageIssueCard key={issue.id} issue={issue} draggable footer={footerFor(lane, issue)} />
      )),
    }
  })

  return (
    <IssueBoard
      label={label}
      columns={columns}
      fillHeight
      onDropIssue={(columnId, issueId) => {
        const issue = page.issues.find((item) => item.id === issueId)
        if (!issue) {
          return
        }
        if (columnId === "_fav") {
          if (!page.stars.has(issue.id)) {
            page.toggleStar(issue.id)
          }
          return
        }
        if (isStatusLane(columnId as LaneId) && issue.status !== columnId) {
          page.moveToStatus(issue, columnId as IssueStatus)
        }
      }}
      onQuickAdd={(columnId, title) => {
        const lane = columnId as LaneId
        page.quickCreate({
          title,
          status: isStatusLane(lane) ? lane : "todo",
          priority: lane === "_urgent" ? "urgent" : undefined,
        })
      }}
      onHideColumn={
        board
          ? (columnId) => {
              const hidden = [...(layout?.hidden ?? []), columnId as LaneId]
              prefsStore.setLayout(board, { order: laneOrder(board, layout), hidden })
              page.showToast(t("laneHidden", { lane: laneInfo(columnId as LaneId).title }))
            }
          : undefined
      }
      onReorderColumns={
        board
          ? (ids) => {
              const hidden = layout?.hidden ?? []
              const order = [...(ids as LaneId[]), ...laneOrder(board, layout).filter((lane) => !ids.includes(lane))]
              prefsStore.setLayout(board, { order, hidden })
            }
          : undefined
      }
    />
  )
}
