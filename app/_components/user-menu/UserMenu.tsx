"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ChevronsUpDown, LogOut, Settings, User } from "lucide-react"
import { useTranslations } from "next-intl"
import { LocaleSwitcher } from "@/app/_components/locale-switcher/LocaleSwitcher"

type UserMenuProps = {
  id: string
  name: string
  email: string
  profileHref: string
  accountSettingsHref: string
  onLogout: () => void
  collapsed?: boolean
  loggingOut?: boolean
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return "?"
  }
  const [first, second] = parts
  return `${first[0]}${second?.[0] ?? ""}`.toUpperCase()
}

const ITEM_CLASSES =
  "flex w-full items-center gap-3 px-3 py-2 text-left text-sm text-black hover:bg-black/5 dark:text-zinc-50 dark:hover:bg-white/10"

export const UserMenu = ({
  id,
  name,
  email,
  profileHref,
  accountSettingsHref,
  onLogout,
  collapsed = false,
  loggingOut = false,
}: UserMenuProps) => {
  const t = useTranslations("userMenu")
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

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

  const initials = getInitials(name)

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        id={id}
        aria-haspopup="menu"
        aria-expanded={open}
        title={collapsed ? name : undefined}
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center rounded text-sm hover:bg-black/5 dark:hover:bg-white/10 ${
          collapsed ? "size-10 justify-center" : "h-12 w-full gap-3 px-2"
        }`}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
          {initials}
        </span>
        {!collapsed && (
          <>
            <span className="flex min-w-0 flex-1 flex-col text-left">
              <span className="truncate font-medium text-black dark:text-zinc-50">
                {name}
              </span>
              <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                {email}
              </span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-zinc-400 dark:text-zinc-600" />
          </>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-labelledby={id}
          className="absolute bottom-full left-0 z-20 mb-2 w-64 rounded-lg border border-black/8 bg-white py-1 shadow-lg dark:border-white/[.145] dark:bg-black"
        >
          <div className="m-1 flex items-center gap-3 rounded-lg bg-black/5 px-3 py-3 dark:bg-white/10">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
              {initials}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium text-black dark:text-zinc-50">
                {name}
              </span>
              <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                {email}
              </span>
            </span>
          </div>

          <Link
            href={profileHref}
            role="menuitem"
            onClick={() => setOpen(false)}
            className={ITEM_CLASSES}
          >
            <User className="size-4 shrink-0" />
            {t("profile")}
          </Link>

          <Link
            href={accountSettingsHref}
            role="menuitem"
            onClick={() => setOpen(false)}
            className={ITEM_CLASSES}
          >
            <Settings className="size-4 shrink-0" />
            {t("accountSettings")}
          </Link>

          <div className="my-1 border-t border-black/8 dark:border-white/[.145]" />

          <LocaleSwitcher itemClassName={ITEM_CLASSES} onChange={() => setOpen(false)} />

          <div className="my-1 border-t border-black/8 dark:border-white/[.145]" />

          <button
            type="button"
            role="menuitem"
            disabled={loggingOut}
            onClick={() => {
              setOpen(false)
              onLogout()
            }}
            className={`${ITEM_CLASSES} disabled:cursor-not-allowed disabled:text-zinc-400 dark:disabled:text-zinc-600`}
          >
            <LogOut className="size-4 shrink-0" />
            {loggingOut ? t("loggingOut") : t("logOut")}
          </button>
        </div>
      )}
    </div>
  )
}
