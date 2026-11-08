import type { OrganizationMembership } from "@/app/_types/session"
import type { KnowledgeSpace, KnowledgeSpaceRef } from "./types"

/** URL value of the organization space's `space` query param. */
export const ORGANIZATION_SPACE_PARAM = "organization"

const PROJECT_SPACE_PREFIX = "project-"

/** Where a row lives, from the API (`projectId` is missing on assistant answers saved before project spaces). */
type SpaceOf = { departmentId: number | null, projectId?: number | null }

export const toSpaceRef = ({ departmentId, projectId }: SpaceOf): KnowledgeSpaceRef => ({ departmentId, projectId: projectId ?? null })

/** The `space` query param of a space: `organization`, a department id, or `project-<id>`. Also its key. */
export const toSpaceParam = (space: SpaceOf): string => {
  const { departmentId, projectId } = toSpaceRef(space)
  if (projectId !== null) {
    return `${PROJECT_SPACE_PREFIX}${projectId}`
  }
  return departmentId === null ? ORGANIZATION_SPACE_PARAM : String(departmentId)
}

/** The space a `space` query param points to, `undefined` when the param is missing or malformed. */
export const fromSpaceParam = (param: string | null): KnowledgeSpaceRef | undefined => {
  if (param === ORGANIZATION_SPACE_PARAM) {
    return { departmentId: null, projectId: null }
  }
  const project = param?.startsWith(PROJECT_SPACE_PREFIX) ? Number(param.slice(PROJECT_SPACE_PREFIX.length)) : null
  if (project !== null) {
    return Number.isInteger(project) && project > 0 ? { departmentId: null, projectId: project } : undefined
  }
  const departmentId = Number(param)
  return param && Number.isInteger(departmentId) ? { departmentId, projectId: null } : undefined
}

/** Whether two rows or spaces are in the same space. */
export const sameSpace = (a: SpaceOf, b: SpaceOf) => toSpaceParam(a) === toSpaceParam(b)

/** The kind of a space, for its icon and how its audience is worded. */
export const spaceKind = (space: SpaceOf): "organization" | "department" | "project" => {
  const { departmentId, projectId } = toSpaceRef(space)
  if (projectId !== null) {
    return "project"
  }
  return departmentId === null ? "organization" : "department"
}

/**
 * A link to an article in the knowledge base page: its folder, with the
 * article open in the drawer (the explorer's `article` query param).
 */
export const knowledgeArticleHref = (article: SpaceOf & { id: number, folderId: number | null }) => {
  const params = new URLSearchParams({ space: toSpaceParam(article), article: String(article.id) })
  if (article.folderId !== null) {
    params.set("folder", String(article.folderId))
  }
  return `/dashboard/knowledge-base?${params}`
}

/**
 * Where a knowledge item opens: an article in the drawer, a website at its URL,
 * a document in its folder of the knowledge base (it downloads from there).
 */
export const knowledgeItemHref = (item: SpaceOf & { id: number, type: "ARTICLE" | "DOCUMENT" | "WEBSITE", folderId: number | null, url: string | null }) => {
  if (item.type === "ARTICLE") {
    return knowledgeArticleHref(item)
  }
  if (item.type === "WEBSITE" && item.url) {
    return item.url
  }
  const params = new URLSearchParams({ space: toSpaceParam(item) })
  if (item.folderId !== null) {
    params.set("folder", String(item.folderId))
  }
  return `/dashboard/knowledge-base?${params}`
}

/** Organization admins write the organization's and every department's
 * space; department admins their own department's. A project's space is
 * written by whoever reads it, until the project is archived. */
export const canWriteSpace = (
  space: KnowledgeSpace,
  membership: OrganizationMembership | undefined,
): boolean => {
  if (!membership) {
    return false
  }
  if (space.projectId !== null) {
    return space.writable === true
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
