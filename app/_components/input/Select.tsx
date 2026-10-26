import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react"
import { ChevronDown } from "lucide-react"
import { useTranslations } from "next-intl"
import { FieldChrome, fieldSurfaceClasses, type FieldVariant } from "./FieldChrome"

export type SelectSize = "sm" | "md" | "lg"

export type SelectOption = {
  value: string
  label: ReactNode
  subtitle?: ReactNode
  disabled?: boolean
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
}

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
}: SelectProps) => {
  const t = useTranslations("select")
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const hasError = !!error
  const selected = options.find((option) => option.value === value)

  useEffect(() => {
    if (!open) {
      return
    }

    const handlePointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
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

    list.showPopover()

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
  }, [open])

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
        <button
          ref={triggerRef}
          type="button"
          id={id}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`group/select flex w-full items-center justify-between gap-2 rounded-lg border text-left outline-none transition-colors duration-150 disabled:cursor-not-allowed disabled:bg-black/5 dark:disabled:bg-white/5 ${
            SIZE_CLASSES[size]
          } ${
            variant === "inline"
              ? `px-2 disabled:cursor-default disabled:bg-transparent dark:disabled:bg-transparent ${fieldSurfaceClasses(variant, hasError)}`
              : `bg-white px-3 dark:bg-black ${
                  hasError
                    ? "border-red-400 hover:border-red-500 dark:border-red-800 dark:hover:border-red-700"
                    : "border-black/8 hover:border-black/20 dark:border-white/[.145] dark:hover:border-white/30"
                }`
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

        {open && (
          // `inset-auto` drops the popover's default `inset: 0`; `place()` sets top/left/width
          <ul
            ref={listRef}
            popover="manual"
            className="fixed inset-auto max-h-60 overflow-auto rounded-lg border border-black/8 bg-white py-1 shadow-lg dark:border-white/[.145] dark:bg-black">
            {options.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  disabled={option.disabled}
                  onClick={() => {
                    if (option.disabled) {
                      return
                    }
                    onChange?.(option.value)
                    setOpen(false)
                  }}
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
