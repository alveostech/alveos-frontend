"use client"

import { useMyDepartments } from "@/app/_hooks/use-my-departments"
import { useMyWorkQueryState } from "@/app/_hooks/use-my-work-query-state"
import { useIssueChipFilters, type IssueChipValues } from "@/app/_lib/issues/use-issue-chip-filters"

/** The chips of My work, from the URL, so the bar and the list read the same choice. */
export const useMyWorkChips = () => {
  const [values, setValues] = useMyWorkQueryState()
  // Only what changed: a key sent as undefined would count as a change.
  const onChange = ({ department, priority }: Partial<IssueChipValues>) => setValues({
    ...(department !== undefined && { department }),
    ...(priority !== undefined && { priority }),
  })
  return useIssueChipFilters(values, onChange, useMyDepartments())
}
