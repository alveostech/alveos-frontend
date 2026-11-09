"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeftRight, Check, ChevronRight, Languages, LogOut, Plus, User } from "lucide-react"
import { useTranslations } from "next-intl"
import { Avatar, type AvatarColor } from "@/app/_components/avatar/Avatar"
import { LocaleSwitcher } from "@/app/_components/locale-switcher/LocaleSwitcher"
import { ThemeToggleIndicator } from "@/app/_components/theme-toggle/ThemeToggle"
import { SunMoonIcon } from "@/app/_components/theme-toggle/SunMoonIcon"
import type { OrganizationSwitcherItem } from "@/app/_components/organization-switcher/OrganizationSwitcher"

type UserMenuProps = {
  id: string
  name: string
  email: string
  /** The user's saved colour; until the session loads, it's derived from the name. */
  avatarColor?: AvatarColor
  profileHref: string
  onLogout: () => void
  collapsed?: boolean
  loggingOut?: boolean
  /** The person's organizations: with two or more, the menu offers switching between them. */
  organizations?: OrganizationSwitcherItem[]
  /** Where a new organization is created. */
  newOrganizationHref: string
  activeOrganizationId?: number | null
  onOrganizationChange?: (organizationId: number) => void
  /** `above` in the sidebar's bottom corner (default); `below` in a page header's top-right corner. */
  placement?: UserMenuPlacement
}

type UserMenuPlacement = "above" | "below"

// The menu opens away from the edge the trigger sits on
const MENU_PLACEMENT: Record<UserMenuPlacement, string> = {
  above: "bottom-full left-0 mb-2",
  below: "top-full right-0 mt-2",
}

type Panel = "language" | "organization"

const ITEM_CLASSES =
  "flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left text-sm text-black hover:bg-black/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zinc-50 dark:text-zinc-50 dark:hover:bg-white/10"

// A small panel beside the menu, level with the entry that opens it: on its right, or its left when the menu is on the page's right edge.
const PANEL_CLASSES =
  "absolute z-20 w-56 rounded-lg border border-black/8 bg-white py-1 shadow-lg dark:border-white/[.145] dark:bg-black"
const PANEL_PLACEMENT: Record<UserMenuPlacement, string> = {
  above: "bottom-0 left-full ml-1",
  below: "top-0 right-full mr-1",
}

