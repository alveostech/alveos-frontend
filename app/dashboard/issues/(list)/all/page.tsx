"use client"

import { useTranslations } from "next-intl"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { IssueColumnsMenu } from "@/app/_components/issue-columns-menu/IssueColumnsMenu"
import { IssueWorkspace } from "@/app/_components/issue-workspace/IssueWorkspace"
import { MultiDepartmentBoard } from "@/app/_components/multi-department-issues/MultiDepartmentBoard"
import { MultiDepartmentList } from "@/app/_components/multi-department-issues/MultiDepartmentList"
import { SaveViewButton } from "@/app/_components/save-view-button/SaveViewButton"
import { ScrollSentinel } from "@/app/_components/scroll-sentinel/ScrollSentinel"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { useAllIssuesQueryState } from "@/app/_hooks/use-all-issues-query-state"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useIssueDrawerQueryState } from "@/app/_hooks/use-issue-drawer-query-state"
import { useReachableDepartments } from "@/app/_hooks/use-my-departments"
import { MOCK_SAVED_VIEW_AUDIENCE } from "@/app/_lib/issues/saved-views-mock"
import { ISSUE_STATUS_KINDS, type IssueStatusKind, type KindPaging } from "@/app/_lib/issues/types"
import { useAllIssues } from "@/app/_lib/issues/use-all-issues"
import { useIssueChipFilters } from "@/app/_lib/issues/use-issue-chip-filters"
import { IssueFiltersProvider } from "@/app/_providers/issue-filters-provider"
import { useActiveSavedView, useSaveIssuesView } from "@/app/_providers/saved-views-provider"

// Every issue the user can open in the active organization: grouped by status kind, since
// departments share no statuses, each kind loading more as it scrolls. Custom-field filters
// only exist on a single department's view.
const AllIssues = () => {
  const t = useTranslations("issues.all")
  const tDepartment = useTranslations("department.issues")
  const tStatusKind = useTranslations("statusKind")
  const [{ layout, ...chips }, setQueryState] = useAllIssuesQueryState()
  const departments = useReachableDepartments()
  const { filters, activeFilters, apiFilters } = useIssueChipFilters(chips, setQueryState, departments ?? [], { perDepartment: true, alwaysShow: true })
  const { data, byKind, loading, error, loadMore, moveIssue } = useAllIssues(apiFilters)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const { openIssue } = useIssueDrawerQueryState()
  const { toast, show: showToast, dismiss: dismissToast } = useToast()
  const saveView = useSaveIssuesView()

  const sentinel = (kind: IssueStatusKind, className?: string) => (
    <ScrollSentinel
      className={className}
      loading={byKind[kind].loading}
      hasMore={byKind[kind].page < byKind[kind].totalPages}
      onLoadMore={() => loadMore(kind)}
    />
  )
  const paging = (className?: string) => Object.fromEntries(ISSUE_STATUS_KINDS.map((kind) => [
    kind,
    { total: byKind[kind].total, end: sentinel(kind, className) },
  ])) as KindPaging

  const move = (issueId: number, statusId: number) => {
    void moveIssue(issueId, statusId).then((ok) => {
      if (!ok) {
        showToast(tDepartment("moveError"))
      }
    })
  }

  return (
    <IssueWorkspace
      id="all-issues"
      layout={layout}
      onLayoutChange={(nextLayout) => setQueryState({ layout: nextLayout })}
      filters={filters}
      actions={
        <>
          {layout === "board" && <IssueColumnsMenu id="all-issues-columns" />}
          <SaveViewButton
            onSave={saveView}
            layout={layout}
            columns={ISSUE_STATUS_KINDS.map((kind) => ({ id: kind, label: tStatusKind(kind) }))}
            audience={MOCK_SAVED_VIEW_AUDIENCE}
            activeFilters={activeFilters}
          />
        </>
      }
    >
      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
      ) : !data || loading ? (
        showLoadingSkeleton && <Skeleton count={6} />
      ) : layout === "board" ? (
        <MultiDepartmentBoard data={data} label={t("boardLabel")} group="kind" onOpenIssue={openIssue} paging={paging("h-16")} onMoveIssue={move} />
      ) : (
        <MultiDepartmentList id="all-issues-table" data={data} label={t("listLabel")} group="kind" onOpenIssue={openIssue} paging={paging()} />
      )}
      <Toast toast={toast} onDismiss={dismissToast} />
      <UrlIssueDrawer />
    </IssueWorkspace>
  )
}

// Shares "+ Filter"'s filters between the bar and "Save view"; each saved view starts from its own.
const AllIssuesPage = () => {
  const activeView = useActiveSavedView()
  return (
    <IssueFiltersProvider key={activeView?.id} initial={activeView?.appliedFilters}>
      <AllIssues />
    </IssueFiltersProvider>
  )
}

export default AllIssuesPage
