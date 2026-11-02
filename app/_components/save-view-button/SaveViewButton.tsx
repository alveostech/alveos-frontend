"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import type { AppliedFilter } from "@/app/_components/add-filter-popover/AddFilterPopover"
import { useDescribeFilter } from "@/app/_components/add-filter-popover/use-describe-filter"
import { Button } from "@/app/_components/button/Button"
import { Chip } from "@/app/_components/chip/Chip"
import { Modal } from "@/app/_components/dialog/Modal"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Input } from "@/app/_components/input/Input"
import { RadioCardGroup } from "@/app/_components/input/RadioCardGroup"
import { SegmentedControl } from "@/app/_components/segmented-control/SegmentedControl"
import type { IssueLayout } from "@/app/_lib/issues/types"
import { useIssueFilters } from "@/app/_providers/issue-filters-provider"

const FORM_ID = "save-view-form"

type ViewAudience = "me" | "everyone"

/** What the dialog collects. */
export type SavedViewDraft = {
  name: string
  layout?: IssueLayout
  hiddenColumns: string[]
  shareWith: ViewAudience
}

type SaveViewButtonProps = {
  /** Keeps the view with the filters applied; resolves to whether it worked. Without it, Save only closes the dialog. */
  onSave?: (view: SavedViewDraft & { appliedFilters: AppliedFilter[] }) => boolean | Promise<boolean>
  /** The page's current layout: the view starts from it. Omit where the page has only one. */
  layout?: IssueLayout
  /** The board's columns, all shown at first. */
  columns: { id: string, label: string }[]
  /** Who "Everyone" is: a department's members, or a project's. */
  audience: { kind: "department" | "project", name: string }
  /** The page's chips with a value picked, listed next to the filters added with "+ Filter". */
  activeFilters?: string[]
}

/**
 * "Save view" on an issues tab, and its dialog: name, layout, the filters in use,
 * the columns shown and who can use the view. `onSave` saves it; a refusal keeps
 * the dialog open with an error.
 */
export const SaveViewButton = ({ onSave, layout, columns, audience, activeFilters = [] }: SaveViewButtonProps) => {
  const t = useTranslations("saveView")
  const tLayout = useTranslations("issueLayoutSwitch")
  const describe = useDescribeFilter()
  const { applied } = useIssueFilters()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [viewLayout, setViewLayout] = useState(layout)
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  const [shareWith, setShareWith] = useState<ViewAudience>("me")
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  const openDialog = () => {
    setName("")
    setViewLayout(layout)
    setHidden(new Set())
    setShareWith("me")
    setSaveFailed(false)
    setOpen(true)
  }

  const toggleColumn = (id: string, shown: boolean) =>
    setHidden((current) => {
      const next = new Set(current)
      if (shown) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })

  const canSave = name.trim() !== "" && !saving

  const save = async() => {
    if (!onSave) {
      setOpen(false)
      return
    }
    setSaving(true)
    setSaveFailed(false)
    const saved = await onSave({
      name: name.trim(),
      layout: viewLayout,
      hiddenColumns: [...hidden],
      shareWith,
      appliedFilters: applied,
    })
    setSaving(false)
    if (saved) {
      setOpen(false)
    } else {
      setSaveFailed(true)
    }
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={openDialog}>
        {t("trigger")}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t("title")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" form={FORM_ID} disabled={!canSave} loading={saving}>
              {t("save")}
            </Button>
          </>
        }
      >
        <form
          id={FORM_ID}
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault()
            if (canSave) {
              void save()
            }
          }}
        >
          {saveFailed && <p className="text-sm text-red-600 dark:text-red-400">{t("saveError")}</p>}
          <Input
            id="save-view-name"
            label={t("name")}
            placeholder={t("namePlaceholder")}
            required
            omitRequiredStar
            value={name}
            onChange={(event) => setName(event.target.value)}
          />

          {viewLayout && (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-black dark:text-zinc-50">{t("layout")}</span>
              <SegmentedControl<IssueLayout>
                label={t("layout")}
                size="lg"
                value={viewLayout}
                onChange={setViewLayout}
                items={[
                  { value: "board", label: tLayout("board") },
                  { value: "list", label: tLayout("list") },
                ]}
              />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-black dark:text-zinc-50">{t("filters")}</span>
            {activeFilters.length || applied.length ? (
              <div className="flex flex-wrap gap-1.5">
                {activeFilters.map((label) => (
                  <Chip key={label}>{label}</Chip>
                ))}
                {applied.map((filter) => (
                  <Chip key={filter.field.id}>{describe(filter)}</Chip>
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("noFilters")}</p>
            )}
          </div>

          {columns.length > 0 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium text-black dark:text-zinc-50">{t("columns")}</legend>
              <div className="flex flex-wrap gap-1.5">
                {columns.map((column) => (
                  <span
                    key={column.id}
                    className="rounded-md border border-black/8 bg-black/[.03] px-2 py-1 dark:border-white/[.145] dark:bg-white/[.04]"
                  >
                    <Checkbox
                      id={`save-view-column-${column.id}`}
                      label={column.label}
                      checked={!hidden.has(column.id)}
                      onChange={(event) => toggleColumn(column.id, event.target.checked)}
                    />
                  </span>
                ))}
              </div>
            </fieldset>
          )}

          <RadioCardGroup<ViewAudience>
            name="save-view-audience"
            label={t("audience")}
            value={shareWith}
            onChange={setShareWith}
            columns={1}
            items={[
              { value: "me", label: t("onlyMe"), caption: t("onlyMeCaption") },
              {
                value: "everyone",
                label: t("everyone", { name: audience.name }),
                caption:
                  audience.kind === "department"
                    ? t("everyoneDepartmentCaption", { name: audience.name })
                    : t("everyoneProjectCaption"),
              },
            ]}
          />
        </form>
      </Modal>
    </>
  )
}
