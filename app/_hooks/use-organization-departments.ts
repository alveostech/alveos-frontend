import { useEffect, useState } from "react"
import client from "@/sdk/client"

export type DepartmentOption = {
  id: number
  name: string
  /** What its issues' numbers start with, e.g. SUP, when the source loads it. */
  issuePrefix?: string
}

/** A `DepartmentOption` with its admins, e.g. to make them a new project's admins, and its issues ("open" is not Done). */
export type DepartmentWithAdmins = DepartmentOption & { admins: { id: number, name: string }[], issueCounts: { open: number, total: number } }

// One page of the paginated endpoint, sorted by name — enough for pickers at MVP sizes;
// revisit (searchable select) if organizations get bigger.
const DEPARTMENTS_PAGE_SIZE = 100

/**
 * The organization's departments as `{ id, name, admins }` options for a picker, (re)loaded each time
 * `enabled` turns true — e.g. when a dialog opens. `departments` is `null` while loading.
 */
export const useOrganizationDepartments = (enabled: boolean, organizationId: number) => {
  const [departments, setDepartments] = useState<DepartmentWithAdmins[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!enabled) {
      return
    }

    let cancelled = false

    void Promise.resolve()
      .then(() => {
        setDepartments(null)
        setError(false)
        return client.departments.listOrganizationDepartments({
          handler: { targetOrganizationId: organizationId },
          nItems: DEPARTMENTS_PAGE_SIZE,
          sorter: "name",
        })
      })
      .then(({ status, data }) => {
        if (cancelled) {
          return
        }
        if (status !== 200) {
          setError(true)
          return
        }
        setDepartments(data.items.map(({ id, name, issuePrefix, admins, issueCounts }) => ({
          id,
          name,
          issuePrefix,
          admins: admins.map((admin) => ({ id: admin.id, name: admin.name })),
          issueCounts,
        })))
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [enabled, organizationId])

  return { departments, error }
}
