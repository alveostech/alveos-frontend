import client from "@/sdk/client"
import type { DocumentItem, KnowledgeSpace, KnowledgeSpaceRef, OpenedArticle } from "./types"

/*
 * Knowledge base calls to the API. Every call throws a `KnowledgeRequestError`
 * on a non-200 response, so callers handle failures in one `.catch`.
 */

export class KnowledgeRequestError extends Error {
  status: number

  constructor(status: number) {
    super(`Knowledge request failed with status ${status}`)
    this.status = status
  }
}

/** Where an article drafted from an issue goes. */
export type ArticleDraftSpace = "DEPARTMENT" | "PROJECT"

const expectOk = <T>({ status, data }: { status: number, data: T }): T => {
  if (status !== 200) {
    throw new KnowledgeRequestError(status)
  }
  return data
}

/** The `handler` targeting a space: exactly one of the three ids, as the API requires. */
export const spaceHandler = (organizationId: number, space: KnowledgeSpaceRef) => {
  if (space.projectId !== null) {
    return { targetProjectId: space.projectId }
  }
  return space.departmentId === null
    ? { targetOrganizationId: organizationId }
    : { targetDepartmentId: space.departmentId }
}

// --- Documents: accepted files ------------------------------------------------

type DocumentMimeType = Parameters<typeof client.knowledge.createKnowledgeDocument>[0]["mimeType"]

const MIME_TYPES_BY_EXTENSION: Record<string, DocumentMimeType> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
  md: "text/markdown",
  markdown: "text/markdown",
}

const DOCUMENT_MIME_TYPES = new Set<string>(Object.values(MIME_TYPES_BY_EXTENSION))

/** For the file input's `accept`. */
export const DOCUMENT_ACCEPT = Object.keys(MIME_TYPES_BY_EXTENSION).map((extension) => `.${extension}`).join(",")

export const MAX_DOCUMENT_SIZE = 25 * 1024 * 1024

/** The file's type as the API accepts it, `null` if unsupported. Browsers often
 * report no type (or a non-standard one) for Markdown: fall back on the extension. */
export const documentMimeType = (file: File): DocumentMimeType | null => {
  if (DOCUMENT_MIME_TYPES.has(file.type)) {
    return file.type as DocumentMimeType
  }
  const extension = file.name.split(".").pop()?.toLowerCase() ?? ""
  return MIME_TYPES_BY_EXTENSION[extension] ?? null
}

// --- Calls --------------------------------------------------------------------