export const UserMenu = ({
  id,
  name,
  email,
  avatarColor,
  profileHref,
  onLogout,
  collapsed = false,
  loggingOut = false,
  organizations = [],
  newOrganizationHref,
  activeOrganizationId,
  onOrganizationChange,
  placement = "above",
}: UserMenuProps) => {
  const t = useTranslations("userMenu")
  const tLocale = useTranslations("localeSwitcher")
  const tTheme = useTranslations("themeToggle")
  const [open, setOpen] = useState(false)
  // Only the switch for now: the dashboard stays dark until the theme itself is wired in.
  const [darkMode, setDarkMode] = useState(true)
  const [panel, setPanel] = useState<Panel | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const closeMenu = () => {
    setOpen(false)
    setPanel(null)
  }

  const togglePanel = (target: Panel) => setPanel((current) => (current === target ? null : target))

  useEffect(() => {
    if (!open) {
      return
    }

    const handlePointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
        setPanel(null)
      }
    }

    // Escape closes the panel first, then the menu.
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") {
        return
      }
      if (panel) {
        setPanel(null)
      } else {
        setOpen(false)
      }
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open, panel])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        id={id}
        aria-haspopup="menu"
        aria-expanded={open}
        title={collapsed ? name : undefined}
        onClick={() => (open ? closeMenu() : setOpen(true))}
        className={`flex cursor-pointer items-center rounded-lg hover:bg-sidebar-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-user-name ${
          // The left padding centres the avatar under the sidebar's icons.
          collapsed ? "size-10 justify-center" : "w-full gap-2.5 py-2 pr-2 pl-1.5"
        }`}
      >
        <Avatar name={name} color={avatarColor} size="trigger" decorative />
        {!collapsed && (
          <>
            <span className="sidebar-reveal flex min-w-0 flex-1 flex-col text-left">
              <span className="truncate text-[13px] font-semibold text-sidebar-user-name">
                {name}
              </span>
              <span className="truncate text-xs text-sidebar-user-meta">
                {email}
              </span>
            </span>
          </>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-labelledby={id}
          className={`absolute z-20 rounded-lg border border-black/8 bg-white py-1 shadow-lg dark:border-white/[.145] dark:bg-black ${MENU_PLACEMENT[placement]} ${
            // In the open sidebar it sticks out past the card's right edge by as much as its left edge sits
            // in from the card's left (15px padding + 1px border): 16px back to the edge, 16px beyond it.
            // Collapsed or in a header, the trigger is only the avatar, so a fixed width.
            placement === "above" && !collapsed ? "-right-8" : "w-64"
          }`}
        >
          <Link
            href={profileHref}
            role="menuitem"
            onClick={closeMenu}
            className={ITEM_CLASSES}
          >
            <User aria-hidden className="size-4 shrink-0" />
            {t("profile")}
          </Link>

          {/* Stays open on click, so the switch's animation is seen. The text names the current mode;
              the accessible name stays "Dark mode", with on/off carried by aria-checked. */}
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={darkMode}
            aria-label={tTheme("dark")}
            onClick={() => setDarkMode((current) => !current)}
            className={ITEM_CLASSES}
          >
            <SunMoonIcon className="size-4 shrink-0" />
            {darkMode ? tTheme("dark") : tTheme("light")}
            {/* The negative margin keeps the row as tall as the others. */}
            <span className="-my-0.5 ml-auto">
              <ThemeToggleIndicator dark={darkMode} />
            </span>
          </button>

          <div className="relative">
            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={panel === "language"}
              onClick={() => togglePanel("language")}
              className={ITEM_CLASSES}
            >
              <Languages aria-hidden className="size-4 shrink-0" />
              {tLocale("label")}
              <ChevronRight aria-hidden className="ml-auto size-4 shrink-0 text-zinc-500" />
            </button>
            {panel === "language" && (
              <div className={`${PANEL_CLASSES} ${PANEL_PLACEMENT[placement]}`}>
                <LocaleSwitcher itemClassName={ITEM_CLASSES} onChange={closeMenu} />
              </div>
            )}
          </div>

          {organizations.length > 1 && (
            <div className="relative">
              <button
                type="button"
                role="menuitem"
                aria-haspopup="menu"
                aria-expanded={panel === "organization"}
                onClick={() => togglePanel("organization")}
                className={ITEM_CLASSES}
              >
                <ArrowLeftRight aria-hidden className="size-4 shrink-0" />
                <span className="min-w-0 truncate">{t("switchOrganization")}</span>
              </button>
              {panel === "organization" && (
                <div role="menu" aria-label={t("switchOrganization")} className={`${PANEL_CLASSES} ${PANEL_PLACEMENT[placement]}`}>
                  {organizations.map((organization) => {
                    const selected = organization.id === activeOrganizationId
                    return (
                      <button
                        key={organization.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        onClick={() => {
                          closeMenu()
                          onOrganizationChange?.(organization.id)
                        }}
                        className={ITEM_CLASSES}
                      >
                        <Check aria-hidden className={`size-4 shrink-0 ${selected ? "" : "invisible"}`} />
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate">{organization.name}</span>
                          <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">{organization.role}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <Link href={newOrganizationHref} role="menuitem" onClick={closeMenu} className={ITEM_CLASSES}>
            <Plus aria-hidden className="size-4 shrink-0" />
            {t("newOrganization")}
          </Link>

          <div className="my-1 border-t border-black/8 dark:border-white/[.145]" />

          <button
            type="button"
            role="menuitem"
            disabled={loggingOut}
            onClick={() => {
              closeMenu()
              onLogout()
            }}
            className={`${ITEM_CLASSES} disabled:cursor-not-allowed disabled:text-zinc-400 dark:disabled:text-zinc-600`}
          >
            <LogOut aria-hidden className="size-4 shrink-0" />
            {loggingOut ? t("loggingOut") : t("logOut")}
          </button>
        </div>
      )}
    </div>
  )
}
