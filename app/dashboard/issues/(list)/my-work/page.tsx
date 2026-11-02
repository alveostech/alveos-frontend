"use client"

import { useTranslations } from "next-intl"
import { UrlIssueDrawer } from "@/app/_components/issue-detail/UrlIssueDrawer"
import { IssueWorkspace } from "@/app/_components/issue-workspace/IssueWorkspace"
import { SaveViewButton } from "@/app/_components/save-view-button/SaveViewButton"
import { useMyWorkQueryState } from "@/app/_hooks/use-my-work-query-state"
import { MOCK_SAVED_VIEW_AUDIENCE } from "@/app/_lib/issues/saved-views-mock"
import { ISSUE_STATUS_KINDS } from "@/app/_lib/issues/types"
import { IssueFiltersProvider } from "@/app/_providers/issue-filters-provider"
import { useActiveSavedView, useSaveIssuesView } from "@/app/_providers/saved-views-provider"
import { MyWorkList } from "./MyWorkList"
import { useMyWorkChips } from "./use-my-work-chips"

const MyWorkPage = () => {
  const tStatusKind = useTranslations("statusKind")
  const [{ layout }, setQueryState] = useMyWorkQueryState()
  const { filters, activeFilters } = useMyWorkChips()
  const activeView = useActiveSavedView()
  const saveView = useSaveIssuesView()

  return (
    // Shares "+ Filter"'s filters between the bar and "Save view"; each saved view starts from its own.
    <IssueFiltersProvider key={activeView?.id} initial={activeView?.appliedFilters}>
      <IssueWorkspace
        id="my-work"
        layout={layout}
        onLayoutChange={(nextLayout) => setQueryState({ layout: nextLayout })}
        filters={filters}
        actions={
          <SaveViewButton
            onSave={saveView}
            columns={ISSUE_STATUS_KINDS.map((kind) => ({ id: kind, label: tStatusKind(kind) }))}
            audience={MOCK_SAVED_VIEW_AUDIENCE}
            activeFilters={activeFilters}
          />
        }
      >
        <MyWorkList />
        <UrlIssueDrawer />
      </IssueWorkspace>
    </IssueFiltersProvider>
  )
}

export default MyWorkPage
