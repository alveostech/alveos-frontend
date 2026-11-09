"use client"

import { useRef, useState, type DragEvent, type FormEvent } from "react"
import { GripVertical, Lock, Plus } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { DeleteStatusModal } from "@/app/_components/delete-status-modal/DeleteStatusModal"
import { Input } from "@/app/_components/input/Input"
import { Select } from "@/app/_components/input/Select"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Table, type TableColumn } from "@/app/_components/table/Table"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { STATUS_KIND_COLOR_CLASSES } from "@/app/_components/issue-fields/StatusKindBadge"
import {
  canChangeKind,
  canDeleteStatus,
  useDepartmentStatuses,
  type DepartmentStatus,
} from "@/app/_lib/issues/use-department-statuses"
import { ISSUE_STATUS_KINDS, type IssueStatusKind } from "@/app/_lib/issues/types"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useDepartment } from "../../department-context"

const NEW_STATUS_FORM_ID = "new-status-form"

// The table's rows: the statuses, then the new status being added, if any.
type Row = { type: "status", status: DepartmentStatus } | { type: "draft" }

const LEGEND_CLASSES: Record<IssueStatusKind, string> = {
  OPEN: "bg-blue-50 text-blue-900 dark:bg-blue-500/10 dark:text-blue-200",
  WAITING: "bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200",
  DONE: "bg-green-50 text-green-900 dark:bg-green-500/10 dark:text-green-200",
}

