import type {
  KnowledgeArticleSchema,
  KnowledgeFolderSchema,
  KnowledgeItemSchema,
  KnowledgeItemSearchResultSchema,
} from "@/sdk/api"

/**
 * Knowledge base model. Every folder and item lives in exactly one space:
 * the organization's (both ids `null`, readable by every member), a
 * department's (readable by its members and by organization admins) or a
 * project's (readable by its members and supervision). Where something lives
 * decides who can see it — there is no per-item flag.
 */

/** Which space: at most one of the two is set, neither is the organization's. */
export type KnowledgeSpaceRef = {
  departmentId: number | null
  projectId: number | null
}

export type KnowledgeSpace = KnowledgeSpaceRef & {
  name: string
  /**
   * Project spaces only: whether it can be written, i.e. the project isn't
   * archived (whoever reads a project's space writes it). Organization and
   * department spaces go by the user's role instead.
   */
  writable?: boolean
}

export type KnowledgeFolder = KnowledgeFolderSchema

// Items as listed: an article's content is only loaded when it's opened (`OpenedArticle`).
// The API checks guarantee each type's own fields, which the SDK types leave nullable.
export type ArticleItem = KnowledgeItemSchema & { type: "ARTICLE" }

export type DocumentItem = KnowledgeItemSchema & { type: "DOCUMENT" }

export type WebsiteItem = KnowledgeItemSchema & { type: "WEBSITE", url: string }

export type KnowledgeItem = ArticleItem | DocumentItem | WebsiteItem

export type KnowledgeItemType = KnowledgeItem["type"]

/** An article with its Markdown source. */
export type OpenedArticle = KnowledgeArticleSchema

/** A passage of an item that matched a search, under its heading path (e.g. "Travel policy › Meals"). */
export type KnowledgeSnippet = KnowledgeItemSearchResultSchema["snippets"][number]

/**
 * Articles and documents are indexed for search in the background: `indexStatus` says where that is.
 * Websites aren't indexed yet, so their status means nothing and isn't shown.
 */
export const isIndexable = (item: KnowledgeItem) => item.type === "ARTICLE" || item.type === "DOCUMENT"
