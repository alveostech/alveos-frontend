"use client"

import { FormEvent, KeyboardEvent, useEffect } from "react"
import { Search } from "lucide-react"
import { useTranslations } from "next-intl"
import { Input, InputSize } from "@/app/_components/input/Input"
import { isTypingTarget } from "@/app/_lib/shortcuts/is-typing"

type SearchBarProps = {
  /** Required — associates the label and lets the keyboard shortcut focus the field. */
  id: string
  value?: string
  onChange?: (value: string) => void
  onSubmit?: (value: string) => void
  placeholder?: string
  size?: InputSize
  label?: string
  /** Shows the / badge and binds that key to focus the field (⌘K / Ctrl K opens the dashboard's command palette). */
  shortcut?: boolean
  className?: string
}

export const SearchBar = ({
  id,
  value,
  onChange,
  onSubmit,
  placeholder,
  size = "md",
  label,
  shortcut = true,
  className,
}: SearchBarProps) => {
  const t = useTranslations("searchBar")
  const fieldPlaceholder = placeholder ?? t("placeholder")

  useEffect(() => {
    if (!shortcut) {
      return
    }
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      // Not while typing (a slash is a slash), nor under an open dialog, which has the keyboard to itself.
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target) || document.querySelector("dialog[open]")) {
        return
      }
      event.preventDefault()
      // Looked up by id rather than through a ref: `Input` spreads its props
      // onto the native element but does not type a `ref` prop.
      const field = document.getElementById(id) as HTMLInputElement | null
      field?.focus()
      field?.select()
    }
    window.addEventListener("keydown", handleShortcut)
    return () => window.removeEventListener("keydown", handleShortcut)
  }, [id, shortcut])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const field = event.currentTarget.elements.namedItem(id) as HTMLInputElement | null
    onSubmit?.(value ?? field?.value ?? "")
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.currentTarget.blur()
    }
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={className}>
      <Input
        id={id}
        name={id}
        type="search"
        autoComplete="off"
        size={size}
        label={label}
        aria-label={label ? undefined : fieldPlaceholder}
        placeholder={fieldPlaceholder}
        value={value}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        onKeyDown={handleKeyDown}
        prepend={<Search className="size-4" />}
        append={
          shortcut ? (
            <kbd className="pointer-events-none rounded border border-black/8 px-1.5 py-0.5 font-sans text-[11px] leading-none text-zinc-500 select-none dark:border-white/[.145] dark:text-zinc-400">
              /
            </kbd>
          ) : undefined
        }
        // `pr-10!` overrides the `pr-9` the base Input applies for a plain icon
        // append — the shortcut badge is a little wider than an icon. The second class
        // drops WebKit's native clear button, which would overlap the badge.
        className={`[&::-webkit-search-cancel-button]:hidden ${shortcut ? "pr-10!" : ""}`}
      />
    </form>
  )
}
