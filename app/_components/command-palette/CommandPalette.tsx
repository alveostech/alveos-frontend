"use client"

import { useEffect, useId, useState, type ReactNode } from "react"
import { Search } from "lucide-react"
import { useTranslations } from "next-intl"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"

const INPUT_ID = "command-palette-input"

export type CommandPaletteItem = {
  id: string
  label: string
  /** What kind of thing it is, e.g. "View", "Issue", "Command". */
  kind: string
  icon?: ReactNode
  /** Extra detail after the label, e.g. a priority. */
  meta?: ReactNode
  /** A keyboard shortcut badge; not translated. */
  shortcut?: string
  onSelect: () => void
}

type CommandPaletteProps = {
  open: boolean
  onClose: () => void
  /** Returns the items matching what's typed, best first. */
  search: (query: string) => CommandPaletteItem[]
  placeholder?: string
}

/** Jump anywhere by typing: views, records, commands. ↑/↓ to pick, Enter to open. */
export const CommandPalette = ({ open, onClose, search, placeholder }: CommandPaletteProps) => {
  const t = useTranslations("commandPalette")
  const listId = useId()
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const [wasOpen, setWasOpen] = useState(open)

  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setQuery("")
      setActive(0)
    }
  }

  // The dialog focuses its first button (close) on open; typing must go to the search field.
  useEffect(() => {
    if (!open) {
      return
    }
    const frame = requestAnimationFrame(() => document.getElementById(INPUT_ID)?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open])

  const items = open ? search(query) : []
  const activeIndex = Math.min(active, Math.max(0, items.length - 1))

  const run = (item: CommandPaletteItem | undefined) => {
    if (!item) {
      return
    }
    onClose()
    // After the dialog has started closing, so focus moves where the item sends it.
    requestAnimationFrame(item.onSelect)
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title={t("title")} footer={<p className="mr-auto text-xs text-zinc-500">{t("hint")}</p>}>
      <div className="flex flex-col gap-3">
        <Input
          id={INPUT_ID}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={items[activeIndex] ? `${listId}-${activeIndex}` : undefined}
          aria-label={placeholder ?? t("placeholder")}
          placeholder={placeholder ?? t("placeholder")}
          autoComplete="off"
          spellCheck={false}
          prepend={<Search className="size-4" />}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault()
              setActive(Math.min(items.length - 1, activeIndex + 1))
            } else if (event.key === "ArrowUp") {
              event.preventDefault()
              setActive(Math.max(0, activeIndex - 1))
            } else if (event.key === "Enter") {
              event.preventDefault()
              run(items[activeIndex])
            }
          }}
        />
        <ul id={listId} role="listbox" aria-label={t("results")} className="flex max-h-[50dvh] flex-col overflow-y-auto">
          {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-zinc-500">{t("empty", { query })}</li>}
          {items.map((item, index) => (
            <li
              key={item.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onPointerMove={() => setActive(index)}
              onClick={() => run(item)}
              ref={index === activeIndex ? (element) => element?.scrollIntoView({ block: "nearest" }) : undefined}
              className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${
                index === activeIndex ? "bg-black/5 dark:bg-white/10" : ""
              }`}
            >
              {item.icon && <span className="flex w-4 shrink-0 justify-center text-zinc-500">{item.icon}</span>}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.meta}
              {item.shortcut && (
                <kbd className="rounded border border-black/15 px-1.5 font-sans text-[11px] text-zinc-500 dark:border-white/20">
                  {item.shortcut}
                </kbd>
              )}
              <span className="w-16 shrink-0 text-right text-xs text-zinc-500 dark:text-zinc-400">{item.kind}</span>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  )
}
