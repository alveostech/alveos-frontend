"use client"

import { IssueFilterBar } from "@/app/_components/issue-filter-bar/IssueFilterBar"
import { useMyWorkChips } from "./use-my-work-chips"

export const MyWorkFilters = () => {
  const { filters } = useMyWorkChips()
  return <IssueFilterBar id="my-work-filter" filters={filters} canAddFilter={false} />
}
