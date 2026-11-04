"use client"

import { useTranslations } from "next-intl"
import { BoardLayoutButton } from "@/app/_components/board-layout-modal/BoardLayoutButton"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { IssueWorkspace } from "@/app/_components/issue-workspace/IssueWorkspace"
import { SaveViewButton } from "@/app/_components/save-view-button/SaveViewButton"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { useMyWorkQueryState } from "@/app/_hooks/use-my-work-query-state"
import { MOCK_SAVED_VIEW_AUDIENCE } from "@/app/_lib/issues/saved-views-mock"
import { ISSUE_STATUS_KINDS } from "@/app/_lib/issues/types"
import { useBoardLayout } from "@/app/_lib/issues/use-board-layout"
import { useMyWork } from "@/app/_lib/issues/use-my-work"
import { IssueFiltersProvider } from "@/app/_providers/issue-filters-provider"
import { useActiveSavedView, useSaveIssuesView } from "@/app/_providers/saved-views-provider"
import { MyWorkList } from "./MyWorkList"
import { useMyWorkChips } from "./use-my-work-chips"

const MyWorkPage = () => {
  const t = useTranslations("issues.myWork")
  const tStatusKind = useTranslations("statusKind")
  const tLayout = useTranslations("boardLayoutModal")
  const [{ layout, project }, setQueryState] = useMyWorkQueryState()
  const { filters, activeFilters, workFilters } = useMyWorkChips()
  const work = useMyWork(workFilters, project)
  const activeView = useActiveSavedView()
  const saveView = useSaveIssuesView()
  const boardLayout = useBoardLayout("my-work", ISSUE_STATUS_KINDS)
  const { toast, show: showToast, dismiss: dismissToast } = useToast()

  return (
    // Shares "+ Filter"'s filters between the bar and "Save view"; each saved view starts from its own.
    <IssueFiltersProvider key={activeView?.id} initial={activeView?.appliedFilters}>
      <IssueWorkspace
        id="my-work"
        layout={layout}
        onLayoutChange={(nextLayout) => setQueryState({ layout: nextLayout })}
        filters={filters}
        actions={
          <>
            {layout === "board" && (
              <BoardLayoutButton
                boardName={t("label")}
                columns={boardLayout.order.map((kind) => ({
                  id: kind,
                  title: tStatusKind(kind),
                  count: work.issues.filter((issue) => issue.status.kind === kind).length,
                }))}
                hidden={boardLayout.hidden}
                onChange={boardLayout.setLayout}
                onReset={boardLayout.reset}
              />
            )}
            <SaveViewButton
              onSave={saveView}
              columns={ISSUE_STATUS_KINDS.map((kind) => ({ id: kind, label: tStatusKind(kind) }))}
              audience={MOCK_SAVED_VIEW_AUDIENCE}
              activeFilters={activeFilters}
            />
          </>
        }
      >
        <MyWorkList
          work={work}
          kinds={boardLayout.visible}
          onHideColumn={(column) => {
            boardLayout.hide(column.id)
            showToast(tLayout("hidden", { column: column.title }))
          }}
        />
        <Toast toast={toast} onDismiss={dismissToast} />
        <UrlIssueDrawer />
      </IssueWorkspace>
    </IssueFiltersProvider>
  )
}

export default MyWorkPage
