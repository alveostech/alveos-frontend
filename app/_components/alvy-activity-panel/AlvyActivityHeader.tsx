"use client"

import { useId, useRef, useState } from "react"
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { Input } from "@/app/_components/input/Input"
import { Menu } from "@/app/_components/menu/Menu"
import { ALVY_PANEL_BUTTON } from "@/app/_lib/assistant/panel-card"

// Like the toggle of Alvy's open history panel.
const ICON_BUTTON = `text-fg-muted! outline-none focus-visible:ring-2 focus-visible:ring-accent-line/60 ${ALVY_PANEL_BUTTON}`

const MAX_TITLE_LENGTH = 120

type AlvyActivityHeaderProps = {
  title: string
  onRename: (title: string) => void
  onDelete: () => void
}

/** Above an activity's conversation: its name and its actions. The panel beside it has its own toggle. Dark-only. */
export const AlvyActivityHeader = ({ title, onRename, onDelete }: AlvyActivityHeaderProps) => {
  const t = useTranslations("alvyActivity")
  const menuId = useId()
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  // Escape leaves the field without saving, and leaving the field saves.
  const cancelled = useRef(false)

  const finishEditing = (value: string) => {
    const next = value.trim()
    if (!cancelled.current && next && next !== title) {
      onRename(next)
    }
    cancelled.current = false
    setEditing(false)
  }

  return (
    // The line under it stops short of the panels on either side, clear of their edge toggles (16px in);
    // the title and the menu button line up with its ends.
    <header className="relative z-10 flex h-14 shrink-0 items-center justify-between gap-3 px-6 after:pointer-events-none after:absolute after:inset-x-6 after:bottom-0 after:h-px after:bg-surface-2 dark:after:bg-[#1f1f23]">
      {editing
        ? (
          <div className="min-w-0 flex-1">
            <Input
              size="sm"
              autoFocus
              defaultValue={title}
              maxLength={MAX_TITLE_LENGTH}
              aria-label={t("renameLabel")}
              onFocus={(event) => event.target.select()}
              onBlur={(event) => finishEditing(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.currentTarget.blur()
                }
                if (event.key === "Escape") {
                  cancelled.current = true
                  event.currentTarget.blur()
                }
              }}
            />
          </div>
        )
        : <h2 className="min-w-0 truncate text-[15px] font-semibold text-fg">{title}</h2>}

      <div className="flex shrink-0 items-center gap-1">
        <Menu
          id={menuId}
          align="end"
          trigger={{ variant: "ghost", size: "sm", square: true, icon: MoreHorizontal, "aria-label": t("actions"), className: ICON_BUTTON }}
          items={[
            { id: "rename", label: t("rename"), icon: Pencil, onSelect: () => setEditing(true) },
            { id: "delete", label: t("delete"), icon: Trash2, danger: true, onSelect: () => setConfirmingDelete(true) },
          ]}
        />
      </div>

      <ConfirmModal
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        onConfirm={onDelete}
        title={t("deleteTitle")}
        confirmLabel={t("delete")}
        confirmIcon={Trash2}
        variant="danger"
      >
        {t("deleteBody", { title })}
      </ConfirmModal>
    </header>
  )
}
