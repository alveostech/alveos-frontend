"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { IssueBoard, type IssueBoardColumn } from "@/app/_components/issue-board/IssueBoard"
import { IssueCard } from "@/app/_components/issue-card/IssueCard"
import { IssueSwimlanes } from "@/app/_components/issue-swimlanes/IssueSwimlanes"
import { MoveStatusModal } from "@/app/_components/move-status-modal/MoveStatusModal"
import { ReopenIssueModal } from "@/app/_components/reopen-issue-modal/ReopenIssueModal"
import { isReopening, useCanReopen } from "@/app/_lib/issues/reopen"
import {
  ISSUE_STATUS_KINDS,
  type BoardIssue,
  type KindPaging,
  type IssueGrouping,
  type IssueStatusKind,
  type MultiDepartmentIssues,
} from "@/app/_lib/issues/types"
import { useBoardOrder } from "@/app/_lib/issues/use-board-order"

type MultiDepartmentBoardProps = {
  data: MultiDepartmentIssues
  /** Names the board for screen readers, e.g. "X200 rollout board". */
  label: string
  /** Ignored when the issues come from one department: the board is then its statuses. */
  group: IssueGrouping
  /** Opens a card's issue, e.g. in the drawer. */
  onOpenIssue: (issueId: number) => void
  /** Marks the first department's row as the lead one, e.g. on a project's board. */
  firstIsLead?: boolean
  /** Off where every card would name the same project (e.g. a project's own board). */
  showProject?: boolean
  /** The issues load page by page, one listing per kind: the board stays grouped by kind, even with one department. */
  paging?: KindPaging
  /** Saves a move; without it, moves stay local. `reopenReason` comes with a closed issue moved out of Done. */
  onMoveIssue?: (issueId: number, statusId: number, reopenReason?: string) => void
  /** Grouped by kind: which kinds show as columns, in order. All of them by default. */
  kinds?: readonly IssueStatusKind[]
  /** Grouped by kind: adds a close button on each column. */
  onHideColumn?: (column: IssueBoardColumn) => void
}

/** A drop on a kind column that still needs a status picked, and where the card lands. */
type PendingMove = { issue: BoardIssue, kind: IssueStatusKind, index: number }

/** A closed issue dropped out of Done, waiting for the reason it's reopened; `place` puts its card where it landed. */
type PendingReopen = { issue: BoardIssue, statusId: number, place: () => void }

/**
 * A board of issues from one or more departments (a project's, every issue I
 * can access). One department: its status columns. Several: grouped by status
 * kind, or one row per department with its own status columns. Moves and
 * reordering are local only, until changes can be saved.
 */
