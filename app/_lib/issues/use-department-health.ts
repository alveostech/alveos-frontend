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
 * A department's health at a glance, for its overview card: at risk while an issue breaches its
 * SLA. `null` while loading, or if loading failed; the SLA figures read as none if theirs fails.
 */
export const useDepartmentHealth = (departmentId: number): DepartmentHealthData | null => {
  const { issueTypes } = useDepartmentIssueTypes(departmentId)
  const [open, setOpen] = useState<number | null>(null)
  const [sla, setSla] = useState<{ slaOnTime: number | null, breached: number } | null>(null)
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

    void client.issues.getDepartmentOverview({ handler: { targetDepartmentId: departmentId } })
      .then(({ status, data }) => (status === 200 ? { slaOnTime: data.slaOnTime, breached: data.breachedCount } : null))
      .catch(() => null)
      .then((loaded) => {
        if (!cancelled) {
          setSla(loaded)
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
    health: sla && sla.breached > 0 ? "atRisk" : "onTrack",
    open,
    slaOnTime: sla?.slaOnTime ?? null,
    breached: sla?.breached ?? 0,
    needsTriage,
    typeNames: issueTypes.filter((issueType) => !issueType.archived).map((issueType) => issueType.name),
  }
}
