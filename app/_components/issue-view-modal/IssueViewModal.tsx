"use client"

import { useState, type FormEvent } from "react"
import {
  Calendar,
  Flag,
  Folder,
  Heart,
  Tag,
  Target,
  Trash2,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { MultiSelectSearchable } from "@/app/_components/input/MultiSelectSearchable"
import { RadioGroup } from "@/app/_components/input/RadioGroup"
import { Select } from "@/app/_components/input/Select"
import { ISSUE_PRIORITIES, ISSUE_STATUSES, type IssuePriority, type IssueStatus } from "@/app/_lib/issues/types"
import {
  EMPTY_VIEW_FILTER,
  VIEW_DUE_OPTIONS,
  viewFilterFromQuery,
  viewFilterToQuery,
  type ViewDue,
  type ViewFilter,
} from "@/app/_lib/issues/view-filter"
import {
  VIEW_ICONS,
  type CustomView,
  type CustomViewLayout,
  type SegmentId,
  type ViewIcon,
} from "@/app/_lib/issues/views"

export const VIEW_ICON_COMPONENTS: Record<ViewIcon, LucideIcon> = {
  calendar: Calendar,
  target: Target,
  flag: Flag,
  bolt: Zap,
  folder: Folder,
  tag: Tag,
  star: Heart,
  people: Users,
}

const FORM_ID = "issue-view-form"
const LAYOUTS: CustomViewLayout[] = ["status", "priority", "split"]
// The Select's value for "no filter on this field".
const ANY = "any"
const DUE_CHOICES = [ANY, ...VIEW_DUE_OPTIONS] as const

const newViewId = () => `view-${Date.now().toString(36)}`

type Template = { key: "thisMonth" | "thisWeek" | "overdue" | "openBugs" | "blank", icon: ViewIcon, query: string, layout: CustomViewLayout }

const TEMPLATES: Template[] = [
  { key: "thisMonth", icon: "calendar", query: "due:month", layout: "status" },
  { key: "thisWeek", icon: "target", query: "due:week", layout: "split" },
  { key: "overdue", icon: "flag", query: "due:overdue", layout: "split" },
  { key: "openBugs", icon: "bolt", query: "label:bug", layout: "priority" },
  { key: "blank", icon: "folder", query: "", layout: "status" },
]

export type IssueViewDraft = Pick<CustomView, "query" | "layout"> & Partial<Pick<CustomView, "name" | "icon">>

type IssueViewModalProps = {
  open: boolean
  onClose: () => void
  /** The view being edited; `null` creates a new one. */
  view: CustomView | null
  /** Starting values for a new view, e.g. the current search. */
  initial?: IssueViewDraft
  /** How many open issues a filter matches, shown live under the fields. */
  countOpen: (query: string) => number
  /** Team members, for the assignee field. */
  team: string[]
  /** Label names, for the labels field. */
  labels: string[]
  onSave: (view: CustomView) => void
  onDelete: (id: string) => void
}

/** Creates or edits a saved view: a name, an icon, a filter and a layout. */
export const IssueViewModal = ({ open, onClose, view, initial, countOpen, team, labels, onSave, onDelete }: IssueViewModalProps) => {
  const t = useTranslations("issueViewModal")
  const tStatus = useTranslations("issueFields.status")
  const tPriority = useTranslations("issueFields.priority")
  const [name, setName] = useState("")
  const [icon, setIcon] = useState<ViewIcon>("calendar")
  const [filter, setFilter] = useState<ViewFilter>(EMPTY_VIEW_FILTER)
  const [layout, setLayout] = useState<CustomViewLayout>("status")
  const [segment, setSegment] = useState<SegmentId>("open")
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [showErrors, setShowErrors] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName(view?.name ?? initial?.name ?? "")
      setIcon(view?.icon ?? initial?.icon ?? "calendar")
      setFilter(viewFilterFromQuery(view?.query ?? initial?.query ?? "", team, labels))
      setLayout(view?.layout ?? initial?.layout ?? "status")
      setSegment(view?.segment ?? "open")
      setConfirmingDelete(false)
      setShowErrors(false)
    }
  }

  const query = viewFilterToQuery(filter)
  const updateFilter = (patch: Partial<ViewFilter>) => setFilter((current) => ({ ...current, ...patch }))

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setShowErrors(true)
      return
    }
    onSave({
      id: view?.id ?? newViewId(),
      name: name.trim(),
      icon,
      query,
      layout,
      segment,
    })
  }

  const footer = confirmingDelete ? (
    <div className="flex w-full flex-wrap items-center gap-2">
      <span className="mr-auto text-sm text-red-600 dark:text-red-400">{t("deleteQuestion", { name: view?.name ?? "" })}</span>
      <Button variant="secondary" onClick={() => setConfirmingDelete(false)}>
        {t("keep")}
      </Button>
      <Button variant="danger" icon={Trash2} onClick={() => view && onDelete(view.id)}>
        {t("deleteConfirm")}
      </Button>
    </div>
  ) : (
    <div className="flex w-full flex-wrap items-center gap-2">
      {view && (
        <Button variant="secondary" icon={Trash2} className="mr-auto text-red-600! dark:text-red-400!" onClick={() => setConfirmingDelete(true)}>
          {t("delete")}
        </Button>
      )}
      <Button variant="secondary" className={view ? "" : "ml-auto"} onClick={onClose}>
        {t("cancel")}
      </Button>
      <Button type="submit" form={FORM_ID}>
        {view ? t("save") : t("create")}
      </Button>
    </div>
  )

  return (
    <Modal open={open} onClose={onClose} size="lg" title={view ? t("editTitle") : t("createTitle")} description={t("description")} footer={footer}>
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        {!view && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">{t("startFrom")}</span>
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map((template) => (
                <Button
                  key={template.key}
                  size="sm"
                  variant="secondary"
                  icon={VIEW_ICON_COMPONENTS[template.icon]}
                  onClick={() => {
                    if (template.key !== "blank") {
                      setName(t(`templates.${template.key}`))
                    }
                    setIcon(template.icon)
                    setFilter(viewFilterFromQuery(template.query, team, labels))
                    setLayout(template.layout)
                  }}
                >
                  {t(`templates.${template.key}`)}
                </Button>
              ))}
            </div>
          </div>
        )}

        <Input
          id="issue-view-name"
          label={t("name")}
          placeholder={t("namePlaceholder")}
          required
          maxLength={40}
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={showErrors && !name.trim() ? t("nameRequired") : undefined}
        />

        <div className="flex flex-col gap-2">
          <span id="issue-view-icon-label" className="text-sm font-medium">
            {t("icon")}
          </span>
          <div role="group" aria-labelledby="issue-view-icon-label" className="flex flex-wrap gap-1.5">
            {VIEW_ICONS.map((item) => (
              <Button
                key={item}
                size="md"
                variant={icon === item ? "primary" : "secondary"}
                square
                icon={VIEW_ICON_COMPONENTS[item]}
                aria-pressed={icon === item}
                aria-label={t(`icons.${item}`)}
                title={t(`icons.${item}`)}
                onClick={() => setIcon(item)}
              />
            ))}
          </div>
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-medium">{t("filters")}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <MultiSelectSearchable
              id="issue-view-status"
              label={t("status")}
              placeholder={t("anyStatus")}
              options={ISSUE_STATUSES.map((item) => ({ value: item, label: tStatus(item) }))}
              values={filter.statuses}
              onChange={(values) => updateFilter({ statuses: values as IssueStatus[] })}
            />
            <MultiSelectSearchable
              id="issue-view-priority"
              label={t("priority")}
              placeholder={t("anyPriority")}
              options={ISSUE_PRIORITIES.map((item) => ({ value: item, label: tPriority(item) }))}
              values={filter.priorities}
              onChange={(values) => updateFilter({ priorities: values as IssuePriority[] })}
            />
            <MultiSelectSearchable
              id="issue-view-labels"
              label={t("labels")}
              placeholder={t("anyLabel")}
              options={labels.map((item) => ({ value: item, label: item }))}
              values={filter.labels}
              onChange={(values) => updateFilter({ labels: values })}
            />
            <Select
              id="issue-view-assignee"
              label={t("assignee")}
              value={filter.assignee ?? ANY}
              onChange={(value) => updateFilter({ assignee: value === ANY ? null : value })}
              options={[
                { value: ANY, label: t("assignees.any") },
                { value: "@me", label: t("assignees.me") },
                { value: "@none", label: t("assignees.none") },
                ...team.map((name) => ({ value: name, label: name })),
              ]}
            />
            <Select
              id="issue-view-due"
              label={t("due")}
              value={filter.due ?? ANY}
              onChange={(value) => updateFilter({ due: value === ANY ? null : (value as ViewDue) })}
              options={DUE_CHOICES.map((item) => ({ value: item, label: t(`dueOptions.${item}`) }))}
            />
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400" aria-live="polite">
            {t("matches", { count: countOpen(query) })}
            {filter.rest && ` ${t("keptFilters")}`}
          </p>
        </fieldset>

        <RadioGroup
          name="issue-view-layout"
          label={t("layout")}
          value={layout}
          onChange={(value) => setLayout(value as CustomViewLayout)}
          items={LAYOUTS.map((item) => ({
            value: item,
            label: t(`layouts.${item}.name`),
            caption: t(`layouts.${item}.description`),
          }))}
        />
      </form>
    </Modal>
  )
}