/** A department's statuses, in board order: rename, reorder, add and delete them. */
const DepartmentStatusesPage = () => {
  const t = useTranslations("department.settings.statuses")
  const tKind = useTranslations("statusKind")
  const format = useFormatter()
  const { department } = useDepartment()
  const { statuses, loading, error, addStatus, previewName, saveName, changeKind, previewMove, saveMove, deleteStatus } =
    useDepartmentStatuses(department.id)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const { toast, show: showToast, dismiss: dismissToast } = useToast()

  const [draft, setDraft] = useState<{ name: string, kind: IssueStatusKind } | null>(null)
  const [draggingId, setDraggingId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<DepartmentStatus | null>(null)
  // The name a status had when its input got focus, restored if it's left empty.
  const nameBeforeEdit = useRef("")

  /** Tells the admin when the API refused a change; the list is already back to what's saved. */
  const notify = async(save: Promise<boolean>) => {
    if (!(await save)) {
      showToast(t("saveError"))
    }
  }

  const kindLabel = (kind: IssueStatusKind) => (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${STATUS_KIND_COLOR_CLASSES[kind]}`} />
      {tKind(kind)}
    </span>
  )

  const submitDraft = (event: FormEvent) => {
    event.preventDefault()
    const name = draft?.name.trim()
    if (!draft || !name) {
      return
    }
    void notify(addStatus(name, draft.kind))
    setDraft(null)
  }

  // Rows reorder live while a status is dragged over them, and the order is saved when it's dropped;
  // the new status always stays last.
  const handleDragOver = (event: DragEvent) => {
    if (draggingId === null) {
      return
    }
    event.preventDefault()
    const row = (event.target as Element).closest("tbody > tr")
    if (!row?.parentElement) {
      return
    }
    const index = Math.min(Array.from(row.parentElement.children).indexOf(row), statuses.length - 1)
    if (index >= 0 && statuses[index]?.id !== draggingId) {
      previewMove(draggingId, index)
    }
  }

  const columns: TableColumn<Row>[] = [
    {
      key: "handle",
      header: "",
      accessor: (row) =>
        row.type === "status" ? (
          <span
            draggable
            role="img"
            aria-label={t("reorder", { name: row.status.name })}
            title={t("reorder", { name: row.status.name })}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "move"
              event.dataTransfer.setData("text/plain", String(row.status.id))
              const tableRow = event.currentTarget.closest("tr")
              if (tableRow) {
                event.dataTransfer.setDragImage(tableRow, 16, 16)
              }
              setDraggingId(row.status.id)
            }}
            onDragEnd={() => {
              setDraggingId(null)
              void notify(saveMove(row.status.id))
            }}
            className="flex cursor-grab text-zinc-500 active:cursor-grabbing dark:text-zinc-600"
          >
            <GripVertical size={16} aria-hidden="true" />
          </span>
        ) : (
          <GripVertical size={16} aria-hidden="true" className="text-zinc-300 dark:text-zinc-700" />
        ),
    },
    {
      key: "name",
      header: t("columns.name"),
      accessor: (row) =>
        row.type === "status" ? (
          <Input
            variant="inline"
            size="sm"
            aria-label={t("nameLabel")}
            maxLength={255}
            value={row.status.name}
            onFocus={() => {
              nameBeforeEdit.current = row.status.name
            }}
            onChange={(event) => previewName(row.status.id, event.target.value)}
            onBlur={(event) => {
              const name = event.target.value.trim() || nameBeforeEdit.current
              if (name === nameBeforeEdit.current) {
                previewName(row.status.id, name)
                return
              }
              void notify(saveName(row.status.id, name))
            }}
          />
        ) : (
          <Input
            form={NEW_STATUS_FORM_ID}
            size="sm"
            autoFocus
            aria-label={t("nameLabel")}
            placeholder={t("nameLabel")}
            maxLength={255}
            value={draft?.name ?? ""}
            onChange={(event) => setDraft((current) => current && { ...current, name: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setDraft(null)
              }
            }}
          />
        ),
    },
    {
      key: "kind",
      header: t("columns.kind"),
      accessor: (row) => {
        if (row.type === "draft") {
          return (
            <div className="w-36">
              <Select
                id="new-status-kind"
                size="sm"
                value={draft?.kind}
                onChange={(value) => setDraft((current) => current && { ...current, kind: value as IssueStatusKind })}
                options={ISSUE_STATUS_KINDS.map((kind) => ({ value: kind, label: kindLabel(kind) }))}
              />
            </div>
          )
        }
        const { status } = row
        if (status.issueCount > 0) {
          return (
            <span
              title={t("kindLocked")}
              className="flex h-8 w-36 items-center gap-2 rounded-lg border border-black/8 bg-black/5 px-3 text-sm text-zinc-600 dark:border-white/[.145] dark:bg-white/5 dark:text-zinc-400"
            >
              {kindLabel(status.kind)}
              <Lock size={12} role="img" aria-label={t("kindLocked")} className="ml-auto shrink-0" />
            </span>
          )
        }
        return (
          <div className="w-36">
            <Select
              id={`status-kind-${status.id}`}
              size="sm"
              value={status.kind}
              onChange={(value) => void notify(changeKind(status.id, value as IssueStatusKind))}
              options={ISSUE_STATUS_KINDS.map((kind) => ({
                value: kind,
                label: kindLabel(kind),
                disabled: kind !== status.kind && !canChangeKind(statuses, status, kind),
              }))}
            />
          </div>
        )
      },
    },
    {
      key: "issues",
      header: t("columns.issues"),
      accessor: (row) =>
        row.type === "status" ? (
          <span className="tabular-nums">{format.number(row.status.issueCount)}</span>
        ) : (
          <span className="text-xs">{t("newStatus")}</span>
        ),
    },
    {
      key: "actions",
      header: "",
      accessor: (row) => {
        if (row.type === "draft") {
          return (
            <div className="flex justify-end">
              <Button type="submit" form={NEW_STATUS_FORM_ID} size="sm" disabled={!draft?.name.trim()}>
                {t("add")}
              </Button>
            </div>
          )
        }
        const { status } = row
        const deletable = canDeleteStatus(statuses, status)
        return (
          <div className="flex justify-end">
            {/* a disabled button gets no hover, so its wrapper explains why */}
            <span title={deletable ? undefined : t("deleteRequired")}>
              <Button
                variant="secondary"
                size="sm"
                disabled={!deletable}
                onClick={() => setDeleting(status)}
              >
                {t("delete")}
              </Button>
            </span>
          </div>
        )
      },
    },
  ]

  const rows: Row[] = [
    ...statuses.map((status): Row => ({ type: "status", status })),
    ...(draft ? [{ type: "draft" } as const] : []),
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-64 flex-1 flex-col gap-1">
          <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("title")}</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("description", { department: department.name })}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={Plus}
          disabled={draft !== null}
          onClick={() => setDraft({ name: "", kind: "OPEN" })}
        >
          {t("addStatus")}
        </Button>
      </div>

      <form id={NEW_STATUS_FORM_ID} noValidate onSubmit={submitDraft} className="hidden" />
      {loading ? (
        showLoadingSkeleton && <Skeleton count={4} />
      ) : error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
      ) : (
        <div onDragOver={handleDragOver} onDrop={(event) => event.preventDefault()}>
          <Table
            columns={columns}
            data={rows}
            rowKey={(row) => (row.type === "status" ? row.status.id : "draft")}
          />
        </div>
      )}

      <div className="grid gap-2.5 sm:grid-cols-3">
        {ISSUE_STATUS_KINDS.map((kind) => (
          <p key={kind} className={`rounded-xl p-3 text-sm leading-snug ${LEGEND_CLASSES[kind]}`}>
            {t.rich(`legend.${kind}`, { b: (chunks) => <b className="font-semibold">{chunks}</b> })}
          </p>
        ))}
      </div>
      <p className="text-xs text-zinc-600 dark:text-zinc-400">{t("rules")}</p>

      {deleting && (
        <DeleteStatusModal
          key={deleting.id}
          open
          onClose={() => setDeleting(null)}
          status={deleting}
          issueCount={deleting.issueCount}
          otherStatuses={statuses.filter((status) => status.id !== deleting.id)}
          onConfirm={(moveToId) => {
            void notify(deleteStatus(deleting.id, moveToId))
            setDeleting(null)
          }}
        />
      )}
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}

export default DepartmentStatusesPage
