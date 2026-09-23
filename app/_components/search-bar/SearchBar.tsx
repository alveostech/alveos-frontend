"use client"

import { FormEvent, KeyboardEvent, useEffect, useSyncExternalStore } from "react"
import { Search } from "lucide-react"
import { useTranslations } from "next-intl"
import { Input, InputSize } from "@/app/_components/input/Input"

// The platform never changes while the page is open, so there is nothing to
// subscribe to — this only defers the check to the client, where `navigator`
// exists, without a hydration mismatch.
const subscribeToPlatform = () => () => {}
const readIsMac = () => /Mac|iPhone|iPad|iPod/.test(navigator.userAgent)
const readIsMacOnServer = () => false

type SearchBarProps = {
  /** Required — associates the label and lets the keyboard shortcut focus the field. */
  id: string
  value?: string
  onChange?: (value: string) => void
  onSubmit?: (value: string) => void
  placeholder?: string
  size?: InputSize
  label?: string
  /** Shows the ⌘K / Ctrl K badge and binds that shortcut to focus the field. */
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
  const isMac = useSyncExternalStore(subscribeToPlatform, readIsMac, readIsMacOnServer)

  useEffect(() => {
    if (!shortcut) {
      return
    }
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) {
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
              {isMac ? "⌘ K" : "Ctrl K"}
            </kbd>
          ) : undefined
        }
        // `pr-20!` overrides the `pr-9` the base Input applies for a plain icon
        // append — the shortcut badge is wider than an icon. The second class
        // drops WebKit's native clear button, which would overlap the badge.
        className={`[&::-webkit-search-cancel-button]:hidden ${shortcut ? "pr-20!" : ""}`}
      />
    </form>
  )
}
