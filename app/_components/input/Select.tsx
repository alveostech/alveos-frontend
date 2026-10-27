import { ReactNode, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react"
import { ChevronDown } from "lucide-react"
import { useTranslations } from "next-intl"
import { FieldChrome, fieldSurfaceClasses, type FieldVariant } from "./FieldChrome"

export type SelectSize = "sm" | "md" | "lg"

export type SelectOption = {
  value: string
  label: ReactNode
  subtitle?: ReactNode
  disabled?: boolean
  /** What a `searchable` Select matches and shows once picked; defaults to `label` when it's a string. */
  searchText?: string
}

type SelectProps = {
  id: string
  options: SelectOption[]
  value?: string
  onChange?: (value: string) => void
  size?: SelectSize
  variant?: FieldVariant
  label?: ReactNode
  description?: string
  caption?: ReactNode
  error?: boolean | ReactNode
  placeholder?: string
  /** Muted text shown before the selected value inside the trigger, e.g. "Department:" for a filter. */
  prefix?: ReactNode
  disabled?: boolean
  required?: boolean
  omitRequiredStar?: boolean
  showSelectedSubtitle?: boolean
  /** The trigger becomes a text field that filters the options as you type, for long lists. */
  searchable?: boolean
}

const searchTextOf = (option: SelectOption) => option.searchText ?? (typeof option.label === "string" ? option.label : "")

const SIZE_CLASSES: Record<SelectSize, string> = {
  sm: "h-8 text-sm",
  md: "h-9 text-sm",
  lg: "h-11 text-base",
}

// Space between the trigger and the open list, in px (Tailwind's `1`).
const LIST_GAP = 4

export const Select = ({
  id,
  options,
  value,
  onChange,
  size = "md",
  variant = "default",
  label,
  description,
  caption,
  error,
  placeholder,
  prefix,
  disabled,
  required,
  omitRequiredStar,
  showSelectedSubtitle = false,
  searchable = false,
}: SelectProps) => {
  const t = useTranslations("select")
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const containerRef = useRef<HTMLDivElement>(null)
  // The button, or the search field's box when `searchable`: the list lines up with it.
  const triggerRef = useRef<HTMLElement | null>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const hasError = !!error
  const listId = `${id}-listbox`
  const selected = options.find((option) => option.value === value)
  const normalizedQuery = query.trim().toLowerCase()
  const shownOptions = searchable && normalizedQuery
    ? options.filter((option) => searchTextOf(option).toLowerCase().includes(normalizedQuery))
    : options

  const close = () => {
    setOpen(false)
    setQuery("")
  }

  const pick = (option: SelectOption) => {
    if (option.disabled) {
      return
    }
    onChange?.(option.value)
    close()
  }

  const handleSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      // pick the first match instead of submitting the surrounding form
      e.preventDefault()
      const first = shownOptions.find((option) => !option.disabled)
      if (open && first) {
        pick(first)
      }
    } else if (e.key === "Tab") {
      close()
    }
  }

  useEffect(() => {
    if (!open) {
      return
    }

    const handlePointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
        setQuery("")
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        setQuery("")
      }
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open])

  // The list opens in the top layer (a popover), so a scrolling or `overflow-hidden`
  // ancestor — e.g. a Modal's body — can't clip it. It's no longer positioned relative
  // to the trigger, so it's placed against the trigger's viewport rect instead: below it,
  // or above when there's more room there. Runs before paint, so it never shows misplaced.
  useLayoutEffect(() => {
    const trigger = triggerRef.current
    const list = listRef.current
    if (!open || !trigger || !list) {
      return
    }

    // Re-placed as a search narrows the list; already shown by then.
    if (!list.matches(":popover-open")) {
      list.showPopover()
    }

    const place = () => {
      const rect = trigger.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const openAbove = spaceBelow < list.offsetHeight + LIST_GAP && rect.top > spaceBelow
      list.style.left = `${rect.left}px`
      list.style.width = `${rect.width}px`
      list.style.top = openAbove
        ? `${rect.top - list.offsetHeight - LIST_GAP}px`
        : `${rect.bottom + LIST_GAP}px`
    }

    place()
    // capture: also catches scrolling inside any ancestor, not just the page
    window.addEventListener("scroll", place, true)
    window.addEventListener("resize", place)
    return () => {
      window.removeEventListener("scroll", place, true)
      window.removeEventListener("resize", place)
    }
  }, [open, shownOptions.length])

  const triggerClasses = `flex w-full items-center justify-between gap-2 rounded-lg border text-left outline-none transition-colors duration-150 ${
    SIZE_CLASSES[size]
  } ${
    variant === "inline"
      ? `px-2 ${fieldSurfaceClasses(variant, hasError)}`
      : `bg-white px-3 dark:bg-black ${
          hasError
            ? "border-red-400 hover:border-red-500 dark:border-red-800 dark:hover:border-red-700"
            : "border-black/8 hover:border-black/20 dark:border-white/[.145] dark:hover:border-white/30"
        }`
  }`

  return (
    <FieldChrome
      id={id}
      label={label}
      description={description}
      caption={caption}
      error={error}
      required={required}
      omitRequiredStar={omitRequiredStar}
    >
      <div ref={containerRef} className="relative">
        {searchable ? (
          <div
            ref={(element) => {
              triggerRef.current = element
            }}
            className={`${triggerClasses} focus-within:border-black/30 has-disabled:cursor-not-allowed has-disabled:bg-black/5 dark:focus-within:border-white/30 dark:has-disabled:bg-white/5`}
          >
            <input
              id={id}
              type="text"
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              aria-autocomplete="list"
              autoComplete="off"
              disabled={disabled}
              // Closed, it shows the picked option; open, what's typed, with the pick as the hint.
              value={open ? query : selected ? searchTextOf(selected) : ""}
              placeholder={open && selected ? searchTextOf(selected) : (placeholder ?? t("placeholder"))}
              onFocus={() => setOpen(true)}
              onClick={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value)
                setOpen(true)
              }}
              onKeyDown={handleSearchKeyDown}
              className="h-full min-w-0 flex-1 bg-transparent text-black outline-none placeholder:text-zinc-400 disabled:cursor-not-allowed dark:text-zinc-50 dark:placeholder:text-zinc-600"
            />
            <ChevronDown
              size={16}
              aria-hidden="true"
              className={`shrink-0 text-zinc-400 transition-[rotate] dark:text-zinc-600 ${open ? "rotate-180" : ""}`}
            />
          </div>
        ) : (
          <button
            ref={(element) => {
              triggerRef.current = element
            }}
            type="button"
            id={id}
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className={`group/select ${triggerClasses} disabled:cursor-not-allowed disabled:bg-black/5 dark:disabled:bg-white/5 ${
              variant === "inline" ? "disabled:cursor-default disabled:bg-transparent dark:disabled:bg-transparent" : ""
            }`}
          >
            <span className={`truncate ${selected ? "text-black dark:text-zinc-50" : "text-zinc-400 dark:text-zinc-600"}`}>
              {prefix && <span className="mr-1.5 text-zinc-500 dark:text-zinc-400">{prefix}</span>}
              {selected?.label ?? placeholder ?? t("placeholder")}
              {selected?.subtitle && showSelectedSubtitle && (
                <span className="ml-1.5 text-zinc-400 italic dark:text-zinc-600">{selected.subtitle}</span>
              )}
            </span>
            <ChevronDown
              size={16}
              aria-hidden="true"
              className={`shrink-0 text-zinc-400 transition-[rotate,opacity] dark:text-zinc-600 ${open ? "rotate-180" : ""} ${
                variant === "inline" ? `group-disabled/select:hidden ${open ? "" : "opacity-0 group-hover/select:opacity-100 group-focus-visible/select:opacity-100"}` : ""
              }`}
            />
          </button>
        )}

        {open && (
          // `inset-auto` drops the popover's default `inset: 0`; `place()` sets top/left/width
          <ul
            ref={listRef}
            id={listId}
            popover="manual"
            className="fixed inset-auto max-h-60 overflow-auto rounded-lg border border-black/8 bg-white py-1 shadow-lg dark:border-white/[.145] dark:bg-black">
            {shownOptions.length === 0 && (
              <li className="px-3 py-2 text-sm text-zinc-500">{t("noResults")}</li>
            )}
            {shownOptions.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  disabled={option.disabled}
                  onClick={() => pick(option)}
                  className={`flex w-full flex-col items-start px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:text-zinc-400 dark:disabled:text-zinc-600 ${
                    option.value === value
                      ? "bg-black/5 font-medium text-black dark:bg-white/10 dark:text-zinc-50"
                      : "text-black hover:bg-black/5 dark:text-zinc-50 dark:hover:bg-white/10"
                  }`}
                >
                  <span>{option.label}</span>
                  {option.subtitle && (
                    <span className="text-xs text-zinc-400 italic dark:text-zinc-600">{option.subtitle}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </FieldChrome>
  )
}
