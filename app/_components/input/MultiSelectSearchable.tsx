import { ReactNode, useEffect, useRef, useState, type KeyboardEvent } from "react"
import { X } from "lucide-react"
import { useTranslations } from "next-intl"
import { FieldChrome } from "./FieldChrome"

export type MultiSelectOption = {
  value: string
  /** Plain text: it's what the search matches against. */
  label: string
  subtitle?: string
}

type MultiSelectSearchableProps = {
  id: string
  options: MultiSelectOption[]
  values: string[]
  onChange: (values: string[]) => void
  label?: ReactNode
  description?: string
  caption?: ReactNode
  error?: boolean | ReactNode
  placeholder?: string
  disabled?: boolean
  required?: boolean
  omitRequiredStar?: boolean
  /** Offers to add what's typed as a new value (e.g. a new label), when no option has that name. */
  creatable?: boolean
}

/**
 * Picks several values from a list by typing to filter it — the chosen ones show as chips.
 * Same click-outside/Escape dropdown behaviour as `Select`. With `creatable`, what's typed can
 * be added as a new value: it becomes its own label.
 */
export const MultiSelectSearchable = ({
  id,
  options,
  values,
  onChange,
  label,
  description,
  caption,
  error,
  placeholder,
  disabled,
  required,
  omitRequiredStar,
  creatable = false,
}: MultiSelectSearchableProps) => {
  const t = useTranslations("multiSelectSearchable")
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const hasError = !!error
  const listboxId = `${id}-listbox`

  // a created value has no option: it shows as itself
  const selected = values.flatMap((value) => {
    const found = options.filter((option) => option.value === value)
    return found.length === 0 && creatable ? [{ value, label: value }] : found
  })
  const trimmedQuery = query.trim()
  const normalizedQuery = trimmedQuery.toLowerCase()
  const matches = options.filter((option) =>
    !values.includes(option.value)
    && (option.label.toLowerCase().includes(normalizedQuery)
      || !!option.subtitle?.toLowerCase().includes(normalizedQuery)),
  )
  const isTaken = (candidate: { value: string, label: string }) =>
    candidate.label.toLowerCase() === normalizedQuery || candidate.value.toLowerCase() === normalizedQuery
  const canCreate = creatable && trimmedQuery !== "" && !options.some(isTaken) && !selected.some(isTaken)

  useEffect(() => {
    if (!open) {
      return
    }

    const handlePointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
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

  const add = (value: string) => {
    onChange([...values, value])
    setQuery("")
    inputRef.current?.focus()
  }

  const remove = (value: string) => onChange(values.filter((v) => v !== value))

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      // pick the first match instead of submitting the surrounding form
      e.preventDefault()
      if (matches[0]) {
        add(matches[0].value)
      } else if (canCreate) {
        add(trimmedQuery)
      }
    } else if (e.key === "Backspace" && query === "" && values.length > 0) {
      remove(values[values.length - 1])
    }
  }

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
        <div
          className={`flex min-h-9 w-full flex-wrap items-center gap-1 rounded-lg border bg-white px-1.5 py-1 transition-colors duration-150 dark:bg-black ${
            disabled ? "cursor-not-allowed bg-black/5 dark:bg-white/5" : ""
          } ${
            hasError
              ? "border-red-400 hover:border-red-500 dark:border-red-800 dark:hover:border-red-700"
              : "border-black/8 hover:border-black/20 focus-within:border-black/30 dark:border-white/[.145] dark:hover:border-white/30"
          }`}
        >
          {selected.map((option) => (
            <span
              key={option.value}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-black/8 bg-black/[.03] pr-0.5 pl-2 text-sm text-black dark:border-white/[.145] dark:bg-white/[.04] dark:text-zinc-50"
            >
              {option.label}
              <button
                type="button"
                disabled={disabled}
                onClick={() => remove(option.value)}
                aria-label={t("remove", { label: option.label })}
                className="grid size-5 cursor-pointer place-items-center rounded text-zinc-500 hover:bg-black/5 disabled:cursor-not-allowed dark:hover:bg-white/10"
              >
                <X size={12} />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            id={id}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-autocomplete="list"
            autoComplete="off"
            disabled={disabled}
            value={query}
            placeholder={selected.length === 0 ? (placeholder ?? t("placeholder")) : undefined}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleInputKeyDown}
            className="h-6 min-w-24 flex-1 bg-transparent px-1 text-sm text-black outline-none placeholder:text-zinc-400 disabled:cursor-not-allowed dark:text-zinc-50 dark:placeholder:text-zinc-600"
          />
        </div>

        {open && !disabled && (
          <ul
            id={listboxId}
            role="listbox"
            aria-multiselectable="true"
            className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-black/8 bg-white py-1 shadow-lg dark:border-white/[.145] dark:bg-black"
          >
            {matches.length === 0 && !canCreate && (
              <li className="px-3 py-2 text-sm text-zinc-500">{t("noResults")}</li>
            )}
            {matches.map((option) => (
              <li key={option.value} role="option" aria-selected="false">
                <button
                  type="button"
                  onClick={() => add(option.value)}
                  className="flex w-full items-baseline gap-2 px-3 py-2 text-left text-sm text-black hover:bg-black/5 dark:text-zinc-50 dark:hover:bg-white/10"
                >
                  <span>{option.label}</span>
                  {option.subtitle && (
                    <span className="text-xs text-zinc-400 dark:text-zinc-600">{option.subtitle}</span>
                  )}
                </button>
              </li>
            ))}
            {canCreate && (
              <li role="option" aria-selected="false">
                <button
                  type="button"
                  onClick={() => add(trimmedQuery)}
                  className="flex w-full px-3 py-2 text-left text-sm text-black hover:bg-black/5 dark:text-zinc-50 dark:hover:bg-white/10"
                >
                  {t("create", { value: trimmedQuery })}
                </button>
              </li>
            )}
          </ul>
        )}
      </div>
    </FieldChrome>
  )
}
