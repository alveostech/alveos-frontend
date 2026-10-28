"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { ChevronDown } from "lucide-react"
import { useTranslations } from "next-intl"
import type { SidebarSubItem } from "./use-pinned-sidebar-items"

type SidebarExpandableProps = {
  /** Makes the sub-list's id unique. */
  id: string
  /** The entry's own name, for the toggle's accessible label. */
  name: string
  /** The entry's link, e.g. a `NavLink`; it keeps working as a plain link. */
  link: ReactNode
  subItems: SidebarSubItem[]
}

/**
 * A sidebar entry with a dropdown of sub-links (e.g. pinned views) under it,
 * open by default. Without sub-items it is just its link.
 */
export const SidebarExpandable = ({ id, name, link, subItems }: SidebarExpandableProps) => {
  const t = useTranslations("sidebar")
  const [open, setOpen] = useState(true)
  const listId = `sidebar-sub-items-${id}`

  if (subItems.length === 0) {
    return link
  }

  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-0.5">
        <div className="min-w-0 flex-1">{link}</div>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-controls={listId}
          aria-label={open ? t("hideViews", { name }) : t("showViews", { name })}
          title={open ? t("hideViews", { name }) : t("showViews", { name })}
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded text-zinc-500 hover:bg-black/5 hover:text-black dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-50"
        >
          <ChevronDown aria-hidden className={`size-4 transition-transform ${open ? "" : "-rotate-90"}`} />
        </button>
      </div>
      {open && (
        <ul id={listId} className="ml-5 flex flex-col gap-0.5 border-l border-black/8 pl-2 dark:border-white/[.145]">
          {subItems.map((item) => {
            const subLink = (
              <Link
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={`flex h-8 items-center truncate rounded px-2.5 text-sm hover:bg-black/5 dark:hover:bg-white/10 ${
                  item.active
                    ? "bg-black/5 font-medium text-black dark:bg-white/10 dark:text-zinc-50"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                <span className="truncate">{item.label}</span>
              </Link>
            )
            return (
              <li key={item.id}>
                {/* A sub-item with pinned views of its own (e.g. a department) nests a dropdown. */}
                <SidebarExpandable
                  id={`${id}-${item.id}`}
                  name={item.label}
                  link={subLink}
                  subItems={item.subItems ?? []}
                />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
