"use client"

import { useRef, useState, type DragEvent, type FormEvent } from "react"
import { ChevronDown, ChevronRight, GripVertical, Lock, Plus } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { AddCustomFieldModal } from "@/app/_components/add-custom-field-modal/AddCustomFieldModal"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { Input } from "@/app/_components/input/Input"
import { IssueTypeBadge } from "@/app/_components/issue-fields/IssueTypeBadge"
import { Table, type TableColumn } from "@/app/_components/table/Table"
import {
  hasOptions,
  useDepartmentIssueTypes,
  type CustomField,
} from "@/app/_lib/issues/use-department-issue-types"
import { NUMERIC_DATE } from "@/i18n/config"
import { useDepartment } from "../../department-context"

const NEW_OPTION_FORM_ID = "new-option-form"
const DELETE_BUTTON_CLASSES = "text-red-700 dark:text-red-400"

/** A department's custom fields: shared by its issue types, archived once in use, deleted only when never filled in. */
const DepartmentCustomFieldsPage = () => {
  const t = useTranslations("department.settings.customFields")
  const tFieldKind = useTranslations("customFieldKinds")
  const format = useFormatter()
  const { department } = useDepartment()
  const {
    issueTypes,
    fields,
    fieldSaveFailed,
    addField,
    renameField,
    saveFieldName,
    archiveField,
    restoreField,
    deleteField,
    addOption,
    renameOption,
    saveOptionName,
    setOptionArchived,
    deleteOption,
    moveOption,
    saveOptionPosition,
  } = useDepartmentIssueTypes(department.id)

  const activeFields = fields.filter((field) => field.archivedAt === null)
  const archivedFields = fields.filter((field) => field.archivedAt !== null)
  const deletableFields = activeFields.filter((field) => field.issueCount === 0)

  // The first select field starts open, so its options show.
  const [expanded, setExpanded] = useState<Set<number>>(
    () => new Set(activeFields.filter((field) => hasOptions(field.kind)).slice(0, 1).map((field) => field.id)),
  )
  const [addFieldKey, setAddFieldKey] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<CustomField | null>(null)
  const [newOption, setNewOption] = useState<{ fieldId: number, name: string } | null>(null)
  const [draggingOption, setDraggingOption] = useState<{ fieldId: number, optionId: number } | null>(null)
  // The name a field or option had when its input got focus, restored if it's left empty.
  const nameBeforeEdit = useRef("")

  const toggleExpanded = (fieldId: number) =>
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(fieldId)) {
        next.delete(fieldId)
      } else {
        next.add(fieldId)
      }
      return next
    })

  const submitNewOption = (event: FormEvent) => {
    event.preventDefault()
    const name = newOption?.name.trim()
    if (!newOption || !name) {
      return
    }
    void addOption(newOption.fieldId, name)
    setNewOption({ fieldId: newOption.fieldId, name: "" })
  }

  // Options reorder live while one is dragged over another of the same field.
  const handleOptionDragOver = (event: DragEvent, field: CustomField) => {
    if (draggingOption?.fieldId !== field.id) {
      return
    }
    event.preventDefault()
    const row = (event.target as Element).closest<HTMLElement>("[data-option-index]")
    const index = Number(row?.dataset.optionIndex)
    const activeOptions = field.options.filter((option) => !option.archived)
    if (row && activeOptions[index]?.id !== draggingOption.optionId) {
      moveOption(field.id, draggingOption.optionId, index)
    }
  }

  const usedBy = (field: CustomField) =>
    issueTypes.filter((issueType) =>
      !issueType.archived && issueType.fields.some((config) => config.fieldId === field.id && config.used))

  const renderOptions = (field: CustomField) => {
    const activeOptions = field.options.filter((option) => !option.archived)
    const archivedOptions = field.options.filter((option) => option.archived)
    const lastActive = activeOptions.length <= 1

    return (
      <div className="flex flex-wrap items-start gap-5 pl-6">
        <div
          className="flex max-w-md min-w-72 flex-1 flex-col gap-0.5"
          onDragOver={(event) => handleOptionDragOver(event, field)}
          onDrop={(event) => event.preventDefault()}
        >
          <span className="px-2 py-1 text-xs text-zinc-600 dark:text-zinc-400">{t("optionsTitle")}</span>
          {activeOptions.map((option, index) => (
            <div key={option.id} data-option-index={index} className="flex items-center gap-2 rounded-md px-2 py-0.5">
              <span
                draggable
                role="img"
                aria-label={t("reorderOption", { name: option.name })}
                title={t("reorderOption", { name: option.name })}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move"
                  event.dataTransfer.setData("text/plain", String(option.id))
                  const optionRow = event.currentTarget.parentElement
                  if (optionRow) {
                    event.dataTransfer.setDragImage(optionRow, 16, 16)
                  }
                  setDraggingOption({ fieldId: field.id, optionId: option.id })
                }}
                onDragEnd={() => {
                  void saveOptionPosition(field.id, option.id)
                  setDraggingOption(null)
                }}
                className="flex cursor-grab text-zinc-400 active:cursor-grabbing dark:text-zinc-600"
              >
                <GripVertical size={14} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <Input
                  variant="inline"
                  size="sm"
                  aria-label={t("optionName")}
                  maxLength={255}
                  value={option.name}
                  onFocus={() => {
                    nameBeforeEdit.current = option.name
                  }}
                  onChange={(event) => renameOption(field.id, option.id, event.target.value)}
                  onBlur={(event) => {
                    const name = event.target.value.trim() || nameBeforeEdit.current
                    renameOption(field.id, option.id, name)
                    if (name !== nameBeforeEdit.current) {
                      void saveOptionName(field.id, option.id, name)
                    }
                  }}
                />
              </div>
              <span className="shrink-0 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                {t("optionIssues", { count: option.issueCount })}
              </span>
              {/* a disabled button gets no hover, so its wrapper explains why */}
              <span title={lastActive ? t("lastOption") : undefined}>
                {option.issueCount > 0 ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={lastActive}
                    onClick={() => void setOptionArchived(field.id, option.id, true)}
                  >
                    {t("archive")}
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={lastActive}
                    className={DELETE_BUTTON_CLASSES}
                    onClick={() => void deleteOption(field.id, option.id)}
                  >
                    {t("delete")}
                  </Button>
                )}
              </span>
            </div>
          ))}
          {archivedOptions.map((option) => (
            <div key={option.id} className="flex items-center gap-2 rounded-md px-2 py-0.5 text-sm text-zinc-500">
              <GripVertical size={14} aria-hidden="true" className="text-zinc-300 dark:text-zinc-700" />
              <span className="flex min-w-0 flex-1 items-center gap-1.5 px-2">
                <span className="truncate">{option.name}</span>
                <span className="rounded border border-black/12 px-1 text-[11px] dark:border-white/20">{t("archivedTag")}</span>
              </span>
              <span className="shrink-0 text-xs">{t("optionKeep", { count: option.issueCount })}</span>
              <Button variant="secondary" size="sm" onClick={() => void setOptionArchived(field.id, option.id, false)}>
                {t("restore")}
              </Button>
            </div>
          ))}
          {newOption?.fieldId === field.id ? (
            <form id={NEW_OPTION_FORM_ID} onSubmit={submitNewOption} className="flex items-center gap-2 px-2 py-1">
              <div className="min-w-0 flex-1">
                <Input
                  size="sm"
                  autoFocus
                  aria-label={t("optionName")}
                  placeholder={t("optionName")}
                  maxLength={255}
                  value={newOption.name}
                  onChange={(event) => setNewOption({ fieldId: field.id, name: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setNewOption(null)
                    }
                  }}
                />
              </div>
              <Button type="submit" size="sm" disabled={!newOption.name.trim()}>
                {t("add")}
              </Button>
            </form>
          ) : (
            <div>
              <Button variant="ghost" size="sm" icon={Plus} onClick={() => setNewOption({ fieldId: field.id, name: "" })}>
                {t("addOption")}
              </Button>
            </div>
          )}
        </div>
        <div className="flex min-w-56 flex-1 flex-col gap-2 pt-1.5 text-xs text-zinc-600 dark:text-zinc-400">
          <span className="flex items-center gap-2">
            <Lock size={14} aria-hidden="true" className="shrink-0" />
            {t("kindLocked")}
          </span>
          <span>{t("renameNote")}</span>
        </div>
      </div>
    )
  }

  const columns: TableColumn<CustomField>[] = [
    {
      key: "field",
      header: t("columns.field"),
      accessor: (field) => (
        <div className="flex min-w-48 items-center gap-1">
          {hasOptions(field.kind) ? (
            <button
              type="button"
              aria-expanded={expanded.has(field.id)}
              aria-label={t(expanded.has(field.id) ? "hideOptions" : "showOptions", { name: field.name })}
              onClick={() => toggleExpanded(field.id)}
              className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-zinc-500 hover:bg-black/5 dark:hover:bg-white/10"
            >
              {expanded.has(field.id) ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
            </button>
          ) : (
            <span className="size-6 shrink-0" />
          )}
          <Input
            variant="inline"
            size="sm"
            aria-label={t("nameLabel")}
            maxLength={255}
            value={field.name}
            className="font-medium"
            onFocus={() => {
              nameBeforeEdit.current = field.name
            }}
            onChange={(event) => renameField(field.id, event.target.value)}
            onBlur={(event) => {
              const name = event.target.value.trim() || nameBeforeEdit.current
              renameField(field.id, name)
              if (name !== nameBeforeEdit.current) {
                void saveFieldName(field.id, name)
              }
            }}
          />
        </div>
      ),
    },
    {
      key: "kind",
      header: t("columns.kind"),
      accessor: (field) => <span className="text-xs whitespace-nowrap">{tFieldKind(field.kind)}</span>,
    },
    {
      key: "usedBy",
      header: t("columns.usedBy"),
      accessor: (field) => {
        const types = usedBy(field)
        return types.length === 0 ? (
          <span className="text-xs">{t("noType")}</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {types.map((issueType) => (
              <IssueTypeBadge key={issueType.id} color={issueType.color}>{issueType.name}</IssueTypeBadge>
            ))}
          </div>
        )
      },
    },
    {
      key: "issues",
      header: t("columns.issues"),
      accessor: (field) => <span className="tabular-nums">{format.number(field.issueCount)}</span>,
    },
    {
      key: "actions",
      header: "",
      accessor: (field) => (
        <div className="flex justify-end">
          {field.issueCount > 0 ? (
            <span title={t("archiveHint")}>
              <Button variant="secondary" size="sm" onClick={() => void archiveField(field.id)}>
                {t("archive")}
              </Button>
            </span>
          ) : (
            <Button variant="secondary" size="sm" className={DELETE_BUTTON_CLASSES} onClick={() => setDeleting(field)}>
              {t("delete")}
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-64 flex-1 flex-col gap-1">
          <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("title")}</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("description", { department: department.name })}</p>
        </div>
        <Button variant="secondary" size="sm" icon={Plus} onClick={() => setAddFieldKey(Date.now())}>
          {t("addField")}
        </Button>
      </div>

      {fieldSaveFailed && <Callout tone="warning">{t("saveError")}</Callout>}

      <div className="flex flex-col gap-2">
        <div className="overflow-x-auto">
          <Table
            columns={columns}
            data={activeFields}
            rowKey={(field) => field.id}
            emptyMessage={t("noFields")}
            rowDetail={(field) => (hasOptions(field.kind) && expanded.has(field.id) ? renderOptions(field) : null)}
            rowAppearance={(field) => ({ tone: hasOptions(field.kind) && expanded.has(field.id) ? "accent" : "default" })}
          />
        </div>
        {deletableFields.map((field) => (
          <p key={field.id} className="text-xs text-zinc-600 dark:text-zinc-400">
            {t("deletableNote", { name: field.name })}
          </p>
        ))}
      </div>

      {archivedFields.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">
            {t("archivedTitle", { count: archivedFields.length })}
          </h3>
          {archivedFields.map((field) => (
            <div
              key={field.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-black/20 px-3 py-2.5 text-sm text-zinc-600 dark:border-white/20 dark:text-zinc-400"
            >
              <span className="min-w-56 flex-1">
                {t.rich("archivedRow", {
                  name: field.name,
                  kind: tFieldKind(field.kind),
                  date: format.dateTime(new Date(field.archivedAt ?? ""), NUMERIC_DATE),
                  count: field.issueCount,
                  b: (chunks) => <b className="font-medium text-zinc-800 dark:text-zinc-200">{chunks}</b>,
                })}
              </span>
              <Button variant="secondary" size="sm" onClick={() => void restoreField(field.id)}>
                {t("restore")}
              </Button>
            </div>
          ))}
        </section>
      )}

      {addFieldKey !== null && (
        <AddCustomFieldModal
          key={addFieldKey}
          open
          onClose={() => setAddFieldKey(null)}
          onAdd={(name, kind) => {
            void addField(name, kind)
            setAddFieldKey(null)
          }}
        />
      )}

      <ConfirmModal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) {
            void deleteField(deleting.id)
          }
          setDeleting(null)
        }}
        title={t("deleteModal.title", { name: deleting?.name ?? "" })}
        confirmLabel={t("deleteModal.confirm")}
        variant="danger"
      >
        <p>{t("deleteModal.body")}</p>
      </ConfirmModal>
    </div>
  )
}

export default DepartmentCustomFieldsPage
