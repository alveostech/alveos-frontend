"use client"

import { useEffect, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import {
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Globe,
  NotebookPen,
  Plus,
  Search,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs"
import { Breadcrumb } from "@/app/_components/breadcrumb/Breadcrumb"
import { Chip } from "@/app/_components/chip/Chip"
import { FileDropOverlay } from "@/app/_components/file-drop-overlay/FileDropOverlay"
import { Input } from "@/app/_components/input/Input"
import { Menu } from "@/app/_components/menu/Menu"
import { LoadError } from "@/app/_components/load-error/LoadError"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { useToast } from "@/app/_components/toast/Toast"
import { TreeView, type TreeNode } from "@/app/_components/tree-view/TreeView"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useTableQueryState } from "@/app/_hooks/use-table-query-state"
import { descendantFolderIds, folderPath } from "@/app/_lib/knowledge/folders"
import { KnowledgeRequestError, checkDocument, knowledgeApi, type CheckedDocument } from "@/app/_lib/knowledge/knowledge-api"
import {
  canWriteSpace,
  fromSpaceParam,
  sameSpace,
  spaceKind,
  toSpaceParam,
} from "@/app/_lib/knowledge/spaces"
import type {
  ArticleItem,
  KnowledgeFolder,
  KnowledgeItem,
  KnowledgeSpace,
  KnowledgeSpaceRef,
  OpenedArticle,
  WebsiteItem,
} from "@/app/_lib/knowledge/types"
import { useKnowledgeFolders } from "@/app/_lib/knowledge/use-knowledge-folders"
import { useKnowledgeItems, type KnowledgeItemsSorter } from "@/app/_lib/knowledge/use-knowledge-items"
import { useKnowledgeSearch } from "@/app/_lib/knowledge/use-knowledge-search"
import type { OrganizationMembership } from "@/app/_types/session"
import { ArticleDrawer } from "./ArticleDrawer"
import { DeleteModal, type DeleteTarget } from "./DeleteModal"
import { DocumentModal } from "./DocumentModal"
import { ExplorerTable, type ExplorerRow } from "./ExplorerTable"
import { FolderModal } from "./FolderModal"
import { SpaceIcon, SpaceVisibility, spaceIcon } from "./SpaceVisibility"
import { MoveModal } from "./MoveModal"
import { RenameItemModal } from "./RenameItemModal"
import { WebsiteModal } from "./WebsiteModal"

type KnowledgeExplorerProps = {
  organizationId: number
  /** The spaces to browse; the first one opens by default. */
  spaces: KnowledgeSpace[]
  membership: OrganizationMembership | undefined
  /** Rendered under the space tree, e.g. a link to another section. */
  treeFooter?: ReactNode
  /** From md up, grows to the height it's given (a `fillViewport` page's content) instead of a viewport estimate. */
  fill?: boolean
}

/** Where a dialog acts: the space, and the folder new content goes into. */
type DialogLocation = { space: KnowledgeSpace, folderId: number | null }

type DialogState =
  | { kind: "none" }
  | ({ kind: "folder", folder: KnowledgeFolder | null } & DialogLocation)
  | ({ kind: "article", item: ArticleItem | null } & DialogLocation)
  | ({ kind: "document" } & DialogLocation)
  | ({ kind: "website", item: WebsiteItem | null } & DialogLocation)
  | ({ kind: "move", row: ExplorerRow } & DialogLocation)
  | ({ kind: "rename", item: KnowledgeItem } & DialogLocation)
  | ({ kind: "delete", row: ExplorerRow, target: DeleteTarget } & DialogLocation)

const SPACE_NODE_PREFIX = "space:"
const FOLDER_NODE_PREFIX = "folder:"

const byName = (a: string, b: string) => a.localeCompare(b)

/**
 * File-system style browser for knowledge spaces: a tree of spaces and their
 * folders, the selected folder's content, and search across every space the
 * user reads. Visibility follows location, so the selected space's audience
 * is always spelled out above the content and in every create dialog.
 */
export const KnowledgeExplorer = ({
  organizationId,
  spaces,
  membership,
  treeFooter,
  fill = false,
}: KnowledgeExplorerProps) => {
  const t = useTranslations("knowledgeExplorer")
  const pathname = usePathname()
  const [query, setQuery] = useQueryStates(
    // article: opened in the drawer, for links from elsewhere (e.g. an issue's related knowledge)
    { space: parseAsString, folder: parseAsInteger, q: parseAsString, article: parseAsInteger },
    { history: "push" },
  )
  const [{ page, sorter }, setTableQuery] = useTableQueryState()
  const itemsSorter = (sorter ?? undefined) as KnowledgeItemsSorter
  const searchQuery = (query.q ?? "").trim()

  const [dialog, setDialog] = useState<DialogState>({ kind: "none" })
  // Kept apart from `dialog`, so a closing dialog keeps its content during
  // its exit animation.
  const [dialogOpen, setDialogOpen] = useState(false)
  // The drawer's article is kept apart too: deleting from the drawer swaps
  // `dialog` to the delete confirmation while the drawer is still sliding out.
  const [drawerItem, setDrawerItem] = useState<ArticleItem | null>(null)
  // Its content, loaded on opening; a late answer for another article is ignored.
  const [openedArticle, setOpenedArticle] = useState<OpenedArticle | null>(null)
  const [articleLoadErrorId, setArticleLoadErrorId] = useState<number | null>(null)
  const [announcement, setAnnouncement] = useState("")
  // In-flight state and failure of the open dialog's action.
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<"nameTaken" | "failed" | null>(null)
  const [downloadError, setDownloadError] = useState(false)
  const { show: showToast } = useToast()

  const requestedSpace = fromSpaceParam(query.space)
  const space =
    (requestedSpace && spaces.find((candidate) => sameSpace(candidate, requestedSpace))) ||
    spaces[0]

  const { folders, error: foldersError, reload: reloadFolders } = useKnowledgeFolders(organizationId, spaces)
  const readableFolders = folders ?? []

  const spaceFolders = space
    ? readableFolders.filter((folder) => sameSpace(folder, space))
    : []
  const currentFolder =
    spaceFolders.find((folder) => folder.id === query.folder) ?? null
  const currentFolderId = currentFolder?.id ?? null

  const itemsQuery = useKnowledgeItems({
    organizationId,
    space,
    folderId: currentFolderId,
    page,
    sorter: itemsSorter,
    // wait for the tree: an unknown `folder` param falls back to the root once folders are in
    enabled: !searchQuery && folders !== null,
  })
  const searchResults = useKnowledgeSearch({ organizationId, query: searchQuery, page, sorter: itemsSorter })

  const loading = searchQuery ? searchResults.loading : itemsQuery.loading
  const showLoading = useDelayedFlag(loading, 1000)

  // A link with `article` opens it in the drawer, in the space of the link
  const linkedArticleId = query.article
  const linkedSpaceParam = space ? toSpaceParam(space) : undefined
  useEffect(() => {
    if (linkedArticleId === null) {
      return
    }
    let cancelled = false
    const linkedSpace = spaces.find((candidate) => toSpaceParam(candidate) === linkedSpaceParam)
    if (!linkedSpace) {
      return
    }
    void knowledgeApi
      .getArticle(organizationId, linkedSpace, linkedArticleId)
      .then((article) => {
        if (cancelled) {
          return
        }
        setDrawerItem(article as ArticleItem)
        setOpenedArticle(article)
        setArticleLoadErrorId(null)
        setDialog({ kind: "article", item: article as ArticleItem, space: linkedSpace, folderId: article.folderId })
        setDialogOpen(true)
      })
      // gone, or not readable: the folder stays, without the drawer
      .catch(() => {
        if (!cancelled) {
          void setQuery({ article: null })
        }
      })
    return () => {
      cancelled = true
    }
  }, [linkedArticleId, linkedSpaceParam, organizationId, spaces, setQuery])

  if (!space) {
    return null
  }

  const spaceOf = (entry: KnowledgeSpaceRef) =>
    spaces.find((candidate) => sameSpace(candidate, entry))

  const writable = canWriteSpace(space, membership)

  const open = (next: DialogState) => {
    if (next.kind === "article") {
      setDrawerItem(next.item)
      setOpenedArticle(null)
      setArticleLoadErrorId(null)
    }
    setBusy(false)
    setActionError(null)
    setDialog(next)
    setDialogOpen(true)
  }
  const closeDialog = () => {
    setDialogOpen(false)
    // a linked article was open: closing it leaves the link
    if (query.article !== null) {
      void setQuery({ article: null })
    }
  }
  const here: DialogLocation = { space, folderId: currentFolderId }


  const navigate = (target: KnowledgeSpaceRef, folderId: number | null) => {
    setQuery({ space: toSpaceParam(target), folder: folderId, q: null })
    setTableQuery({ page: null, sorter: null })
  }

  const hrefFor = (target: KnowledgeSpaceRef, folderId: number | null) => {
    const params = new URLSearchParams({ space: toSpaceParam(target) })
    if (folderId !== null) {
      params.set("folder", String(folderId))
    }
    return `${pathname}?${params}`
  }

  // --- Tree -----------------------------------------------------------------

  const folderNodes = (target: KnowledgeSpace, parentId: number | null): TreeNode[] =>
    readableFolders
      .filter((folder) => sameSpace(folder, target) && folder.parentId === parentId)
      .sort((a, b) => byName(a.name, b.name))
      .map((folder) => ({
        id: `${FOLDER_NODE_PREFIX}${folder.id}`,
        label: folder.name,
        icon: Folder,
        children: folderNodes(target, folder.id),
      }))

  const spaceNode = (target: KnowledgeSpace): TreeNode => ({
    id: `${SPACE_NODE_PREFIX}${toSpaceParam(target)}`,
    label: target.name,
    icon: spaceIcon(target),
    children: folderNodes(target, null),
  })

  const selectedNodeId = currentFolder
    ? `${FOLDER_NODE_PREFIX}${currentFolder.id}`
    : `${SPACE_NODE_PREFIX}${toSpaceParam(space)}`

  const handleTreeSelect = (nodeId: string) => {
    if (nodeId.startsWith(SPACE_NODE_PREFIX)) {
      const target = fromSpaceParam(nodeId.slice(SPACE_NODE_PREFIX.length))
      if (target) {
        navigate(target, null)
      }
      return
    }
    const folder = readableFolders.find(
      (candidate) => `${FOLDER_NODE_PREFIX}${candidate.id}` === nodeId,
    )
    if (folder) {
      navigate(folder, folder.id)
    }
  }

  const organizationSpace = spaces.find((candidate) => spaceKind(candidate) === "organization")
  const departmentSpaces = spaces.filter((candidate) => spaceKind(candidate) === "department")
  const projectSpaces = spaces.filter((candidate) => spaceKind(candidate) === "project")

  // --- Content --------------------------------------------------------------

  // Folders aren't paginated: they lead the first page, the items follow,
  // one page at a time.
  const folderRows: ExplorerRow[] = (
    searchQuery
      ? searchResults.folders.filter(spaceOf)
      : spaceFolders
          .filter((folder) => folder.parentId === currentFolderId)
          .sort((a, b) => byName(a.name, b.name))
  ).map((folder) => ({ kind: "folder" as const, folder }))
  const leadingRows = page === 1 ? folderRows : []

  const pagination = searchQuery ? searchResults.pagination : itemsQuery.pagination
  const itemRows: ExplorerRow[] = searchQuery
    ? searchResults.results.map(({ item, snippets }) => ({ kind: "item" as const, item, snippets }))
    : itemsQuery.items.map((item) => ({ kind: "item" as const, item }))
  const rows: ExplorerRow[] = [...leadingRows, ...itemRows]
  const loadError = foldersError || (searchQuery ? searchResults.error : itemsQuery.error)
  const firstLoad = folders === null || (loading && pagination === null)

  const rowSpace = (row: ExplorerRow) =>
    spaceOf(row.kind === "folder" ? row.folder : row.item)

  const rowLocation = (row: ExplorerRow) => {
    const rowSpaceValue = rowSpace(row)
    if (!rowSpaceValue) {
      return null
    }
    const parentId = row.kind === "folder" ? row.folder.parentId : row.item.folderId
    const segments = [
      rowSpaceValue.name,
      ...folderPath(readableFolders, parentId).map((folder) => folder.name),
    ]
    return (
      <span className="flex min-w-0 items-center gap-1.5">
        <SpaceIcon space={rowSpaceValue} className="size-3.5 shrink-0" />
        <span className="truncate">{segments.join(" / ")}</span>
      </span>
    )
  }

  const openRow = (row: ExplorerRow) => {
    if (row.kind === "folder") {
      navigate(row.folder, row.folder.id)
      return
    }
    const { item } = row
    if (item.type === "WEBSITE") {
      window.open(item.url, "_blank", "noopener,noreferrer")
      return
    }
    if (item.type === "DOCUMENT") {
      setDownloadError(false)
      // the URL answers with `Content-Disposition: attachment`: the page stays
      void knowledgeApi
        .documentDownloadUrl(organizationId, item, item.id)
        .then((url) => window.location.assign(url))
        .catch(() => setDownloadError(true))
      return
    }
    const target = spaceOf(item)
    if (!target) {
      return
    }
    open({ kind: "article", item, space: target, folderId: item.folderId })
    void knowledgeApi
      .getArticle(organizationId, target, item.id)
      .then(setOpenedArticle)
      .catch(() => setArticleLoadErrorId(item.id))
  }

  const requestDelete = (row: ExplorerRow) => {
    const target = rowSpace(row)
    if (!target) {
      return
    }
    if (row.kind === "item") {
      open({
        kind: "delete",
        row,
        target: { name: row.item.title },
        space: target,
        folderId: row.item.folderId,
      })
      return
    }

    const { folder } = row
    open({
      kind: "delete",
      row,
      target: { name: folder.name, contents: "loading" },
      space: target,
      folderId: folder.parentId,
    })

    const showContents = (contents: DeleteTarget["contents"]) =>
      setDialog((current) =>
        current.kind === "delete" && current.row.kind === "folder" && current.row.folder.id === folder.id
          ? { ...current, target: { ...current.target, contents } }
          : current,
      )
    void knowledgeApi
      .countFolderContents(organizationId, target, folder.id)
      .then(showContents)
      .catch(() => showContents("unknown"))
  }

  // Runs the open dialog's action: busy while in flight, closes on success.
  const runAction = (action: () => Promise<string>) => {
    setBusy(true)
    setActionError(null)
    void action()
      .then((message) => {
        setAnnouncement(message)
        closeDialog()
      })
      .catch((error: unknown) => {
        setActionError(error instanceof KnowledgeRequestError && error.status === 409 ? "nameTaken" : "failed")
      })
      .finally(() => setBusy(false))
  }

  const confirmDelete = () => {
    if (dialog.kind !== "delete") {
      return
    }
    const { row, target, space: rowSpaceValue } = dialog
    runAction(async() => {
      if (row.kind === "folder") {
        const folderIds = descendantFolderIds(readableFolders, row.folder.id)
        await knowledgeApi.deleteFolder(organizationId, rowSpaceValue, row.folder.id)
        reloadFolders()
        itemsQuery.reload()
        // Deleting the folder on screen, or one of its ancestors, leaves
        // nothing to show: go up to where the deleted folder was.
        if (currentFolderId !== null && folderIds.has(currentFolderId)) {
          navigate(row.folder, row.folder.parentId)
        }
      } else {
        await knowledgeApi.deleteItem(organizationId, rowSpaceValue, row.item.id)
        itemsQuery.reload()
      }
      return t("announcement.deleted", { name: target.name })
    })
  }

  const requestMove = (row: ExplorerRow) => {
    const target = rowSpace(row)
    if (target) {
      open({ kind: "move", row, space: target, folderId: row.kind === "folder" ? row.folder.parentId : row.item.folderId })
    }
  }

  // documents are renamed, websites edited (title and URL)
  const editItem = (item: KnowledgeItem) => {
    const target = spaceOf(item)
    if (!target) {
      return
    }
    if (item.type === "WEBSITE") {
      open({ kind: "website", item, space: target, folderId: item.folderId })
    } else {
      open({ kind: "rename", item, space: target, folderId: item.folderId })
    }
  }

  // No dialog: the row's status chip shows the item queued again
  const reindexItem = (item: KnowledgeItem) => {
    const itemSpace = spaceOf(item)
    if (!itemSpace) {
      return
    }
    void knowledgeApi
      .reindexItem(organizationId, itemSpace, item.id)
      .then(() => {
        setAnnouncement(t("announcement.reindexing", { name: item.title }))
        itemsQuery.reload()
      })
      .catch(() => setAnnouncement(t("announcement.reindexFailed", { name: item.title })))
  }

  // No dialog: the row's draft chip shows it being written
  const generateDraft = (item: KnowledgeItem) => {
    const itemSpace = spaceOf(item)
    if (!itemSpace) {
      return
    }
    void knowledgeApi
      .generateDocumentDraft(organizationId, itemSpace, item.id)
      .then(() => {
        setAnnouncement(t("announcement.drafting", { name: item.title }))
        itemsQuery.reload()
      })
      .catch(() => showToast(t("announcement.draftFailed", { name: item.title })))
  }

  // Files dropped on the page: each one a document of the folder on screen, with an article drafted from it
  const dropFiles = async(files: File[]) => {
    const target = { space, folderId: currentFolderId }
    if (files.length === 0) {
      return
    }
    showToast(t("drop.uploading", { count: files.length }))
    const checked = await Promise.all(files.map(checkDocument))
    const accepted = checked.filter((document): document is CheckedDocument => !("refusal" in document))
    const uploads = await Promise.allSettled(accepted.map((document) =>
      knowledgeApi.uploadDocument(organizationId, target.space, target.folderId, document, true)))
    const uploaded = uploads.filter(({ status }) => status === "fulfilled").length
    itemsQuery.reload()
    showToast(uploaded === files.length
      ? t("drop.drafting", { count: uploaded })
      : t("drop.someRefused", { count: files.length - uploaded, total: files.length }))
  }

  const newMenuItems = [
    {
      id: "folder",
      label: t("newItems.folder"),
      icon: FolderPlus,
      onSelect: () => open({ kind: "folder", folder: null, ...here }),
    },
    {
      id: "article",
      label: t("newItems.article"),
      icon: NotebookPen,
      onSelect: () => open({ kind: "article", item: null, ...here }),
    },
    {
      id: "document",
      label: t("newItems.document"),
      icon: FileText,
      onSelect: () => open({ kind: "document", ...here }),
    },
    {
      id: "website",
      label: t("newItems.website"),
      icon: Globe,
      onSelect: () => open({ kind: "website", item: null, ...here }),
    },
  ]

  const breadcrumbItems = [
    { href: hrefFor(space, null), label: space.name },
    ...folderPath(spaceFolders, currentFolderId).map((folder) => ({
      href: hrefFor(space, folder.id),
      label: folder.name,
    })),
  ]

  // --- Dialog helpers -------------------------------------------------------

  const dialogSpace = dialog.kind === "none" ? space : dialog.space
  const siblingNames =
    dialog.kind === "folder"
      ? readableFolders
          .filter(
            (folder) =>
              sameSpace(folder, dialog.space) &&
              folder.parentId === (dialog.folder ? dialog.folder.parentId : dialog.folderId),
          )
          .map((folder) => folder.name)
      : []

  return (
    // From md up the explorer fits the viewport (12rem ≈ the page chrome around it):
    // the trees and the content scroll inside it, never the page. With `fill`, it takes the page's remaining height.
    <div
      data-panel
      className={`flex min-h-[36rem] flex-1 flex-col rounded-xl border border-black/8 bg-white text-black md:min-h-112 md:flex-row md:overflow-hidden dark:border-white/[.145] dark:bg-black dark:text-zinc-50 ${
        fill ? "" : "md:h-[calc(100dvh-12rem)] md:flex-none"
      }`}
    >
      <aside className="flex max-h-64 shrink-0 flex-col gap-1 overflow-y-auto border-b border-black/8 p-2 md:max-h-none md:w-64 md:overflow-y-visible md:border-r md:border-b-0 dark:border-white/[.145]">
        {/* Each tree scrolls on its own; when both overflow they share the height. */}
        {organizationSpace && (
          <div className="min-h-0 shrink overflow-y-auto">
            <TreeView
              label={t("treeLabel")}
              nodes={[spaceNode(organizationSpace)]}
              selectedId={selectedNodeId}
              onSelect={handleTreeSelect}
              defaultExpandedIds={[`${SPACE_NODE_PREFIX}${toSpaceParam(organizationSpace)}`]}
            />
          </div>
        )}
        {departmentSpaces.length > 0 && (
          <>
            {organizationSpace && (
              <p
                aria-hidden="true"
                className="px-2 pt-4 pb-1 text-[11px] font-medium tracking-wider text-zinc-500 dark:text-zinc-400 uppercase"
              >
                {t("departmentsHeading")}
              </p>
            )}
            <div className="min-h-0 shrink overflow-y-auto">
              <TreeView
                label={t("departmentsHeading")}
                nodes={departmentSpaces.map(spaceNode)}
                selectedId={selectedNodeId}
                onSelect={handleTreeSelect}
              />
            </div>
          </>
        )}
        {projectSpaces.length > 0 && (
          <>
            {(organizationSpace || departmentSpaces.length > 0) && (
              <p
                aria-hidden="true"
                className="px-2 pt-4 pb-1 text-[11px] font-medium tracking-wider text-zinc-500 dark:text-zinc-400 uppercase"
              >
                {t("projectsHeading")}
              </p>
            )}
            <div className="min-h-0 shrink overflow-y-auto">
              <TreeView
                label={t("projectsHeading")}
                nodes={projectSpaces.map(spaceNode)}
                selectedId={selectedNodeId}
                onSelect={handleTreeSelect}
              />
            </div>
          </>
        )}
        {treeFooter && <div className="mt-auto shrink-0 pt-4">{treeFooter}</div>}
      </aside>

      <section aria-labelledby="knowledge-explorer-title" className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 flex-col gap-3 border-b border-black/8 px-6 pt-4 pb-4 dark:border-white/[.145]">
          <div className="h-4">
            {!searchQuery && breadcrumbItems.length > 1 && (
              <Breadcrumb items={breadcrumbItems} />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="knowledge-explorer-title"
              className="flex min-w-0 items-center gap-2 text-lg font-semibold"
            >
              {searchQuery ? (
                t("searchResults", { count: (pagination?.totalItems ?? 0) + folderRows.length })
              ) : (
                <>
                  {currentFolder ? (
                    <FolderOpen className="size-5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  ) : (
                    <SpaceIcon space={space} className="size-5 shrink-0 text-zinc-500" />
                  )}
                  <span className="truncate">{currentFolder?.name ?? space.name}</span>
                </>
              )}
            </h2>
            <div className="flex items-center gap-2">
              <div className="w-64">
                <Input
                  size="sm"
                  type="search"
                  aria-label={t("searchLabel")}
                  placeholder={t("searchPlaceholder")}
                  prepend={<Search size={14} aria-hidden="true" />}
                  value={query.q ?? ""}
                  onChange={(event) => {
                    setQuery({ q: event.target.value || null }, { history: "replace" })
                    setTableQuery({ page: null })
                  }}
                />
              </div>
              {writable && !searchQuery && (
                <Menu
                  id="knowledge-new-menu"
                  align="end"
                  items={newMenuItems}
                  trigger={{ size: "sm", variant: "accent", icon: Plus, children: t("new") }}
                />
              )}
            </div>
          </div>
          {!searchQuery && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                spaceKind(space) === "organization"
                  ? "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300"
                  : "border-black/8 bg-black/[.03] text-zinc-700 dark:border-white/[.145] dark:bg-white/[.04] dark:text-zinc-300"
              }`}
            >
              <SpaceVisibility space={space} />
              {!writable && <Chip>{t("readOnly")}</Chip>}
            </div>
          )}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {loadError ? (
            // A failed search has nothing to load again but the search itself: typing does that.
            <LoadError
              className="mb-4"
              message={t("loadError")}
              onRetry={searchQuery ? undefined : () => {
                reloadFolders()
                itemsQuery.reload()
              }}
            />
          ) : downloadError && (
            <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">
              {t("downloadError")}
            </p>
          )}
          {firstLoad ? (
            showLoading ? <Skeleton count={4} /> : null
          ) : rows.length > 0 ? (
            <ExplorerTable
              rows={rows}
              canWrite={() => !searchQuery && writable}
              location={searchQuery ? rowLocation : undefined}
              sorter={sorter ?? undefined}
              onSortChange={(next) => setTableQuery({ sorter: next, page: null })}
              pagination={pagination ?? undefined}
              onPageChange={(next) => setTableQuery({ page: next })}
              loading={showLoading}
              onOpen={openRow}
              onRename={(folder) =>
                open({ kind: "folder", folder, space, folderId: folder.parentId })
              }
              onDelete={requestDelete}
              onReindex={reindexItem}
              onGenerateDraft={generateDraft}
              onMove={requestMove}
              onEditItem={editItem}
            />
          ) : searchQuery ? (
            <p className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
              {t("noResults", { query: searchQuery })}
            </p>
          ) : (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <FolderOpen className="size-8 text-zinc-300 dark:text-zinc-700" aria-hidden="true" />
              <p className="text-sm font-medium">{t("emptyFolder")}</p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {writable ? t("emptyFolderHint") : t("emptyFolderReadOnly")}
              </p>
            </div>
          )}
        </div>
      </section>

      <p role="status" className="sr-only">
        {announcement}
      </p>
      {writable && !searchQuery && (
        <FileDropOverlay label={t("drop.label", { space: space.name })} onDrop={(files) => void dropFiles(files)} />
      )}

      <FolderModal
        open={dialogOpen && dialog.kind === "folder"}
        folder={dialog.kind === "folder" ? dialog.folder : null}
        space={dialogSpace}
        siblingNames={siblingNames}
        saving={busy}
        saveError={actionError}
        onClose={closeDialog}
        onSubmit={(name) => {
          if (dialog.kind !== "folder") {
            return
          }
          const { folder, space: folderSpace, folderId } = dialog
          runAction(async() => {
            if (folder) {
              await knowledgeApi.renameFolder(organizationId, folderSpace, folder.id, name)
            } else {
              await knowledgeApi.createFolder(organizationId, folderSpace, folderId, name)
            }
            reloadFolders()
            return folder ? t("announcement.updated", { name }) : t("announcement.created", { name })
          })
        }}
      />
      <ArticleDrawer
        open={dialogOpen && dialog.kind === "article"}
        item={drawerItem}
        article={openedArticle !== null && openedArticle.id === drawerItem?.id ? openedArticle : null}
        loadError={drawerItem !== null && articleLoadErrorId === drawerItem.id}
        space={dialogSpace}
        readOnly={!canWriteSpace(dialogSpace, membership)}
        saving={busy}
        saveError={actionError !== null}
        onClose={closeDialog}
        onSave={(values) => {
          if (dialog.kind !== "article") {
            return
          }
          const { item, space: articleSpace, folderId } = dialog
          runAction(async() => {
            if (item) {
              await knowledgeApi.updateArticle(organizationId, articleSpace, item.id, values)
            } else {
              await knowledgeApi.createArticle(organizationId, articleSpace, folderId, values)
            }
            itemsQuery.reload()
            return item ? t("announcement.updated", { name: values.title }) : t("announcement.created", { name: values.title })
          })
        }}
        onDelete={(article) =>
          requestDelete({ kind: "item", item: article })
        }
      />
      <DocumentModal
        open={dialogOpen && dialog.kind === "document"}
        space={dialogSpace}
        uploading={busy}
        uploadError={actionError !== null}
        onClose={closeDialog}
        onAdd={(documents, withDraft) => {
          if (dialog.kind !== "document") {
            return
          }
          const { space: documentSpace, folderId } = dialog
          runAction(async() => {
            try {
              await Promise.all(documents.map((document) =>
                knowledgeApi.uploadDocument(organizationId, documentSpace, folderId, document, withDraft)))
            } finally {
              // some may be in even when one failed
              itemsQuery.reload()
            }
            return documents.length === 1
              ? t("announcement.created", { name: documents[0].file.name })
              : t("announcement.documentsAdded", { count: documents.length })
          })
        }}
      />
      <WebsiteModal
        open={dialogOpen && dialog.kind === "website"}
        space={dialogSpace}
        saving={busy}
        saveError={actionError !== null}
        onClose={closeDialog}
        website={dialog.kind === "website" ? dialog.item : null}
        onSave={(values) => {
          if (dialog.kind !== "website") {
            return
          }
          const { item, space: websiteSpace, folderId } = dialog
          runAction(async() => {
            if (item) {
              await knowledgeApi.updateWebsite(organizationId, websiteSpace, item.id, values)
            } else {
              await knowledgeApi.createWebsite(organizationId, websiteSpace, folderId, values)
            }
            itemsQuery.reload()
            return item ? t("announcement.updated", { name: values.title }) : t("announcement.created", { name: values.title })
          })
        }}
      />
      <RenameItemModal
        open={dialogOpen && dialog.kind === "rename"}
        item={dialog.kind === "rename" ? dialog.item : null}
        saving={busy}
        saveError={actionError !== null}
        onClose={closeDialog}
        onSave={(title) => {
          if (dialog.kind !== "rename") {
            return
          }
          const { item, space: itemSpace } = dialog
          runAction(async() => {
            await knowledgeApi.renameItem(organizationId, itemSpace, item.id, title)
            itemsQuery.reload()
            return t("announcement.updated", { name: title })
          })
        }}
      />
      <MoveModal
        open={dialogOpen && dialog.kind === "move"}
        target={
          dialog.kind !== "move"
            ? null
            : dialog.row.kind === "folder"
              ? { kind: "folder", folder: dialog.row.folder }
              : { kind: "item", name: dialog.row.item.title, folderId: dialog.row.item.folderId }
        }
        space={dialogSpace}
        folders={readableFolders.filter((folder) => sameSpace(folder, dialogSpace))}
        saving={busy}
        saveError={actionError}
        onClose={closeDialog}
        onMove={(destination) => {
          if (dialog.kind !== "move") {
            return
          }
          const { row, space: moveSpace } = dialog
          runAction(async() => {
            if (row.kind === "folder") {
              await knowledgeApi.moveFolder(organizationId, moveSpace, row.folder.id, destination)
              reloadFolders()
            } else {
              await knowledgeApi.moveItem(organizationId, moveSpace, row.item.id, destination)
            }
            itemsQuery.reload()
            return t("announcement.moved", { name: row.kind === "folder" ? row.folder.name : row.item.title })
          })
        }}
      />
      <DeleteModal
        open={dialogOpen && dialog.kind === "delete"}
        target={dialog.kind === "delete" ? dialog.target : null}
        deleting={busy}
        error={actionError !== null}
        onClose={closeDialog}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
