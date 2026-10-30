"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { BulkActionBar } from "@/app/_components/bulk-action-bar/BulkActionBar"
import { IssueTable } from "@/app/_components/issue-table/IssueTable"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { useDepartmentIssues } from "@/app/_lib/issues/use-department-issues"
import { useDepartment } from "../../department-context"

// One group per department status, in board order. The bulk actions don't do anything yet.
export const DepartmentList = () => {
  const t = useTranslations("department.issues")
  const { department } = useDepartment()
  const { data, loading } = useDepartmentIssues(department.id)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<number>>(new Set())
  const { openIssue } = useIssueDrawerQueryState()

  if (!data) {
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
        groups={data.statuses.map((status) => ({
          id: String(status.id),
          title: status.name,
          kind: status.kind,
          issues: data.issues.filter((issue) => issue.status.id === status.id),
        }))}
      />
    </div>
  )
}
