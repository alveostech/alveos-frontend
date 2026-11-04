"use client"

import { useTranslations } from "next-intl"
import { BoardLayoutButton } from "@/app/_components/board-layout-modal/BoardLayoutButton"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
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
import { useBoardLayout } from "@/app/_lib/issues/use-board-layout"
import { useIssueChipFilters } from "@/app/_lib/issues/use-issue-chip-filters"
import { useProjectChipOptions } from "@/app/_lib/issues/use-project-chip-options"
import { IssueFiltersProvider } from "@/app/_providers/issue-filters-provider"
import { useActiveSavedView, useSaveIssuesView } from "@/app/_providers/saved-views-provider"

// Every issue the user can open in the active organization: grouped by status kind, since
// departments share no statuses, each kind loading more as it scrolls. Custom-field filters
// only exist on a single department's view.
const AllIssues = () => {
  const t = useTranslations("issues.all")
  const tDepartment = useTranslations("department.issues")
  const tStatusKind = useTranslations("statusKind")
  const tLayout = useTranslations("boardLayoutModal")
  const [{ layout, ...chips }, setQueryState] = useAllIssuesQueryState()
  const departments = useReachableDepartments()
  const projectOptions = useProjectChipOptions(chips.project)
  const { filters, activeFilters, apiFilters } = useIssueChipFilters(chips, setQueryState, departments ?? [], { projectOptions })
  const { data, byKind, loading, error, loadMore, moveIssue } = useAllIssues(apiFilters)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const { openIssue } = useIssueDrawerQueryState()
  const { toast, show: showToast, dismiss: dismissToast } = useToast()
  const saveView = useSaveIssuesView()
  const boardLayout = useBoardLayout("all-issues", ISSUE_STATUS_KINDS)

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
          {layout === "board" && (
            <BoardLayoutButton
              boardName={t("listLabel")}
              columns={boardLayout.order.map((kind) => ({ id: kind, title: tStatusKind(kind), count: byKind[kind].total }))}
              hidden={boardLayout.hidden}
              onChange={boardLayout.setLayout}
              onReset={boardLayout.reset}
            />
          )}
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
        <MultiDepartmentBoard
          data={data}
          label={t("boardLabel")}
          group="kind"
          onOpenIssue={openIssue}
          paging={paging("h-16")}
          onMoveIssue={move}
          kinds={boardLayout.visible}
          onHideColumn={(column) => {
            boardLayout.hide(column.id)
            showToast(tLayout("hidden", { column: column.title }))
          }}
        />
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
