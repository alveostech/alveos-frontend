"use client"

import { useTranslations } from "next-intl"
import { Modal } from "@/app/_components/dialog/Modal"

export type Shortcut = {
  /** Key badges, e.g. ["Ctrl", "K"]; not translated. */
  keys: string[]
  description: string
}

type ShortcutsModalProps = {
  open: boolean
  onClose: () => void
  shortcuts: Shortcut[]
}

/** Lists a page's keyboard shortcuts. */
export const ShortcutsModal = ({ open, onClose, shortcuts }: ShortcutsModalProps) => {
  const t = useTranslations("shortcutsModal")
  return (
    <Modal open={open} onClose={onClose} title={t("title")}>
      <dl className="flex flex-col divide-y divide-black/8 text-sm dark:divide-white/[.145]">
        {shortcuts.map((shortcut) => (
          <div key={shortcut.keys.join("+")} className="flex items-center gap-4 py-2">
            <dt className="flex w-32 shrink-0 flex-wrap gap-1">
              {shortcut.keys.map((key) => (
                <kbd
                  key={key}
                  className="rounded border border-b-2 border-black/15 px-1.5 font-sans text-xs text-zinc-600 dark:border-white/20 dark:text-zinc-300"
                >
                  {key}
                </kbd>
              ))}
            </dt>
            <dd className="text-zinc-600 dark:text-zinc-400">{shortcut.description}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}
