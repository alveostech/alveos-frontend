/**
 * Knowledge base model. Every folder and item lives in exactly one space:
 * the organization's (`departmentId: null`, readable by every member) or a
 * department's (readable by its members and by organization admins). Where
 * something lives decides who can see it — there is no per-item flag.
 */

export type KnowledgeSpace = {
  /** `null` for the organization space. */
  departmentId: number | null
  name: string
}

type SpaceLocation = {
  organizationId: number
  departmentId: number | null
}

export type KnowledgeFolder = SpaceLocation & {
  id: string
  /** `null` for a folder at the root of its space. */
  parentId: string | null
  name: string
  updatedAt: string
}

type ItemBase = SpaceLocation & {
  id: string
  /** `null` for an item at the root of its space. */
  folderId: string | null
  title: string
  author: string
  updatedAt: string
}

export type ArticleItem = ItemBase & {
  type: "article"
  /** Markdown source. */
  content: string
}

export type DocumentItem = ItemBase & {
  type: "document"
  /** File size in bytes. */
  size: number
}

export type WebsiteItem = ItemBase & {
  type: "website"
  url: string
}

export type KnowledgeItem = ArticleItem | DocumentItem | WebsiteItem

export type KnowledgeItemType = KnowledgeItem["type"]
