"use client"

import { useId, useRef, useState } from "react"
import { MoreHorizontal, PanelRight, Pencil, Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { Input } from "@/app/_components/input/Input"
import { Menu } from "@/app/_components/menu/Menu"
import { ALVY_PANEL_BUTTON } from "@/app/_lib/assistant/panel-card"

// Like the toggle of Alvy's open history panel.
const ICON_BUTTON = `text-[#a1a1aa]! outline-none focus-visible:ring-2 focus-visible:ring-[#f5d33b]/60 ${ALVY_PANEL_BUTTON}`

const MAX_TITLE_LENGTH = 120

type AlvyActivityHeaderProps = {
  title: string
  onRename: (title: string) => void
  onDelete: () => void
  /** Without it, there's no toggle: no panel, or a closed one, which has its own. */
  onTogglePanel?: () => void
  panelOpen: boolean
}

/** Above an activity's conversation: its name, its actions and the toggle of the panel beside it. Dark-only. */
export const AlvyActivityHeader = ({ title, onRename, onDelete, onTogglePanel, panelOpen }: AlvyActivityHeaderProps) => {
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
    <header className="relative z-10 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#1f1f23] pr-3 pl-6">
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
        : <h2 className="min-w-0 truncate text-[15px] font-semibold text-[#f4f4f5]">{title}</h2>}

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
        {onTogglePanel && (
          <Button
            variant="ghost"
            size="sm"
            square
            icon={PanelRight}
            aria-label={panelOpen ? t("closePanel") : t("openPanel")}
            aria-expanded={panelOpen}
            onClick={onTogglePanel}
            className={ICON_BUTTON}
          />
        )}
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
