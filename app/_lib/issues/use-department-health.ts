"use client"

import { useDepartmentIssueTypes } from "./use-department-issue-types"
import { useDepartmentIssues } from "./use-department-issues"

export type DepartmentHealth = "atRisk" | "onTrack"

export type DepartmentHealthData = {
  health: DepartmentHealth
  /** Issues not in a Done status. */
  open: number
  /** Share of SLA clocks still within target, 0–100; null when no open issue has an SLA. */
  slaOnTime: number | null
  /** Open issues past their SLA target. */
  breached: number
  needsTriage: number
  /** The department's active issue types, by name. */
  typeNames: string[]
}

/**
 * A department's health at a glance, for its overview card. Reads the mock
 * issues until the API has issue endpoints — every department shows the same
 * numbers for now. `null` while loading.
 */
export const useDepartmentHealth = (departmentId: number): DepartmentHealthData | null => {
  const { data } = useDepartmentIssues(departmentId)
  const { issueTypes } = useDepartmentIssueTypes(departmentId)

  if (!data) {
    return null
  }

  const open = data.issues.filter((issue) => issue.status.kind !== "DONE")
  const clocks = open.flatMap((issue) => (issue.sla ? [issue.sla] : []))
  const breached = clocks.filter((sla) => !sla.paused && new Date(sla.dueAt).getTime() < data.now).length

  return {
    health: breached > 0 ? "atRisk" : "onTrack",
    open: open.length,
    slaOnTime: clocks.length === 0 ? null : Math.round(((clocks.length - breached) / clocks.length) * 100),
    breached,
    needsTriage: data.needsTriage,
    typeNames: issueTypes.filter((issueType) => !issueType.archived).map((issueType) => issueType.name),
  }
}
