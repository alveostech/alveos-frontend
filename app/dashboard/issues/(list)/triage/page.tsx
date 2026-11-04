"use client"

import { useCallback, useState } from "react"
import { useTranslations } from "next-intl"
import { Callout } from "@/app/_components/callout/Callout"
import { GroupedList } from "@/app/_components/grouped-list/GroupedList"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { IssueFilterBar } from "@/app/_components/issue-filter-bar/IssueFilterBar"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { TriageIssueRow } from "@/app/_components/work-item-row/TriageIssueRow"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { useTriageQueryState } from "@/app/_hooks/use-triage-query-state"
import type { IssueDetail } from "@/app/_lib/issues/types"
import { useNeedsTriage } from "@/app/_lib/issues/use-needs-triage"

// Customer issues submitted with required fields missing, one group per
// department. Filling them in from the drawer takes an issue off this list and
// onto its department's board.
const NeedsTriagePage = () => {
  const t = useTranslations("issues.triage")
  const tFilters = useTranslations("issueFilters")
  const { data, loading, error } = useNeedsTriage()
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const { openIssue } = useIssueDrawerQueryState()
  const [{ department: departmentId }, setQueryState] = useTriageQueryState()
  const { toast, show: showToast, dismiss: dismissToast } = useToast()
  // Issues completed here, now on their board.
  const [completedIds, setCompletedIds] = useState<ReadonlySet<number>>(new Set())

  // An issue whose required fields are all filled in leaves the list.
  const handleIssueChange = useCallback(
    (issue: IssueDetail) => {
      const waiting = !completedIds.has(issue.id) && (data?.issues.some((item) => item.id === issue.id) ?? false)
      if (waiting && issue.fields.every((field) => !field.required || field.value !== null)) {
        setCompletedIds((current) => new Set(current).add(issue.id))
        showToast(t("completed", { title: issue.title, department: issue.department.name }))
      }
    },
    [data, completedIds, showToast, t],
  )

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }

  if (!data) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }

  const pending = data.issues.filter((issue) => !completedIds.has(issue.id))
  const departments = [...new Map(data.issues.map((issue) => [issue.department.id, issue.department])).values()]
  const department = departments.find((item) => item.id === departmentId)
  const shown = department ? pending.filter((issue) => issue.department.id === department.id) : pending

  return (
    <div className="flex flex-col gap-4">
      <IssueFilterBar
        id="triage-filter"
        canAddFilter={false}
        department={department}
        filters={[
          {
            id: "department",
            label: department ? tFilters("department", { department: department.name }) : tFilters("departmentAll"),
            items: departments.map((item) => ({
              id: String(item.id),
              label: item.name,
              onSelect: () => setQueryState({ department: item.id }),
            })),
            search: {
              placeholder: tFilters("departmentSearch"),
              allItem: { id: "all", label: t("allDepartments"), onSelect: () => setQueryState({ department: null }) },
            },
          },
        ]}
      />

      <Callout tone="accent">{t("explanation")}</Callout>

      <GroupedList
        label={t("label")}
        emptyMessage={t("empty")}
        groups={departments
          .filter((item) => !department || item.id === department.id)
          .map((item) => ({
            id: String(item.id),
            title: item.name,
            rows: shown
              .filter((issue) => issue.department.id === item.id)
              .map((issue) => ({
                id: String(issue.id),
                content: <TriageIssueRow issue={issue} now={data.now} onOpen={() => openIssue(issue.id)} />,
              })),
          }))}
      />

      <UrlIssueDrawer onIssueChange={handleIssueChange} />
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}

export default NeedsTriagePage
