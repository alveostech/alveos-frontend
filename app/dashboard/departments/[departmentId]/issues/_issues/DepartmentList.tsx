"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { BulkActionBar } from "@/app/_components/bulk-action-bar/BulkActionBar"
import { IssueTable } from "@/app/_components/issue-table/IssueTable"
import { ScrollSentinel } from "@/app/_components/scroll-sentinel/ScrollSentinel"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { toApiFilters } from "@/app/_lib/issues/issue-api-filters"
import { useDepartmentIssues } from "@/app/_lib/issues/use-department-issues"
import { useIssueFilters } from "@/app/_providers/issue-filters-provider"
import { useDepartment } from "../../department-context"

// One group per department status, in board order, each loading its issues as the page scrolls.
// The bulk actions don't do anything yet.
export const DepartmentList = () => {
  const t = useTranslations("department.issues")
  const { department } = useDepartment()
  const { applied } = useIssueFilters()
  const { data, loading, error, loadMore } = useDepartmentIssues(department.id, toApiFilters(applied))
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<number>>(new Set())
  const { openIssue } = useIssueDrawerQueryState()

  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }
  if (!data || loading) {
    return showLoadingSkeleton ? <Skeleton count={6} /> : null
  }

  return (
    <div className="flex min-h-0 flex-col gap-4">
      {selectedIds.size > 0 && (
        <BulkActionBar
          count={selectedIds.size}
          onClear={() => setSelectedIds(new Set())}
          actions={[
            { id: "status", label: t("bulk.changeStatus") },
            { id: "assign", label: t("bulk.assign") },
            { id: "priority", label: t("bulk.priority") },
            { id: "project", label: t("bulk.moveToProject") },
            { id: "label", label: t("bulk.addLabel") },
          ]}
        />
      )}

      <IssueTable
        id="department-issues-table"
        label={t("listLabel", { department: department.name })}
        now={data.now}
        today={data.today}
        selection={{ selectedIds, onChange: setSelectedIds }}
        onOpenIssue={openIssue}
        groups={data.statuses.map((status) => {
          const group = data.byStatus[status.id]
          return {
            id: String(status.id),
            title: status.name,
            kind: status.kind,
            issues: group?.issues ?? [],
            total: group?.total,
            end: group && (
              <ScrollSentinel
                loading={group.loading}
                hasMore={group.page < group.totalPages}
                onLoadMore={() => loadMore(status.id)}
              />
            ),
          }
        })}
      />
    </div>
  )
}
