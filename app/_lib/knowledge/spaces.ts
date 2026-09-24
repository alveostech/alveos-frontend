import type { OrganizationMembership } from "@/app/_types/session"
import type { KnowledgeSpace } from "./types"

/** URL value of the organization space's `space` query param. */
export const ORGANIZATION_SPACE_PARAM = "organization"

export const toSpaceParam = (departmentId: number | null): string =>
  departmentId === null ? ORGANIZATION_SPACE_PARAM : String(departmentId)

/** The department id a `space` query param points to, `null` for the
 * organization space, `undefined` when the param is missing or malformed. */
export const fromSpaceParam = (
  param: string | null,
): number | null | undefined => {
  if (param === ORGANIZATION_SPACE_PARAM) {
    return null
  }
  const departmentId = Number(param)
  return param && Number.isInteger(departmentId) ? departmentId : undefined
}

/** Organization admins write everywhere; department admins write to their
 * own department's space only. */
export const canWriteSpace = (
  space: KnowledgeSpace,
  membership: OrganizationMembership | undefined,
): boolean => {
  if (!membership) {
    return false
  }
  if (membership.role === "ADMIN") {
    return true
  }
  return (
    space.departmentId !== null &&
    membership.departmentUsers.some(
      (departmentUser) =>
        departmentUser.departmentId === space.departmentId &&
        departmentUser.role === "ADMIN",
    )
  )
}