export const knowledgeApi = {
  createFolder: async(organizationId: number, space: KnowledgeSpace, parentId: number | null, name: string) =>
    expectOk(await client.knowledge.createKnowledgeFolder({ handler: spaceHandler(organizationId, space), parentId, name })),

  renameFolder: async(organizationId: number, space: KnowledgeSpace, folderId: number, name: string) =>
    expectOk(await client.knowledge.renameKnowledgeFolder({ handler: spaceHandler(organizationId, space), folderId, name })),

  deleteFolder: async(organizationId: number, space: KnowledgeSpace, folderId: number) =>
    expectOk(await client.knowledge.deleteKnowledgeFolder({ handler: spaceHandler(organizationId, space), folderId })),

  countFolderContents: async(organizationId: number, space: KnowledgeSpace, folderId: number) =>
    expectOk(await client.knowledge.countKnowledgeFolderContents({ handler: spaceHandler(organizationId, space), folderId })),

  deleteItem: async(organizationId: number, space: KnowledgeSpace, itemId: number) =>
    expectOk(await client.knowledge.deleteKnowledgeItem({ handler: spaceHandler(organizationId, space), itemId })),

  /** Into another folder of the item's own space (`null`: its root). */
  moveItem: async(organizationId: number, space: KnowledgeSpaceRef, itemId: number, folderId: number | null) =>
    expectOk(await client.knowledge.moveKnowledgeItem({ handler: spaceHandler(organizationId, space), itemId, folderId })),

  /** Under another folder of its own space (`null`: its root), with everything inside it. */
  moveFolder: async(organizationId: number, space: KnowledgeSpaceRef, folderId: number, parentId: number | null) =>
    expectOk(await client.knowledge.moveKnowledgeFolder({ handler: spaceHandler(organizationId, space), folderId, parentId })),

  renameItem: async(organizationId: number, space: KnowledgeSpaceRef, itemId: number, title: string) =>
    expectOk(await client.knowledge.renameKnowledgeItem({ handler: spaceHandler(organizationId, space), itemId, title })),

  updateWebsite: async(organizationId: number, space: KnowledgeSpaceRef, itemId: number, values: { title: string, url: string }) =>
    expectOk(await client.knowledge.updateKnowledgeWebsite({ handler: spaceHandler(organizationId, space), itemId, ...values })),

  /** Queues an article or document for search indexing again (e.g. after it failed). */
  reindexItem: async(organizationId: number, space: KnowledgeSpace, itemId: number) =>
    expectOk(await client.knowledge.reindexKnowledgeItem({ handler: spaceHandler(organizationId, space), itemId })),

  /** Creates the document, PUTs the file to its presigned URL, then confirms the upload. */
  uploadDocument: async(
    organizationId: number,
    space: KnowledgeSpace,
    folderId: number | null,
    file: File,
    mimeType: DocumentMimeType,
  ): Promise<DocumentItem> => {
    const handler = spaceHandler(organizationId, space)
    const { item, uploadUrl } = expectOk(await client.knowledge.createKnowledgeDocument({
      handler,
      folderId,
      title: file.name,
      mimeType,
      size: file.size,
    }))

    // the URL is signed with this exact Content-Type
    const upload = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": mimeType }, body: file })
    if (!upload.ok) {
      throw new KnowledgeRequestError(upload.status)
    }

    const confirmed = expectOk(await client.knowledge.confirmKnowledgeDocumentUpload({ handler, itemId: item.id }))
    return confirmed as DocumentItem
  },

  documentDownloadUrl: async(organizationId: number, space: KnowledgeSpaceRef, itemId: number) =>
    expectOk(await client.knowledge.getKnowledgeDocumentDownloadUrl({ handler: spaceHandler(organizationId, space), itemId })).url,

  createArticle: async(
    organizationId: number,
    space: KnowledgeSpace,
    folderId: number | null,
    values: { title: string, content: string, isDraft: boolean },
  ): Promise<OpenedArticle> =>
    expectOk(await client.knowledge.createKnowledgeArticle({ handler: spaceHandler(organizationId, space), folderId, ...values })),

  getArticle: async(organizationId: number, space: KnowledgeSpaceRef, itemId: number): Promise<OpenedArticle> =>
    expectOk(await client.knowledge.getKnowledgeArticle({ handler: spaceHandler(organizationId, space), itemId })),

  updateArticle: async(
    organizationId: number,
    space: KnowledgeSpace,
    itemId: number,
    values: { title: string, content: string, isDraft: boolean },
  ): Promise<OpenedArticle> =>
    expectOk(await client.knowledge.updateKnowledgeArticle({ handler: spaceHandler(organizationId, space), itemId, ...values })),

  /** A draft article written from an issue, in its department's space; the existing one if the issue already has one. */
  /** In the issue's department space, or its project's (`PROJECT`): the user picks among those they write. */
  draftArticleFromIssue: async(issueId: number, space: ArticleDraftSpace = "DEPARTMENT") =>
    expectOk(await client.issues.createIssueArticleDraft({ handler: { targetIssueId: issueId }, issueId, space })).article,

  createWebsite: async(
    organizationId: number,
    space: KnowledgeSpace,
    folderId: number | null,
    values: { title: string, url: string },
  ) =>
    expectOk(await client.knowledge.createKnowledgeWebsite({ handler: spaceHandler(organizationId, space), folderId, ...values })),
}
