"use client"

import { useState, type ComponentProps } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { Callout } from "@/app/_components/callout/Callout"
import { GroupedList, type GroupedListGroup } from "@/app/_components/grouped-list/GroupedList"
import { MultiDepartmentBoard } from "@/app/_components/multi-department-issues/MultiDepartmentBoard"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { ChecklistItemRow } from "@/app/_components/work-item-row/ChecklistItemRow"
import { IssueRow } from "@/app/_components/work-item-row/IssueRow"
import { SourceRow } from "@/app/_components/work-item-row/SourceRow"
import { WorkItemMeta } from "@/app/_components/work-item-row/WorkItemRow"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { useMyWorkQueryState } from "@/app/_hooks/use-my-work-query-state"
import { fromDateKey, type MyWorkItem } from "@/app/_lib/issues/my-work"
import { ISSUE_STATUS_KINDS, type ChecklistItem, type KindPaging } from "@/app/_lib/issues/types"
import { saveChecklistItemDone, type useMyWork } from "@/app/_lib/issues/use-my-work"
import { useIssueFilters } from "@/app/_providers/issue-filters-provider"
import { MyWorkEmpty } from "./MyWorkEmpty"

type MyWorkListProps = Pick<ComponentProps<typeof MultiDepartmentBoard>, "kinds" | "onHideColumn"> & {
  /** Loaded by the page, whose "Layout" counts the same issues. */
  work: ReturnType<typeof useMyWork>
}

export const MyWorkList = ({ work, kinds, onHideColumn }: MyWorkListProps) => {
  const t = useTranslations("issues.myWork")
  const format = useFormatter()
  const { applied } = useIssueFilters()
  const [{ layout, department, priority, project }] = useMyWorkQueryState()
  const chipPicked = department !== null || priority !== null || project !== null
  const { groups, issues, now, today, loading, error } = work
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  // A ticked item stays on the list, struck through, until the next load: a misclick can be undone.
  const [checkedIds, setCheckedIds] = useState<ReadonlySet<number>>(new Set())
  const [saveFailed, setSaveFailed] = useState(false)
  const { openIssue } = useIssueDrawerQueryState()

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }

  if (!groups || !today) {
    return showLoadingSkeleton ? <Skeleton count={6} /> : null
  }

  // With a filter on, the list stays: it's the filter that left it empty.
  const nothingAssigned = !issues.length && Object.values(groups).every((group) => !group.length)
  if (nothingAssigned && !chipPicked && !applied.length) {
    return <MyWorkEmpty />
  }

  if (layout === "board") {
    // Grouped by kind, like All issues. No department's statuses: the cards can't be moved yet.
    const paging = Object.fromEntries(ISSUE_STATUS_KINDS.map((kind) => [
      kind,
      { total: issues.filter((issue) => issue.status.kind === kind).length, end: null },
    ])) as KindPaging
    return (
      <MultiDepartmentBoard
        data={{ departments: [], issues, now, today }}
        label={t("boardLabel")}
        group="kind"
        onOpenIssue={openIssue}
        paging={paging}
        kinds={kinds}
        onHideColumn={onHideColumn}
      />
    )
  }

  const showChecked = (id: number, checked: boolean) =>
    setCheckedIds((current) => {
      const next = new Set(current)
      if (checked) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return next
    })

  const toggleChecked = async(item: ChecklistItem, checked: boolean) => {
    setSaveFailed(false)
    showChecked(item.id, checked)
    if (!(await saveChecklistItemDone(item, checked))) {
      showChecked(item.id, !checked)
      setSaveFailed(true)
    }
  }

  // Today's rows need no due date: the group says it.
  const dueMeta = (due: string | null, overdue: boolean) =>
    due !== null &&
    due !== today && (
      <WorkItemMeta tone={overdue ? "danger" : "default"}>
        {t("due", { relative: format.relativeTime(fromDateKey(due), { now: fromDateKey(today), unit: "day" }) })}
      </WorkItemMeta>
    )

  const toRows = (items: MyWorkItem[], overdue = false): GroupedListGroup["rows"] =>
    items.map((entry) =>
      entry.kind === "issue"
        ? {
            id: `issue-${entry.issue.id}`,
            content: (
              <IssueRow
                issue={entry.issue}
                extraMeta={dueMeta(entry.issue.due, overdue)}
                onOpen={() => openIssue(entry.issue.id)}
              />
            ),
          }
        : {
            id: `checklist-${entry.item.id}`,
            content: (
              <ChecklistItemRow
                item={entry.item}
                checked={checkedIds.has(entry.item.id)}
                onCheckedChange={(checked) => void toggleChecked(entry.item, checked)}
                extraMeta={dueMeta(entry.item.due, overdue)}
                onOpen={() => openIssue(entry.item.issue.id)}
              />
            ),
          },
    )

  return (
    <div className="flex flex-col gap-4">
      {saveFailed && <Callout tone="warning">{t("saveError")}</Callout>}
      <GroupedList
        label={t("label")}
        emptyMessage={t("empty")}
        groups={[
          {
            id: "sources",
            title: t("groups.sources"),
            rows: groups.sources.map((source) => ({
              id: `source-${source.id}`,
              content: (
                <SourceRow
                  source={source}
                  onReview={() => openIssue(source.issue.id, source.id)}
                  onOpen={() => openIssue(source.issue.id)}
                />
              ),
            })),
          },
          { id: "overdue", title: t("groups.overdue"), tone: "danger", rows: toRows(groups.overdue, true) },
          { id: "today", title: t("groups.today"), rows: toRows(groups.today) },
          { id: "upcoming", title: t("groups.upcoming"), rows: toRows(groups.upcoming) },
        ]}
      />
    </div>
  )
}
