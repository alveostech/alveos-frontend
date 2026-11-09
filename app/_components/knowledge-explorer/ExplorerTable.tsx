"use client"

import type { ReactNode } from "react"
import {
  ArrowUpRight,
  FileText,
  Folder,
  FolderInput,
  Globe,
  MoreHorizontal,
  NotebookPen,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
  type LucideIcon,
} from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { NUMERIC_DATE } from "@/i18n/config"
import { Chip } from "@/app/_components/chip/Chip"
import { Menu, type MenuItem } from "@/app/_components/menu/Menu"
import {
  Table,
  type TableColumn,
  type TablePagination,
  type TableSorter,
} from "@/app/_components/table/Table"
import {
  isIndexable,
  type KnowledgeFolder,
  type KnowledgeItem,
  type KnowledgeItemType,
  type KnowledgeSnippet,
} from "@/app/_lib/knowledge/types"
import { DraftStatus } from "./DraftStatus"
import { IndexStatus } from "./IndexStatus"

export type ExplorerRow =
  | { kind: "folder", folder: KnowledgeFolder }
  // snippets: in search results, the passages that matched
  | { kind: "item", item: KnowledgeItem, snippets?: KnowledgeSnippet[] }

export const ITEM_ICONS: Record<KnowledgeItemType, LucideIcon> = {
  ARTICLE: NotebookPen,
  DOCUMENT: FileText,
  WEBSITE: Globe,
}

export const rowKey = (row: ExplorerRow) =>
  row.kind === "folder" ? `folder:${row.folder.id}` : `item:${row.item.id}`

const rowName = (row: ExplorerRow) =>
  row.kind === "folder" ? row.folder.name : row.item.title

type ExplorerTableProps = {
  rows: ExplorerRow[]
  canWrite: (row: ExplorerRow) => boolean
  /** Where each row lives — shown as an extra column, for search results. */
  location?: (row: ExplorerRow) => ReactNode
  /** Sorting and pagination apply to items; folders stay first, by name. */
  sorter?: TableSorter
  onSortChange?: (sorter: TableSorter) => void
  pagination?: TablePagination
  onPageChange?: (page: number) => void
  loading?: boolean
  onOpen: (row: ExplorerRow) => void
  onRename: (folder: KnowledgeFolder) => void
  onDelete: (row: ExplorerRow) => void
  /** Moves a folder or an item to another folder of its space. */
  onMove: (row: ExplorerRow) => void
  /** Renames a document, edits a website (articles open in their drawer). */
  onEditItem: (item: KnowledgeItem) => void
  /** Queues an article or document for search indexing again. */
  onReindex: (item: KnowledgeItem) => void
  /** Asks for an article draft of a document, or again after it failed. */
  onGenerateDraft: (item: KnowledgeItem) => void
}

