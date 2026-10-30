import { useOrganizationDepartments, type DepartmentOption } from "@/app/_hooks/use-organization-departments"
import { useSession } from "@/app/_providers/session-provider"

export type MyDepartment = {
  id: number
  name: string
  /** ISO date-time the department was created. */
  createdAt: string
  role: "ADMIN" | "MEMBER"
}

/** The departments of the active organization the user belongs to, with their role there, by name. */
export const useMyDepartments = (): MyDepartment[] => {
  const { memberships, activeOrganizationId } = useSession()
  const activeMembership = memberships.find((m) => m.organizationId === activeOrganizationId)

  return (activeMembership?.departmentUsers ?? [])
    .map(({ role, department }) => ({
      id: department.id,
      name: department.name,
      createdAt: department.creationTimestamp,
      role,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * The departments the user can see: every one of the organization for its admins
 * (loaded, `null` meanwhile), else those the user belongs to.
 */
export const useAccessibleDepartments = (): DepartmentOption[] | null => {
  const { memberships, activeOrganizationId } = useSession()
  const myDepartments = useMyDepartments()
  const isOrganizationAdmin =
    memberships.find((m) => m.organizationId === activeOrganizationId)?.role === "ADMIN"
  const { departments } = useOrganizationDepartments(isOrganizationAdmin, activeOrganizationId ?? 0)

  if (isOrganizationAdmin) {
    return departments
  }
  return myDepartments.map(({ id, name }) => ({ id, name }))
}

/**
 * The departments whose page the user can open: every one of the organization for its
 * admins (loaded, `null` meanwhile), else those the user administers.
 */
export const useOpenableDepartments = (): DepartmentOption[] | null => {
  const { memberships, activeOrganizationId } = useSession()
  const myDepartments = useMyDepartments()
  const isOrganizationAdmin =
    memberships.find((m) => m.organizationId === activeOrganizationId)?.role === "ADMIN"
  const { departments } = useOrganizationDepartments(isOrganizationAdmin, activeOrganizationId ?? 0)

  if (isOrganizationAdmin) {
    return departments
  }
  return myDepartments
    .filter((department) => department.role === "ADMIN")
    .map(({ id, name }) => ({ id, name }))
}