export const MultiDepartmentBoard = ({
  data,
  label,
  group,
  onOpenIssue,
  firstIsLead = false,
  showProject = true,
  paging,
  onMoveIssue,
  kinds = ISSUE_STATUS_KINDS,
  onHideColumn,
}: MultiDepartmentBoardProps) => {
  const t = useTranslations("multiDepartmentIssues")
  const tKind = useTranslations("statusKind")
  // Issue id → the status it was moved to.
  const [movedTo, setMovedTo] = useState<Record<number, number>>({})
  const order = useBoardOrder()
  // Kept apart from the open flag, so the modal keeps its content through the exit animation.
  const [pendingMove, setPendingMove] = useState<PendingMove | null>(null)
  const [moveOpen, setMoveOpen] = useState(false)
  const [pendingReopen, setPendingReopen] = useState<PendingReopen | null>(null)
  const [reopenOpen, setReopenOpen] = useState(false)
  const canReopen = useCanReopen()

  const statusesOf = (departmentId: number) =>
    data.departments.find((entry) => entry.department.id === departmentId)?.statuses ?? []

  const issues = order.sort(
    data.issues.map((issue) => {
      const moved = statusesOf(issue.department.id).find((status) => status.id === movedTo[issue.id])
      return moved ? { ...issue, status: moved } : issue
    }),
  )
  const allIds = issues.map((issue) => issue.id)

  const save = (issueId: number, statusId: number, reopenReason?: string) => {
    if (onMoveIssue) {
      onMoveIssue(issueId, statusId, reopenReason)
    } else {
      setMovedTo((current) => ({ ...current, [issueId]: statusId }))
    }
  }

  // Moves the card (`place`) and saves it; a closed issue moved out of Done first asks why it's reopened.
  const move = (issueId: number, statusId: number, place: () => void) => {
    const issue = issues.find((candidate) => candidate.id === issueId)
    const status = issue && statusesOf(issue.department.id).find((candidate) => candidate.id === statusId)
    if (issue && status && isReopening(issue.status.kind, status.kind)) {
      setPendingReopen({ issue, statusId, place })
      setReopenOpen(true)
      return
    }
    place()
    save(issueId, statusId)
  }

  // Without a department's statuses (an issue shared with the user) a card can't go anywhere; a closed
  // one stays in Done for whoever can't reopen it.
  const canDrag = (issue: BoardIssue) =>
    statusesOf(issue.department.id).length > 0 && (issue.status.kind !== "DONE" || canReopen(issue))

  // Puts the card at `index` among the other cards that `inColumn` keeps.
  const placeIn = (issueId: number, index: number, inColumn: (issue: BoardIssue) => boolean) =>
    order.place(
      allIds,
      issueId,
      issues.filter((issue) => issue.id !== issueId && inColumn(issue)).map((issue) => issue.id),
      index,
    )

  // A status column: its own one reorders the card, another one also moves it. An issue only
  // ever moves between its own department's statuses — its home never changes.
  const dropOnStatus = (statusId: number, issueId: number, index: number) => {
    const issue = issues.find((candidate) => candidate.id === issueId)
    if (!issue || !statusesOf(issue.department.id).some((status) => status.id === statusId)) {
      return
    }
    move(issueId, statusId, () => placeIn(issueId, index, (candidate) => candidate.status.id === statusId))
  }

  const reopenModal = pendingReopen && (
    <ReopenIssueModal
      key={`${pendingReopen.issue.id}-${pendingReopen.statusId}`}
      open={reopenOpen}
      onClose={() => setReopenOpen(false)}
      issueTitle={pendingReopen.issue.title}
      onConfirm={(reason) => {
        pendingReopen.place()
        save(pendingReopen.issue.id, pendingReopen.statusId, reason)
        setReopenOpen(false)
      }}
    />
  )

  const statusColumns = (issuesOfDepartment: BoardIssue[], departmentId: number, compact = false) =>
    statusesOf(departmentId).map((status) => ({
      id: String(status.id),
      title: status.name,
      kind: status.kind,
      cards: issuesOfDepartment
        .filter((issue) => issue.status.id === status.id)
        .map((issue) => ({
          id: issue.id,
          content: <IssueCard issue={issue} now={data.now} draggable={canDrag(issue)} compact={compact} showProject={showProject} onOpen={() => onOpenIssue(issue.id)} />,
        })),
    }))

  if (!paging && data.departments.length <= 1) {
    const departmentId = data.departments[0]?.department.id ?? 0
    return (
      <>
        <IssueBoard
          label={label}
          columns={statusColumns(issues, departmentId)}
          onDropIssue={(columnId, issueId, index) => dropOnStatus(Number(columnId), issueId, index)}
        />
        {reopenModal}
      </>
    )
  }

  if (!paging && group === "department") {
    return (
      <>
        <IssueSwimlanes
        lanes={data.departments.map(({ department }, index) => {
          const ofDepartment = issues.filter((issue) => issue.department.id === department.id)
          return {
            id: String(department.id),
            title: department.name,
            meta: t("laneCount", { count: ofDepartment.length }),
            badge: firstIsLead && index === 0 ? t("lead") : undefined,
            content: (
              <IssueBoard
                label={t("laneBoardLabel", { department: department.name })}
                columns={statusColumns(ofDepartment, department.id, true)}
                onDropIssue={(columnId, issueId, dropIndex) => dropOnStatus(Number(columnId), issueId, dropIndex)}
              />
            ),
          }
        })}
        />
        {reopenModal}
      </>
    )
  }

  // Grouped by kind, a column doesn't name a status: moving to another kind asks which of the
  // department's statuses to use. Within its own kind, the card is only reordered.
  const moveOptions = pendingMove
    ? statusesOf(pendingMove.issue.department.id).filter((status) => status.kind === pendingMove.kind)
    : []

  return (
    <>
      <IssueBoard
        label={label}
        onHideColumn={onHideColumn}
        columns={kinds.map((kind) => ({
          id: kind,
          title: tKind(kind),
          total: paging?.[kind].total,
          end: paging?.[kind].end,
          cards: issues
            .filter((issue) => issue.status.kind === kind)
            .map((issue) => ({
              id: issue.id,
              content: <IssueCard issue={issue} now={data.now} draggable={canDrag(issue)} showContext showProject={showProject} onOpen={() => onOpenIssue(issue.id)} />,
            })),
        }))}
        onDropIssue={(columnId, issueId, index) => {
          const issue = issues.find((candidate) => candidate.id === issueId)
          const kind = ISSUE_STATUS_KINDS.find((candidate) => candidate === columnId)
          if (!issue || !kind) {
            return
          }
          if (issue.status.kind === kind) {
            placeIn(issueId, index, (candidate) => candidate.status.kind === kind)
            return
          }
          // The department has no status of that kind: nowhere to move it.
          if (!statusesOf(issue.department.id).some((status) => status.kind === kind)) {
            return
          }
          setPendingMove({ issue, kind, index })
          setMoveOpen(true)
        }}
      />
      {pendingMove && (
        <MoveStatusModal
          key={`${pendingMove.issue.id}-${pendingMove.kind}`}
          open={moveOpen}
          onClose={() => setMoveOpen(false)}
          issueTitle={pendingMove.issue.title}
          departmentName={pendingMove.issue.department.name}
          statuses={moveOptions}
          onConfirm={(statusId) => {
            setMoveOpen(false)
            move(pendingMove.issue.id, statusId, () =>
              placeIn(pendingMove.issue.id, pendingMove.index, (candidate) => candidate.status.kind === pendingMove.kind))
          }}
        />
      )}
      {reopenModal}
    </>
  )
}
