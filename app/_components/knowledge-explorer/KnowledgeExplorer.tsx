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
import { parseAsString, useQueryStates } from "nuqs"
import { Breadcrumb } from "@/app/_components/breadcrumb/Breadcrumb"
import { Chip } from "@/app/_components/chip/Chip"
import { Input } from "@/app/_components/input/Input"
import { Menu } from "@/app/_components/menu/Menu"
import { TreeView, type TreeNode } from "@/app/_components/tree-view/TreeView"
import {
  descendantFolderIds,
  folderPath,
  knowledgeStore,
  useKnowledgeState,
} from "@/app/_lib/knowledge/knowledge-store"
import {
  canWriteSpace,
  fromSpaceParam,
  toSpaceParam,
} from "@/app/_lib/knowledge/spaces"
import type {
  ArticleItem,
  KnowledgeFolder,
  KnowledgeSpace,
} from "@/app/_lib/knowledge/types"
import type { OrganizationMembership } from "@/app/_types/session"
import { ArticleDrawer } from "./ArticleDrawer"
import { DeleteModal, type DeleteTarget } from "./DeleteModal"
import { DocumentModal } from "./DocumentModal"
import { ExplorerTable, type ExplorerRow } from "./ExplorerTable"
import { FolderModal } from "./FolderModal"
import { SpaceIcon, SpaceVisibility, spaceIcon } from "./SpaceVisibility"
import { WebsiteModal } from "./WebsiteModal"

type KnowledgeExplorerProps = {
  organizationId: number
  /** The spaces to browse; the first one opens by default. */
  spaces: KnowledgeSpace[]
  membership: OrganizationMembership | undefined
  /** Author recorded on new items. */
  author: string
  /** Rendered under the space tree, e.g. a link to another section. */
  treeFooter?: ReactNode
}

/** Where a dialog acts: the space, and the folder new content goes into. */
type DialogLocation = { space: KnowledgeSpace, folderId: string | null }

type DialogState =
  | { kind: "none" }
  | ({ kind: "folder", folder: KnowledgeFolder | null } & DialogLocation)
  | ({ kind: "article", article: ArticleItem | null } & DialogLocation)
  | ({ kind: "document" } & DialogLocation)
  | ({ kind: "website" } & DialogLocation)
  | ({ kind: "delete", row: ExplorerRow, target: DeleteTarget } & DialogLocation)

const SPACE_NODE_PREFIX = "space:"
const FOLDER_NODE_PREFIX = "folder:"

const byName = (a: string, b: string) => a.localeCompare(b)

const matches = (row: ExplorerRow, query: string) => {
  const text =
    row.kind === "folder"
      ? row.folder.name
      : row.item.type === "article"
        ? `${row.item.title} ${row.item.content}`
        : row.item.type === "website"
          ? `${row.item.title} ${row.item.url}`
          : row.item.title
  return text.toLocaleLowerCase().includes(query)
}

/**
 * File-system style browser for knowledge spaces: a tree of spaces and their
 * folders, the selected folder's content, and search across every space it
 * was given. Visibility follows location, so the selected space's audience
 * is always spelled out above the content and in every create dialog.
 */