export const ExplorerTable = ({
  rows,
  canWrite,
  location,
  sorter,
  onSortChange,
  pagination,
  onPageChange,
  loading,
  onOpen,
  onRename,
  onDelete,
  onMove,
  onEditItem,
  onReindex,
  onGenerateDraft,
}: ExplorerTableProps) => {
  const t = useTranslations("knowledgeExplorer")
  const format = useFormatter()

  const actions = (row: ExplorerRow): MenuItem[] => [
    ...(row.kind === "folder"
      ? [
          {
            id: "rename",
            label: t("actions.rename"),
            icon: Pencil,
            onSelect: () => onRename(row.folder),
          },
        ]
      : [
          {
            id: "edit",
            label: row.item.type === "DOCUMENT" ? t("actions.rename") : t("actions.edit"),
            icon: Pencil,
            onSelect: () => (row.item.type === "ARTICLE" ? onOpen(row) : onEditItem(row.item)),
          },
        ]),
    {
      id: "move",
      label: t("actions.move"),
      icon: FolderInput,
      onSelect: () => onMove(row),
    },
    ...(row.kind === "item" && isIndexable(row.item)
      ? [
          {
            id: "reindex",
            label: t("actions.reindex"),
            icon: RefreshCw,
            onSelect: () => onReindex(row.item),
          },
        ]
      : []),
    // not while one is being written, nor once it is: the draft is then its own row
    ...(row.kind === "item" && row.item.type === "DOCUMENT" && (row.item.draftStatus === null || row.item.draftStatus === "FAILED")
      ? [
          {
            id: "generateDraft",
            label: row.item.draftStatus === "FAILED" ? t("actions.retryDraft") : t("actions.generateDraft"),
            icon: Sparkles,
            onSelect: () => onGenerateDraft(row.item),
          },
        ]
      : []),
    {
      id: "delete",
      label: t("actions.delete"),
      icon: Trash2,
      danger: true,
      onSelect: () => onDelete(row),
    },
  ]

  const columns: TableColumn<ExplorerRow>[] = [
    {
      key: "title",
      header: t("columns.name"),
      sortable: true,
      accessor: (row) => {
        const Icon = row.kind === "folder" ? Folder : ITEM_ICONS[row.item.type]
        const snippet = row.kind === "item" ? row.snippets?.[0] : undefined
        return (
          <span className="flex min-w-0 flex-col gap-1">
            <span className="flex min-w-0 items-center gap-2.5 font-medium text-black dark:text-zinc-50">
              <Icon
                className={`size-4 shrink-0 ${row.kind === "folder" ? "text-blue-600 dark:text-blue-400" : "text-zinc-500 dark:text-zinc-400"}`}
                aria-hidden="true"
              />
              <span className="truncate">{rowName(row)}</span>
              {row.kind === "item" && row.item.type === "WEBSITE" && (
                <ArrowUpRight className="size-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              )}
              {row.kind === "item" && row.item.isDraft && <Chip tone="warning">{t("draft.chip")}</Chip>}
              {row.kind === "item" && <IndexStatus item={row.item} />}
              {row.kind === "item" && <DraftStatus item={row.item} />}
            </span>
            {snippet && (
              <span className="line-clamp-2 pl-6.5 text-xs font-normal text-zinc-500 dark:text-zinc-400">
                {snippet.headingPath && (
                  <span className="font-medium text-zinc-600 dark:text-zinc-300">{snippet.headingPath} · </span>
                )}
                {snippet.text}
              </span>
            )}
          </span>
        )
      },
    },
    ...(location
      ? [{ key: "location", header: t("columns.location"), accessor: location }]
      : []),
    {
      key: "type",
      header: t("columns.type"),
      sortable: true,
      accessor: (row) =>
        row.kind === "folder" ? t("types.folder") : t(`types.${row.item.type}`),
    },
    {
      key: "updateTimestamp",
      header: t("columns.updated"),
      sortable: true,
      accessor: (row) =>
        format.dateTime(
          new Date(row.kind === "folder" ? row.folder.updateTimestamp : row.item.updateTimestamp),
          NUMERIC_DATE,
        ),
    },
    {
      key: "author",
      header: t("columns.author"),
      // null once the author's account is deleted
      accessor: (row) => (row.kind === "item" ? row.item.author?.name ?? "—" : "—"),
    },
    {
      key: "actions",
      header: "",
      accessor: (row) =>
        canWrite(row) && (
          // Keep clicks and keys inside the menu from opening the row.
          <div
            className="flex justify-end"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <Menu
              id={`knowledge-actions-${rowKey(row)}`}
              align="end"
              items={actions(row)}
              trigger={{
                variant: "ghost",
                size: "sm",
                square: true,
                icon: MoreHorizontal,
                "aria-label": t("actions.label", { name: rowName(row) }),
              }}
            />
          </div>
        ),
    },
  ]

  return (
    <Table
      columns={columns}
      data={rows}
      rowKey={rowKey}
      onRowClick={onOpen}
      sorter={sorter}
      onSortChange={onSortChange}
      pagination={pagination}
      onPageChange={onPageChange}
      loading={loading}
    />
  )
}
