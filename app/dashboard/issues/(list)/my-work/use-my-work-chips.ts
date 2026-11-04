"use client"

import { useMyWorkQueryState } from "@/app/_hooks/use-my-work-query-state"
import { useIssueChipFilters, type IssueChipValues } from "@/app/_lib/issues/use-issue-chip-filters"
import { useProjectChipOptions } from "@/app/_lib/issues/use-project-chip-options"
import { useSession } from "@/app/_providers/session-provider"

/**
 * The departments I belong to in every organization, since My work spans them all; each named after
 * its organization too when there's more than one.
 */
const useMyDepartmentsEverywhere = () => {
  const memberships = useSession().memberships.filter(({ blocked }) => !blocked)
  const several = memberships.length > 1
  return memberships
    .flatMap(({ organization, departmentUsers }) =>
      departmentUsers.map(({ department }) => ({
        id: department.id,
        name: several ? [department.name, organization.name].join(" · ") : department.name,
      })))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** The chips of My work, from the URL, so the bar and the list read the same choice. */
export const useMyWorkChips = () => {
  const [values, setValues] = useMyWorkQueryState()
  // Only what changed: a key sent as undefined would count as a change.
  const onChange = ({ department, priority, project }: Partial<IssueChipValues>) => setValues({
    ...(department !== undefined && { department }),
    ...(priority !== undefined && { priority }),
    ...(project !== undefined && { project }),
  })
  // The projects of the active organization only, though My work spans them all.
  const projectOptions = useProjectChipOptions(values.project)
  return useIssueChipFilters(values, onChange, useMyDepartmentsEverywhere(), { projectOptions })
}
