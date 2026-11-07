import { useState } from "react"
import { useSession } from "@/app/_providers/session-provider"

const storageKey = (organizationId: number) => `alvyDepartment:${organizationId}`

const storedId = (organizationId: number | null) => {
  if (organizationId === null) {
    return null
  }
  try {
    const value = Number(localStorage.getItem(storageKey(organizationId)))
    return Number.isInteger(value) && value > 0 ? value : null
  } catch {
    return null
  }
}

/**
 * The department the person works in with Alvy, among theirs in the active organization: the one picked last
 * (remembered per organization, in this browser), else their first. `null` when they're in none.
 */
export const useAlvyDepartment = () => {
  const { memberships, activeOrganizationId } = useSession()
  const departments = (memberships.find((membership) => membership.organizationId === activeOrganizationId)?.departmentUsers ?? [])
    .map(({ department }) => ({ id: department.id, name: department.name }))
  const [picked, setPicked] = useState<{ organizationId: number | null, id: number | null }>(() => ({ organizationId: activeOrganizationId, id: storedId(activeOrganizationId) }))
  // on another organization, its own remembered one
  const pickedId = picked.organizationId === activeOrganizationId ? picked.id : storedId(activeOrganizationId)
  const department = departments.find(({ id }) => id === pickedId) ?? departments[0] ?? null

  const select = (id: number) => {
    setPicked({ organizationId: activeOrganizationId, id })
    if (activeOrganizationId !== null) {
      try {
        localStorage.setItem(storageKey(activeOrganizationId), String(id))
      } catch {
        // remembered for this page only
      }
    }
  }

  return { departments, department, select }
}
