"use client"

import { useState, type DragEvent } from "react"
import Link from "next/link"
import { Check, GripVertical, Plus, Save } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import { Switch } from "@/app/_components/input/Switch"
import { PriorityBar } from "@/app/_components/issue-fields/PriorityBar"
import {
  ISSUE_TYPE_SWATCH_CLASSES,
  IssueTypeColorPicker,
} from "@/app/_components/issue-type-color-picker/IssueTypeColorPicker"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Table, type TableColumn } from "@/app/_components/table/Table"
import { useToast } from "@/app/_components/toast/Toast"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { useUnsavedChanges } from "@/app/_hooks/use-unsaved-changes"
import {
  useDepartmentIssueTypes,
  type CustomField,
  type IssueTypeConfig,
  type IssueTypeField,
} from "@/app/_lib/issues/use-department-issue-types"
import { ISSUE_PRIORITIES, type IssuePriority } from "@/app/_lib/issues/types"
import { useDepartment } from "../../department-context"

type SlaTarget = "firstResponse" | "resolution"

type FieldRow = { field: CustomField, config: IssueTypeField }

const SECTION_TITLE_CLASSES = "text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400"

/** A department's issue types: pick one on the left, edit it on the right. */
const DepartmentIssueTypesPage = () => {
  const t = useTranslations("department.settings.issueTypes")
  const tPriority = useTranslations("issuePriority")
  const tFieldKind = useTranslations("customFieldKinds")
  const format = useFormatter()
  const { department } = useDepartment()
  const { issueTypes, loading, error, fields, addIssueType, saveIssueType, setArchived } = useDepartmentIssueTypes(department.id)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)
  const { show: showToast } = useToast()

  const activeTypes = issueTypes.filter((issueType) => !issueType.archived)
  const archivedTypes = issueTypes.filter((issueType) => issueType.archived)

  const [selectedId, setSelectedId] = useState<number | null>(null)
  // Unsaved edits to the selected type; null while there are none.
  const [draft, setDraft] = useState<IssueTypeConfig | null>(null)
  // What to do once the user agrees to drop unsaved edits.
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [saved, setSaved] = useState(false)
  const [draggingFieldId, setDraggingFieldId] = useState<number | null>(null)

  const selected: IssueTypeConfig | undefined =
    issueTypes.find((issueType) => issueType.id === selectedId) ?? activeTypes[0] ?? issueTypes[0]
  // Unsaved edits to a type: closing the tab asks first (switching type already does, below).
  useUnsavedChanges(draft !== null && selected !== undefined && JSON.stringify(draft) !== JSON.stringify(selected))
  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }
  if (!selected) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }
  const current = draft ?? selected
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(selected)

  const edit = (change: Partial<IssueTypeConfig>) => setDraft({ ...current, ...change })

  const resetEditor = () => {
    setDraft(null)
    setShowErrors(false)
    setSaved(false)
  }

  const guard = (action: () => void) => {
    if (dirty) {
      setPendingAction(() => action)
      return
    }
    action()
  }

  const select = (id: number) => {
    if (id === selected.id) {
      return
    }
    guard(() => {
      setSelectedId(id)
      resetEditor()
    })
  }

  // Type names are unique in a department: "New type", then "New type 2", ...
  const freeTypeName = () => {
    const taken = new Set(issueTypes.map((issueType) => issueType.name))
    let name = t("defaultName")
    for (let number = 2; taken.has(name); number++) {
      name = t("defaultNameNumbered", { number })
    }
    return name
  }

  const createType = () =>
    guard(() => {
      void addIssueType(freeTypeName()).then((id) => {
        if (id === null) {
          showToast(t("saveError"))
          return
        }
        setSelectedId(id)
        resetEditor()
      })
    })

  const trimmedName = current.name.trim()
  const nameError = trimmedName === "" ? t("nameRequired") : null
  const slaInvalid = current.sla && ISSUE_PRIORITIES.some((priority) =>
    current.slaTargets[priority].firstResponse < 1 || current.slaTargets[priority].resolution < 1)

  const save = () => {
    if (nameError || slaInvalid) {
      setShowErrors(true)
      return
    }
    // a refused save keeps the draft, so nothing typed is lost
    void saveIssueType({ ...current, name: trimmedName }).then((ok) => {
      if (!ok) {
        showToast(t("saveError"))
        return
      }
      setDraft(null)
      setShowErrors(false)
      setSaved(true)
      window.setTimeout(() => setSaved(false), 2000)
    })
  }

  const toggleArchived = () => {
    const archived = !selected.archived
    void setArchived(selected.id, archived).then((ok) => {
      if (!ok) {
        showToast(t("saveError"))
      }
    })
    setDraft((currentDraft) => currentDraft && { ...currentDraft, archived })
  }

  // Requester: one type per department. The public page creates the saved holder, so it stays on.
  const requesterHolder = issueTypes.find((issueType) => issueType.requester && issueType.id !== current.id)
  const requesterLocked = current.requester ? selected.requester : requesterHolder !== undefined
  const requesterDescription = current.requester
    ? t("requesterOwn", { department: department.name })
    : requesterHolder
      ? t("requesterTaken", { type: requesterHolder.name })
      : t("requesterOff")

  const archiveBlockedReason = selected.archived
    ? null
    : selected.requester
      ? t("archiveRequester")
      : activeTypes.length <= 1
        ? t("archiveLast")
        : null

  const setSlaTarget = (priority: IssuePriority, target: SlaTarget, value: string) =>
    edit({
      slaTargets: {
        ...current.slaTargets,
        [priority]: { ...current.slaTargets[priority], [target]: Math.max(0, Math.round(Number(value) || 0)) },
      },
    })

  const setFieldConfig = (fieldId: number, change: Partial<IssueTypeField>) =>
    edit({
      fields: current.fields.map((config) => {
        if (config.fieldId !== fieldId) {
          return config
        }
        const next = { ...config, ...change }
        // an unused field can't be required
        return next.used ? next : { ...next, required: false }
      }),
    })

  // Field rows reorder live while one is dragged over them.
  const handleFieldDragOver = (event: DragEvent) => {
    if (draggingFieldId === null) {
      return
    }
    event.preventDefault()
    const row = (event.target as Element).closest("tbody > tr")
    if (!row?.parentElement) {
      return
    }
    const index = Array.from(row.parentElement.children).indexOf(row)
    if (index < 0 || current.fields[index]?.fieldId === draggingFieldId) {
      return
    }
    const moving = current.fields.find((config) => config.fieldId === draggingFieldId)
    if (!moving) {
      return
    }
    const rest = current.fields.filter((config) => config.fieldId !== draggingFieldId)
    edit({ fields: [...rest.slice(0, index), moving, ...rest.slice(index)] })
  }

  const slaColumns: TableColumn<IssuePriority>[] = [
    {
      key: "priority",
      header: t("slaColumns.priority"),
      accessor: (priority) => (
        <span className="flex items-center gap-2 text-black dark:text-zinc-50">
          <PriorityBar priority={priority} size="sm" decorative />
          {tPriority(`values.${priority}`)}
        </span>
      ),
    },
    ...(["firstResponse", "resolution"] as const).map((target): TableColumn<IssuePriority> => ({
      key: target,
      header: t(`slaColumns.${target}`),
      accessor: (priority) => (
        <div className="w-28">
          <Input
            type="number"
            size="sm"
            min={1}
            step={1}
            aria-label={t(`${target}Hours`, { priority: tPriority(`values.${priority}`) })}
            value={current.slaTargets[priority][target]}
            onChange={(event) => setSlaTarget(priority, target, event.target.value)}
            error={showErrors && current.slaTargets[priority][target] < 1}
            append={t("hours")}
          />
        </div>
      ),
    })),
  ]

  const fieldRows: FieldRow[] = current.fields.flatMap((config) => {
    const field = fields.find((candidate) => candidate.id === config.fieldId)
    return field ? [{ field, config }] : []
  })

  const fieldColumns: TableColumn<FieldRow>[] = [
    {
      key: "handle",
      header: "",
      accessor: ({ field }) => (
        <span
          draggable
          role="img"
          aria-label={t("reorder", { name: field.name })}
          title={t("reorder", { name: field.name })}
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = "move"
            event.dataTransfer.setData("text/plain", String(field.id))
            const tableRow = event.currentTarget.closest("tr")
            if (tableRow) {
              event.dataTransfer.setDragImage(tableRow, 16, 16)
            }
            setDraggingFieldId(field.id)
          }}
          onDragEnd={() => setDraggingFieldId(null)}
          className="flex cursor-grab text-zinc-500 active:cursor-grabbing dark:text-zinc-600"
        >
          <GripVertical size={16} aria-hidden="true" />
        </span>
      ),
    },
    {
      key: "field",
      header: t("fieldColumns.field"),
      accessor: ({ field, config }) => (
        <span className={config.used ? "text-black dark:text-zinc-50" : "text-zinc-500"}>{field.name}</span>
      ),
    },
    {
      key: "kind",
      header: t("fieldColumns.kind"),
      accessor: ({ field }) => <span className="text-xs">{tFieldKind(field.kind)}</span>,
    },
    {
      key: "used",
      header: t("fieldColumns.used"),
      accessor: ({ field, config }) => (
        <Checkbox
          id={`issue-type-field-used-${field.id}`}
          aria-label={t("usedLabel", { field: field.name })}
          checked={config.used}
          onChange={(event) => setFieldConfig(field.id, { used: event.target.checked })}
        />
      ),
    },
    {
      key: "required",
      header: t("fieldColumns.required"),
      accessor: ({ field, config }) => (
        <Checkbox
          id={`issue-type-field-required-${field.id}`}
          aria-label={t("requiredLabel", { field: field.name })}
          checked={config.required}
          disabled={!config.used}
          onChange={(event) => setFieldConfig(field.id, { required: event.target.checked })}
        />
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
      <div className="flex w-full shrink-0 flex-col gap-1 lg:w-56">
        {activeTypes.map((issueType) => {
          const active = issueType.id === selected.id
          return (
            <button
              key={issueType.id}
              type="button"
              aria-current={active ? "true" : undefined}
              onClick={() => select(issueType.id)}
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
                active
                  ? "border-black/12 bg-black/4 font-medium text-black dark:border-white/20 dark:bg-white/10 dark:text-zinc-50"
                  : "border-transparent text-zinc-700 hover:bg-black/4 dark:text-zinc-300 dark:hover:bg-white/5"
              }`}
            >
              <span aria-hidden="true" className={`size-3 shrink-0 rounded ${ISSUE_TYPE_SWATCH_CLASSES[issueType.color]}`} />
              <span className="min-w-0 flex-1 truncate">{issueType.name}</span>
              <span className="font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400">
                {format.number(issueType.issueCount)}
              </span>
            </button>
          )
        })}
        <Button variant="secondary" size="sm" icon={Plus} onClick={createType} className="mt-1.5">
          {t("newType")}
        </Button>
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 px-1 pt-2 text-xs text-zinc-600 dark:text-zinc-400">
          {archivedTypes.length === 0 ? (
            t("archivedNone")
          ) : (
            <>
              <span>{t("archived")}</span>
              {archivedTypes.map((issueType) => (
                <button
                  key={issueType.id}
                  type="button"
                  aria-current={issueType.id === selected.id ? "true" : undefined}
                  onClick={() => select(issueType.id)}
                  className="cursor-pointer underline hover:text-black aria-current:font-medium aria-current:text-black dark:hover:text-zinc-50 dark:aria-current:text-zinc-50"
                >
                  {issueType.name}
                </button>
              ))}
            </>
          )}
        </div>
      </div>

      <section
        aria-label={current.name}
        className="flex min-w-0 flex-1 flex-col gap-5 rounded-xl border border-black/8 p-5 dark:border-white/[.145]"
      >
        {selected.archived && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("archivedNotice")}</p>
        )}
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-56 flex-1">
            <Input
              id="issue-type-name"
              label={t("name")}
              required
              maxLength={255}
              autoComplete="off"
              value={current.name}
              onChange={(event) => edit({ name: event.target.value })}
              error={showErrors && nameError}
            />
          </div>
          <IssueTypeColorPicker name="issue-type-color" value={current.color} onChange={(color) => edit({ color })} />
        </div>

        <div className="flex flex-col gap-4 border-t border-black/8 pt-5 dark:border-white/[.145]">
          <h3 className={SECTION_TITLE_CLASSES}>{t("behaviour")}</h3>
          <Switch
            label={t("requester")}
            description={requesterDescription}
            checked={current.requester}
            disabled={requesterLocked}
            onChange={(requester) => edit({ requester })}
          />
          <Switch
            label={t("publicReplies")}
            description={t("publicRepliesDescription")}
            checked={current.publicReplies}
            onChange={(publicReplies) => edit({ publicReplies })}
          />
          <Switch
            label={t("sla")}
            description={t("slaDescription")}
            checked={current.sla}
            onChange={(sla) => edit({ sla })}
          />
          {current.sla && (
            <div className="overflow-x-auto">
              <Table columns={slaColumns} data={[...ISSUE_PRIORITIES]} rowKey={(priority) => priority} />
            </div>
          )}
          {showErrors && slaInvalid && (
            <p className="text-sm text-red-600 dark:text-red-400">{t("slaInvalid")}</p>
          )}
        </div>

        <div className="flex flex-col gap-4 border-t border-black/8 pt-5 dark:border-white/[.145]">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <h3 className={SECTION_TITLE_CLASSES}>{t("fields")}</h3>
            </div>
            <Link
              href={`/dashboard/departments/${department.id}/settings/custom-fields`}
              className="text-xs text-zinc-600 underline hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
            >
              {t("manageFields", { department: department.name })}
            </Link>
          </div>
          <div onDragOver={handleFieldDragOver} onDrop={(event) => event.preventDefault()}>
            <Table
              columns={fieldColumns}
              data={fieldRows}
              rowKey={({ field }) => field.id}
              emptyMessage={t("noFields")}
            />
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">{t("fieldsNote")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-black/8 pt-5 dark:border-white/[.145]">
          {/* a disabled button gets no hover, so its wrapper explains why */}
          <span title={archiveBlockedReason ?? (selected.archived ? undefined : t("archiveHint"))}>
            <Button variant="secondary" size="sm" disabled={archiveBlockedReason !== null} onClick={toggleArchived}>
              {selected.archived ? t("restore") : t("archive")}
            </Button>
          </span>
          <span className="flex-1" />
          <Button variant="secondary" size="sm" disabled={!dirty} onClick={resetEditor}>
            {t("discard")}
          </Button>
          <Button size="sm" icon={saved ? Check : Save} disabled={!dirty && !saved} onClick={save}>
            {saved ? t("saved") : t("save")}
          </Button>
        </div>
      </section>

      <ConfirmModal
        open={pendingAction !== null}
        onClose={() => setPendingAction(null)}
        onConfirm={() => {
          pendingAction?.()
          setPendingAction(null)
        }}
        title={t("discardModal.title")}
        confirmLabel={t("discardModal.confirm")}
        variant="danger"
      >
        <p>{t("discardModal.body", { name: selected.name })}</p>
      </ConfirmModal>
    </div>
  )
}

export default DepartmentIssueTypesPage
