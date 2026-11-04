"use client"

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react"
import { ChevronDown, Search } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Input } from "@/app/_components/input/Input"
import type { MenuItem } from "@/app/_components/menu/Menu"

type SearchableFilterChipProps = {
  /** The trigger's id; the search field and the list build theirs from it. */
  id: string
  /** The filter and its current value, e.g. "Project: all". */
  label: string
  /** The filter's options; the search narrows them as you type. */
  items: MenuItem[]
  /** Clears the filter: first in the list, hidden while searching. */
  allItem?: MenuItem
  searchPlaceholder: string
  /** Follows what's typed, for options loaded from a server; called with "" on close. */
  onSearch?: (query: string) => void
}

/**
 * A `FilterChip` for long lists: same trigger, with a search field above its options. Options
 * narrow at once on what's already loaded, so Enter never picks one that doesn't match. Follows
 * the WAI-ARIA combobox pattern: focus stays in the field, arrow keys move the active option.
 */
export const SearchableFilterChip = ({ id, label, items, allItem, searchPlaceholder, onSearch }: SearchableFilterChipProps) => {
  const t = useTranslations("select")
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const listId = `${id}-listbox`
  const optionId = (index: number) => `${id}-option-${index}`

  const normalizedQuery = query.trim().toLowerCase()
  const shownItems = normalizedQuery
    ? items.filter((item) => item.label.toLowerCase().includes(normalizedQuery))
    : [...(allItem ? [allItem] : []), ...items]
  // Loaded options can shrink under the highlighted one.
  const active = Math.min(activeIndex, shownItems.length - 1)

  const close = useCallback(() => {
    setOpen(false)
    setQuery("")
    setActiveIndex(0)
    onSearch?.("")
  }, [onSearch])

  const focusTrigger = () =>
    containerRef.current?.querySelector<HTMLButtonElement>(`#${CSS.escape(id)}`)?.focus()

  const pick = (item: MenuItem) => {
    close()
    focusTrigger()
    item.onSelect()
  }

  useEffect(() => {
    if (!open) {
      return
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        close()
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [open, close])

  const moveActive = (index: number) => {
    setActiveIndex(index)
    document.getElementById(optionId(index))?.scrollIntoView({ block: "nearest" })
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const last = shownItems.length - 1
    if (event.key === "Escape") {
      event.preventDefault()
      close()
      focusTrigger()
    } else if (event.key === "Tab") {
      close()
    } else if (event.key === "Enter") {
      event.preventDefault()
      if (shownItems[active]) {
        pick(shownItems[active])
      }
    } else if (event.key === "ArrowDown" && last >= 0) {
      event.preventDefault()
      moveActive(active === last ? 0 : active + 1)
    } else if (event.key === "ArrowUp" && last >= 0) {
      event.preventDefault()
      moveActive(active <= 0 ? last : active - 1)
    }
  }

  return (
    <div ref={containerRef} className="relative inline-flex">
      <Button
        id={id}
        variant="secondary"
        size="sm"
        icon={ChevronDown}
        iconPosition="right"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {label}
      </Button>
      {open && (
        <div className="absolute top-full left-0 z-30 mt-1 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-black/8 bg-white p-1 shadow-lg dark:border-line dark:bg-surface">
          <Input
            id={`${id}-search`}
            size="sm"
            autoFocus
            role="combobox"
            aria-label={searchPlaceholder}
            aria-expanded
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={shownItems.length > 0 ? optionId(active) : undefined}
            autoComplete="off"
            placeholder={searchPlaceholder}
            prepend={<Search size={14} aria-hidden="true" />}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
              onSearch?.(event.target.value)
            }}
            onKeyDown={handleKeyDown}
          />
          <div id={listId} role="listbox" aria-label={label} className="mt-1 max-h-60 overflow-auto">
            {shownItems.length === 0 && (
              <p className="px-2.5 py-1.5 text-sm text-zinc-500 dark:text-zinc-400">{t("noResults")}</p>
            )}
            {shownItems.map((item, index) => (
              <button
                key={item.id}
                id={optionId(index)}
                type="button"
                role="option"
                aria-selected={index === active}
                tabIndex={-1}
                onClick={() => pick(item)}
                onMouseMove={() => setActiveIndex(index)}
                className={`block w-full cursor-pointer truncate rounded-md px-2.5 py-1.5 text-left text-sm text-black outline-none dark:text-zinc-50 ${
                  index === active ? "bg-black/5 dark:bg-white/10" : ""
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
