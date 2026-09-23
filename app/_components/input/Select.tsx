import { ReactNode, useEffect, useRef, useState } from "react"
import { ChevronDown } from "lucide-react"
import { useTranslations } from "next-intl"
import { FieldChrome } from "./FieldChrome"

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
  label?: ReactNode
  description?: string
  caption?: ReactNode
  error?: boolean | ReactNode
  placeholder?: string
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

export const Select = ({
  id,
  options,
  value,
  onChange,
  size = "md",
  label,
  description,
  caption,
  error,
  placeholder,
  disabled,
  required,
  omitRequiredStar,
  showSelectedSubtitle = false,
}: SelectProps) => {
  const t = useTranslations("select")
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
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
          type="button"
          id={id}
          disabled={disabled}
          onClick={() => setOpen((v) => !v)}
          className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-left outline-none transition-colors duration-150 disabled:cursor-not-allowed disabled:bg-black/5 dark:bg-black dark:disabled:bg-white/5 ${
            SIZE_CLASSES[size]
          } ${
            hasError
              ? "border-red-400 hover:border-red-500 dark:border-red-800 dark:hover:border-red-700"
              : "border-black/8 hover:border-black/20 dark:border-white/[.145] dark:hover:border-white/30"
          }`}
        >
          <span className={`truncate ${selected ? "text-black dark:text-zinc-50" : "text-zinc-400 dark:text-zinc-600"}`}>
            {selected?.label ?? placeholder ?? t("placeholder")}
            {selected?.subtitle && showSelectedSubtitle && (
              <span className="ml-1.5 text-zinc-400 italic dark:text-zinc-600">{selected.subtitle}</span>
            )}
          </span>
          <ChevronDown size={16} className={`shrink-0 text-zinc-400 transition-transform dark:text-zinc-600 ${open ? "rotate-180" : ""}`} />
        </button>

        {open && (
          <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-black/8 bg-white py-1 shadow-lg dark:border-white/[.145] dark:bg-black">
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
