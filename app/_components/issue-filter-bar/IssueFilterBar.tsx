"use client"

import { useState, type ReactNode } from "react"
import { Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { FilterChip } from "@/app/_components/filter-chip/FilterChip"
import type { MenuItem } from "@/app/_components/menu/Menu"

export type IssueFilter = {
  id: string
  /** The filter and its current value, e.g. "Priority: any". */
  label: string
  items: MenuItem[]
}

type IssueFilterBarProps = {
  /** Prefixes the chips' ids, so two bars never clash. */
  id: string
  filters: IssueFilter[]
  /** A control before the chips — e.g. the list/board switch. */
  leading?: ReactNode
  /** Extra controls on the right, before "Save view" — e.g. a columns menu. */
  actions?: ReactNode
  /** Off where views can't be saved (e.g. a project's issues): no "Save view" button. */
  canSaveView?: boolean
}

/**
 * The filter row above an issue list or board: one chip per filter, "+ Filter"
 * to add one, and "Save view" on the far right. Both dialogs are still empty.
 */
export const IssueFilterBar = ({ id, filters, leading, actions, canSaveView = true }: IssueFilterBarProps) => {
  const t = useTranslations("issueFilterBar")
  const [addOpen, setAddOpen] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)

  return (
    <div className="flex flex-wrap items-center gap-2">
      {leading && (
        <>
          {leading}
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-black/10 dark:bg-white/15" />
        </>
      )}
      {filters.map((filter) => (
        <FilterChip key={filter.id} id={`${id}-${filter.id}`} label={filter.label} items={filter.items} />
      ))}
      <Button variant="secondary" size="sm" icon={Plus} className="border-dashed" onClick={() => setAddOpen(true)}>
        {t("add")}
      </Button>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        {actions}
        {canSaveView && (
          <Button variant="secondary" size="sm" onClick={() => setSaveOpen(true)}>
            {t("saveView")}
          </Button>
        )}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={t("addTitle")}>
        {null}
      </Modal>
      <Modal open={saveOpen} onClose={() => setSaveOpen(false)} title={t("saveView")}>
        {null}
      </Modal>
    </div>
  )
}