export const KnowledgeExplorer = ({
  organizationId,
  spaces,
  membership,
  author,
  treeFooter,
}: KnowledgeExplorerProps) => {
  const t = useTranslations("knowledgeExplorer")
  const pathname = usePathname()
  const state = useKnowledgeState()
  const [query, setQuery] = useQueryStates(
    { space: parseAsString, folder: parseAsString, q: parseAsString },
    { history: "push" },
  )
  const [dialog, setDialog] = useState<DialogState>({ kind: "none" })
  // Kept apart from `dialog`, so a closing dialog keeps its content during
  // its exit animation.
  const [dialogOpen, setDialogOpen] = useState(false)
  // The drawer's article is kept apart too: deleting from the drawer swaps
  // `dialog` to the delete confirmation while the drawer is still sliding out.
  const [drawerArticle, setDrawerArticle] = useState<ArticleItem | null>(null)
  const [announcement, setAnnouncement] = useState("")

  const spacesKey = spaces.map((space) => space.departmentId).join(",")
  useEffect(() => {
    knowledgeStore.seed(organizationId, spaces, author)
    // `spacesKey` stands for `spaces`, which is rebuilt on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organizationId, spacesKey, author])

  const requestedDepartmentId = fromSpaceParam(query.space)
  const space =
    spaces.find((candidate) => candidate.departmentId === requestedDepartmentId) ??
    spaces[0]

  const inSpace = (target: KnowledgeSpace) => (entry: { organizationId: number, departmentId: number | null }) =>
    entry.organizationId === organizationId && entry.departmentId === target.departmentId

  const spaceOf = (entry: { departmentId: number | null }) =>
    spaces.find((candidate) => candidate.departmentId === entry.departmentId)

  const readableFolders = state.folders.filter(
    (folder) => folder.organizationId === organizationId && spaceOf(folder),
  )
  const readableItems = state.items.filter(
    (item) => item.organizationId === organizationId && spaceOf(item),
  )

  if (!space) {
    return null
  }

  const spaceFolders = readableFolders.filter(inSpace(space))
  const currentFolder =
    spaceFolders.find((folder) => folder.id === query.folder) ?? null
  const currentFolderId = currentFolder?.id ?? null
  const writable = canWriteSpace(space, membership)
  const searchQuery = (query.q ?? "").trim().toLocaleLowerCase()

  const open = (next: DialogState) => {
    if (next.kind === "article") {
      setDrawerArticle(next.article)
    }
    setDialog(next)
    setDialogOpen(true)
  }
  const closeDialog = () => setDialogOpen(false)
  const here: DialogLocation = { space, folderId: currentFolderId }

  const navigate = (departmentId: number | null, folderId: string | null) =>
    setQuery({ space: toSpaceParam(departmentId), folder: folderId, q: null })

  const hrefFor = (departmentId: number | null, folderId: string | null) => {
    const params = new URLSearchParams({ space: toSpaceParam(departmentId) })
    if (folderId) {
      params.set("folder", folderId)
    }
    return `${pathname}?${params}`
  }

  // --- Tree -----------------------------------------------------------------

  const folderNodes = (target: KnowledgeSpace, parentId: string | null): TreeNode[] =>
    readableFolders
      .filter((folder) => inSpace(target)(folder) && folder.parentId === parentId)
      .sort((a, b) => byName(a.name, b.name))
      .map((folder) => ({
        id: `${FOLDER_NODE_PREFIX}${folder.id}`,
        label: folder.name,
        icon: Folder,
        children: folderNodes(target, folder.id),
      }))

  const spaceNode = (target: KnowledgeSpace): TreeNode => ({
    id: `${SPACE_NODE_PREFIX}${toSpaceParam(target.departmentId)}`,
    label: target.name,
    icon: spaceIcon(target),
    children: folderNodes(target, null),
  })

  const selectedNodeId = currentFolder
    ? `${FOLDER_NODE_PREFIX}${currentFolder.id}`
    : `${SPACE_NODE_PREFIX}${toSpaceParam(space.departmentId)}`

  const handleTreeSelect = (nodeId: string) => {
    if (nodeId.startsWith(SPACE_NODE_PREFIX)) {
      const departmentId = fromSpaceParam(nodeId.slice(SPACE_NODE_PREFIX.length))
      navigate(departmentId ?? null, null)
      return
    }
    const folder = readableFolders.find(
      (candidate) => `${FOLDER_NODE_PREFIX}${candidate.id}` === nodeId,
    )
    if (folder) {
      navigate(folder.departmentId, folder.id)
    }
  }

  const organizationSpace = spaces.find((candidate) => candidate.departmentId === null)
  const departmentSpaces = spaces.filter((candidate) => candidate.departmentId !== null)

  // --- Content --------------------------------------------------------------

  const folderRows: ExplorerRow[] = [
    ...spaceFolders
      .filter((folder) => folder.parentId === currentFolderId)
      .sort((a, b) => byName(a.name, b.name))
      .map((folder) => ({ kind: "folder" as const, folder })),
    ...readableItems
      .filter((item) => inSpace(space)(item) && item.folderId === currentFolderId)
      .sort((a, b) => byName(a.title, b.title))
      .map((item) => ({ kind: "item" as const, item })),
  ]

  const searchRows: ExplorerRow[] = searchQuery
    ? [
        ...readableFolders.map((folder) => ({ kind: "folder" as const, folder })),
        ...readableItems.map((item) => ({ kind: "item" as const, item })),
      ].filter((row) => matches(row, searchQuery))
    : []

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
      navigate(row.folder.departmentId, row.folder.id)
      return
    }
    const { item } = row
    if (item.type === "website") {
      window.open(item.url, "_blank", "noopener,noreferrer")
      return
    }
    if (item.type === "article") {
      const target = spaceOf(item)
      if (target) {
        open({ kind: "article", article: item, space: target, folderId: item.folderId })
      }
    }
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
    const ids = descendantFolderIds(readableFolders, row.folder.id)
    open({
      kind: "delete",
      row,
      target: {
        name: row.folder.name,
        contents: {
          folders: ids.size - 1,
          items: readableItems.filter((item) => item.folderId && ids.has(item.folderId)).length,
        },
      },
      space: target,
      folderId: row.folder.parentId,
    })
  }

  const confirmDelete = () => {
    if (dialog.kind !== "delete") {
      return
    }
    const { row, target } = dialog
    if (row.kind === "folder") {
      knowledgeStore.deleteFolder(row.folder.id)
      // Deleting the folder on screen, or one of its ancestors, leaves
      // nothing to show: go up to where the deleted folder was.
      if (currentFolderId && descendantFolderIds(readableFolders, row.folder.id).has(currentFolderId)) {
        navigate(row.folder.departmentId, row.folder.parentId)
      }
    } else {
      knowledgeStore.deleteItem(row.item.id)
    }
    setAnnouncement(t("announcement.deleted", { name: target.name }))
    closeDialog()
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
      onSelect: () => open({ kind: "article", article: null, ...here }),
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
      onSelect: () => open({ kind: "website", ...here }),
    },
  ]

  const breadcrumbItems = [
    { href: hrefFor(space.departmentId, null), label: space.name },
    ...folderPath(spaceFolders, currentFolderId).map((folder) => ({
      href: hrefFor(space.departmentId, folder.id),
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
              inSpace(dialog.space)(folder) &&
              folder.parentId === (dialog.folder ? dialog.folder.parentId : dialog.folderId),
          )
          .map((folder) => folder.name)
      : []

  const location = (target: DialogLocation) => ({
    organizationId,
    departmentId: target.space.departmentId,
    folderId: target.folderId,
    author,
  })

  return (
    <div className="flex min-h-[36rem] flex-1 flex-col rounded-xl border border-black/8 bg-white text-black md:flex-row dark:border-white/[.145] dark:bg-black dark:text-zinc-50">
      <aside className="flex max-h-64 shrink-0 flex-col gap-1 overflow-y-auto border-b border-black/8 p-2 md:max-h-none md:w-64 md:border-r md:border-b-0 dark:border-white/[.145]">
        {organizationSpace && (
          <TreeView
            label={t("treeLabel")}
            nodes={[spaceNode(organizationSpace)]}
            selectedId={selectedNodeId}
            onSelect={handleTreeSelect}
            defaultExpandedIds={[`${SPACE_NODE_PREFIX}${toSpaceParam(null)}`]}
          />
        )}
        {departmentSpaces.length > 0 && (
          <>
            {organizationSpace && (
              <p
                aria-hidden="true"
                className="px-2 pt-4 pb-1 text-[11px] font-medium tracking-wider text-zinc-400 uppercase"
              >
                {t("departmentsHeading")}
              </p>
            )}
            <TreeView
              label={t("departmentsHeading")}
              nodes={departmentSpaces.map(spaceNode)}
              selectedId={selectedNodeId}
              onSelect={handleTreeSelect}
            />
          </>
        )}
        {treeFooter && <div className="mt-auto pt-4">{treeFooter}</div>}
      </aside>

      <section aria-labelledby="knowledge-explorer-title" className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-col gap-3 border-b border-black/8 px-6 pt-4 pb-4 dark:border-white/[.145]">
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
                t("searchResults", { count: searchRows.length })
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
                  onChange={(event) =>
                    setQuery({ q: event.target.value || null }, { history: "replace" })
                  }
                />
              </div>
              {writable && !searchQuery && (
                <Menu
                  id="knowledge-new-menu"
                  align="end"
                  items={newMenuItems}
                  trigger={{ size: "sm", icon: Plus, children: t("new") }}
                />
              )}
            </div>
          </div>
          {!searchQuery && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                space.departmentId === null
                  ? "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-300"
                  : "border-black/8 bg-black/[.03] text-zinc-700 dark:border-white/[.145] dark:bg-white/[.04] dark:text-zinc-300"
              }`}
            >
              <SpaceVisibility space={space} />
              {!writable && <Chip>{t("readOnly")}</Chip>}
            </div>
          )}
        </header>

        <div className="flex-1 px-6 py-4">
          {searchQuery ? (
            searchRows.length > 0 ? (
              <ExplorerTable
                rows={searchRows}
                canWrite={() => false}
                location={rowLocation}
                onOpen={openRow}
                onRename={() => {}}
                onDelete={() => {}}
              />
            ) : (
              <p className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                {t("noResults", { query: (query.q ?? "").trim() })}
              </p>
            )
          ) : folderRows.length > 0 ? (
            <ExplorerTable
              rows={folderRows}
              canWrite={() => writable}
              onOpen={openRow}
              onRename={(folder) =>
                open({ kind: "folder", folder, space, folderId: folder.parentId })
              }
              onDelete={requestDelete}
            />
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

      <FolderModal
        open={dialogOpen && dialog.kind === "folder"}
        folder={dialog.kind === "folder" ? dialog.folder : null}
        space={dialogSpace}
        siblingNames={siblingNames}
        onClose={closeDialog}
        onSubmit={(name) => {
          if (dialog.kind !== "folder") {
            return
          }
          if (dialog.folder) {
            knowledgeStore.renameFolder(dialog.folder.id, name)
            setAnnouncement(t("announcement.updated", { name }))
          } else {
            knowledgeStore.createFolder({
              organizationId,
              departmentId: dialog.space.departmentId,
              parentId: dialog.folderId,
              name,
            })
            setAnnouncement(t("announcement.created", { name }))
          }
          closeDialog()
        }}
      />
      <ArticleDrawer
        open={dialogOpen && dialog.kind === "article"}
        article={drawerArticle}
        space={dialogSpace}
        readOnly={!canWriteSpace(dialogSpace, membership)}
        onClose={closeDialog}
        onSave={(values) => {
          if (dialog.kind !== "article") {
            return
          }
          if (dialog.article) {
            knowledgeStore.updateArticle(dialog.article.id, values)
            setAnnouncement(t("announcement.updated", { name: values.title }))
          } else {
            knowledgeStore.createItem({ ...location(dialog), type: "article", ...values })
            setAnnouncement(t("announcement.created", { name: values.title }))
          }
          closeDialog()
        }}
        onDelete={(article) =>
          requestDelete({ kind: "item", item: article })
        }
      />
      <DocumentModal
        open={dialogOpen && dialog.kind === "document"}
        space={dialogSpace}
        onClose={closeDialog}
        onAdd={(file) => {
          if (dialog.kind !== "document") {
            return
          }
          knowledgeStore.createItem({
            ...location(dialog),
            type: "document",
            title: file.name,
            size: file.size,
          })
          setAnnouncement(t("announcement.created", { name: file.name }))
          closeDialog()
        }}
      />
      <WebsiteModal
        open={dialogOpen && dialog.kind === "website"}
        space={dialogSpace}
        onClose={closeDialog}
        onAdd={(values) => {
          if (dialog.kind !== "website") {
            return
          }
          knowledgeStore.createItem({ ...location(dialog), type: "website", ...values })
          setAnnouncement(t("announcement.created", { name: values.title }))
          closeDialog()
        }}
      />
      <DeleteModal
        open={dialogOpen && dialog.kind === "delete"}
        target={dialog.kind === "delete" ? dialog.target : null}
        onClose={closeDialog}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
