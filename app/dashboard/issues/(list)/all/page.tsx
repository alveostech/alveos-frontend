"use client"

import { useTranslations } from "next-intl"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { IssueColumnsMenu } from "@/app/_components/issue-columns-menu/IssueColumnsMenu"
import { IssueWorkspace } from "@/app/_components/issue-workspace/IssueWorkspace"
import { MultiDepartmentBoard } from "@/app/_components/multi-department-issues/MultiDepartmentBoard"
import { MultiDepartmentList } from "@/app/_components/multi-department-issues/MultiDepartmentList"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useAllIssuesQueryState } from "@/app/_hooks/use-all-issues-query-state"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { useAllIssues } from "@/app/_lib/issues/use-all-issues"

// Every issue the user can access, across departments: grouped by status kind,
// since departments share no statuses. The chips and the columns menu have no
// options yet, and custom-field filters only exist on a single department's view.
const AllIssuesPage = () => {
  const t = useTranslations("issues.all")
  const tFilters = useTranslations("issueFilters")
  const [{ layout }, setQueryState] = useAllIssuesQueryState()
  const { data, loading } = useAllIssues()
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const { openIssue } = useIssueDrawerQueryState()

  return (
    <IssueWorkspace
      id="all-issues"
      layout={layout}
      onLayoutChange={(nextLayout) => setQueryState({ layout: nextLayout })}
      filters={[
        { id: "department", label: tFilters("departmentAll"), items: [] },
        { id: "assignee", label: tFilters("assigneeAnyone"), items: [] },
        { id: "type", label: tFilters("typeAll"), items: [] },
        { id: "priority", label: tFilters("priorityAny"), items: [] },
      ]}
      actions={layout === "board" && <IssueColumnsMenu id="all-issues-columns" />}
    >
      {!data ? (
        showLoadingSkeleton && <Skeleton count={6} />
      ) : layout === "board" ? (
        <MultiDepartmentBoard data={data} label={t("boardLabel")} group="kind" onOpenIssue={openIssue} />
      ) : (
        <MultiDepartmentList id="all-issues-table" data={data} label={t("listLabel")} group="kind" onOpenIssue={openIssue} />
      )}
      <UrlIssueDrawer />
    </IssueWorkspace>
  )
}

export default AllIssuesPage
