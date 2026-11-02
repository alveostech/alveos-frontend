import type {
  KnowledgeArticleSchema,
  KnowledgeFolderSchema,
  KnowledgeItemSchema,
  KnowledgeItemSearchResultSchema,
} from "@/sdk/api"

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
