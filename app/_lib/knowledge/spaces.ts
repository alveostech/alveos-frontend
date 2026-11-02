import type { OrganizationMembership } from "@/app/_types/session"
import type { KnowledgeSpace } from "./types"

/** URL value of the organization space's `space` query param. */
export const ORGANIZATION_SPACE_PARAM = "organization"

export const toSpaceParam = (departmentId: number | null): string =>
  departmentId === null ? ORGANIZATION_SPACE_PARAM : String(departmentId)

/**
 * A link to an article in the knowledge base page: its folder, with the
 * article open in the drawer (the explorer's `article` query param).
 */
export const knowledgeArticleHref = (article: { id: number, departmentId: number | null, folderId: number | null }) => {
  const params = new URLSearchParams({ space: toSpaceParam(article.departmentId), article: String(article.id) })
  if (article.folderId !== null) {
    params.set("folder", String(article.folderId))
  }
  return `/dashboard/knowledge-base?${params}`
}

/**
 * Where a knowledge item opens: an article in the drawer, a website at its URL,
 * a document in its folder of the knowledge base (it downloads from there).
 */
export const knowledgeItemHref = (item: { id: number, type: "ARTICLE" | "DOCUMENT" | "WEBSITE", departmentId: number | null, folderId: number | null, url: string | null }) => {
  if (item.type === "ARTICLE") {
    return knowledgeArticleHref(item)
  }
  if (item.type === "WEBSITE" && item.url) {
    return item.url
  }
  const params = new URLSearchParams({ space: toSpaceParam(item.departmentId) })
  if (item.folderId !== null) {
    params.set("folder", String(item.folderId))
  }
  return `/dashboard/knowledge-base?${params}`
}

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
