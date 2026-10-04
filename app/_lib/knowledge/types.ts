import type { KnowledgeArticleSchema, KnowledgeFolderSchema, KnowledgeItemSchema } from "@/sdk/api"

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
