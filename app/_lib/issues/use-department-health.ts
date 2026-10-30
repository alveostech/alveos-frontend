"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"
import { useDepartmentIssueTypes } from "./use-department-issue-types"
import { useDepartmentTriageCount } from "./use-needs-triage"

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
 * A department's health at a glance, for its overview card. `null` while loading, or if
 * loading failed. The API has no SLA clocks yet: those read as none.
 */
export const useDepartmentHealth = (departmentId: number): DepartmentHealthData | null => {
  const { issueTypes } = useDepartmentIssueTypes(departmentId)
  const [open, setOpen] = useState<number | null>(null)
  const needsTriage = useDepartmentTriageCount(departmentId)

  useEffect(() => {
    let cancelled = false

    // the count is all that's needed: one item per page keeps the answer small
    void client.issues
      .listDepartmentIssues({
        handler: { targetDepartmentId: departmentId },
        nItems: 1,
        filters: [{ field: "statusKind", operator: "IS_NONE_OF", values: ["DONE"] }],
      })
      .then(({ status, data }) => {
        if (!cancelled) {
          setOpen(status === 200 ? data.pagination.totalItems : null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOpen(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [departmentId])

  if (open === null) {
    return null
  }

  return {
    // TODO: from the SLA clocks, once the API computes them
    health: "onTrack",
    open,
    slaOnTime: null,
    breached: 0,
    needsTriage,
    typeNames: issueTypes.filter((issueType) => !issueType.archived).map((issueType) => issueType.name),
  }
}
