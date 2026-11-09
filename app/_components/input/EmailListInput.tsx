"use client"

import { useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react"
import { X } from "lucide-react"
import { useTranslations } from "next-intl"
import { FieldChrome } from "./FieldChrome"

// Same check the browser does for type="email"
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Commas, semicolons and whitespace separate addresses in a pasted list.
const SEPARATORS = /[\s,;]+/

const CHIP_CLASSES = {
  default: "border-black/8 bg-black/[.03] text-black dark:border-white/[.145] dark:bg-white/[.04] dark:text-zinc-50",
  warning: "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-300",
  error: "border-red-300 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400",
}

type EmailListInputProps = {
  id: string
  values: string[]
  onChange: (values: string[]) => void
  /** Marks an address that's valid but worth a second look, e.g. outside the organisation's domain. */
  isWarning?: (email: string) => boolean
  label?: ReactNode
  caption?: ReactNode
  error?: boolean | ReactNode
  required?: boolean
  placeholder?: string
  disabled?: boolean
}

/**
 * Several email addresses, one chip each. Enter, comma, space or leaving the field turns
 * the typed text into a chip; a pasted list becomes one chip per address. Addresses that
 * don't look like an email show in red, duplicates are dropped.
 */
export const EmailListInput = ({
  id,
  values,
  onChange,
  isWarning,
  label,
  caption,
  error,
  required,
  placeholder,
  disabled,
}: EmailListInputProps) => {
  const t = useTranslations("emailListInput")
  const [draft, setDraft] = useState("")

  const add = (text: string) => {
    const known = new Set(values.map((value) => value.toLowerCase()))
    const added = text.split(SEPARATORS).filter((email) => {
      if (!email || known.has(email.toLowerCase())) {
        return false
      }
      known.add(email.toLowerCase())
      return true
    })
    if (added.length > 0) {
      onChange([...values, ...added])
    }
    setDraft("")
  }

  const remove = (email: string) => onChange(values.filter((value) => value !== email))

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === "," || event.key === ";" || event.key === " ") {
      // Enter adds the chip instead of submitting the form
      event.preventDefault()
      add(draft)
    } else if (event.key === "Backspace" && draft === "" && values.length > 0) {
      remove(values[values.length - 1])
    }
  }

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault()
    add(draft + event.clipboardData.getData("text"))
  }

  return (
    <FieldChrome id={id} label={label} caption={caption} error={error} required={required}>
      <div
        className={`flex min-h-9 w-full flex-wrap items-center gap-1 rounded-lg border bg-white px-1.5 py-1 transition-colors duration-150 dark:bg-black ${
          disabled ? "cursor-not-allowed bg-black/5 dark:bg-white/5" : ""
        } ${
          error
            ? "border-red-400 hover:border-red-500 dark:border-red-800 dark:hover:border-red-700"
            : "border-black/8 hover:border-black/20 focus-within:border-black/30 dark:border-white/[.145] dark:hover:border-white/30"
        }`}
      >
        {values.map((email) => {
          const tone = !EMAIL_PATTERN.test(email) ? "error" : isWarning?.(email) ? "warning" : "default"
          return (
            <span
              key={email}
              className={`inline-flex h-6 items-center gap-1 rounded-full border pr-0.5 pl-2.5 text-sm ${CHIP_CLASSES[tone]}`}
            >
              {email}
              <button
                type="button"
                disabled={disabled}
                onClick={() => remove(email)}
                aria-label={t("remove", { email })}
                className="grid size-5 cursor-pointer place-items-center rounded-full opacity-70 hover:bg-black/5 hover:opacity-100 disabled:cursor-not-allowed dark:hover:bg-white/10"
              >
                <X size={12} />
              </button>
            </span>
          )
        })}
        <input
          id={id}
          type="email"
          autoComplete="off"
          disabled={disabled}
          value={draft}
          placeholder={values.length === 0 ? (placeholder ?? t("placeholder")) : t("addMore")}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={() => add(draft)}
          className="h-6 min-w-40 flex-1 bg-transparent px-1 text-sm text-black outline-none placeholder:text-zinc-500 disabled:cursor-not-allowed dark:text-zinc-50 dark:placeholder:text-zinc-600"
        />
      </div>
    </FieldChrome>
  )
}
