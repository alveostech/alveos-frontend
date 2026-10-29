"use client"

import { useEffect, useState } from "react"
import client from "@/sdk/client"

// One page of the members, sorted by name — enough for a filter at MVP sizes.
const MEMBERS_PAGE_SIZE = 100

type DepartmentFilterOptions = {
  members: { id: number, name: string }[]
  /** Labels already used on the department's issues. */
  labels: string[]
}

const NONE: DepartmentFilterOptions = { members: [], labels: [] }

/**
 * What a department's "+ Filter" fields can pick from beyond its statuses and types: its members
 * (for the assignee) and the labels in use. Empty while loading, on an error, or with no
 * department (`0`).
 */
export const useDepartmentFilterOptions = (departmentId: number) => {
  const [options, setOptions] = useState<DepartmentFilterOptions>(NONE)

  useEffect(() => {
    if (departmentId <= 0) {
      return
    }
    let cancelled = false
    const handler = { targetDepartmentId: departmentId }

    void Promise.all([
      client.departments.listDepartmentUsers({ handler, nItems: MEMBERS_PAGE_SIZE, sorter: "name" }),
      client.issues.listDepartmentIssueLabels({ handler }),
    ])
      .then(([members, labels]) => {
        if (!cancelled) {
          setOptions({
            members: members.status === 200 ? members.data.items.map(({ id, name }) => ({ id, name })) : [],
            labels: labels.status === 200 ? labels.data : [],
          })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOptions(NONE)
        }
      })

    return () => {
      cancelled = true
    }
  }, [departmentId])

  return options
}
