"use client"

import { useEffect, useId, useRef, useState } from "react"
import { ChevronsLeft, ChevronsRight, History, Paperclip, Plus, Search, Shield } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { AlvyIcon } from "@/app/_components/alvy-icon/AlvyIcon"
import { Button } from "@/app/_components/button/Button"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { Tooltip } from "@/app/_components/tooltip/Tooltip"
import { ALVY_PANEL_BUTTON, ALVY_PANEL_CARD, ALVY_RAIL_ENTRY, ALVY_RAIL_LARGE } from "@/app/_lib/assistant/panel-card"
import type { AssistantActivitySummary } from "@/app/_lib/assistant/assistant-exchange"
import { EDGE_TOGGLE, sidebarEntryColors } from "@/app/_lib/entry-colors"
import { NUMERIC_DATE } from "@/i18n/config"
import { groupActivities, matchesActivity, type ActivityGroupKey } from "./group-activities"

// One card with the sidebar on wide screens, which pulls the page over the gap between them: no left edge or
// corners here, as the sidebar's right edge is the line between them.
const JOINED = "lg:rounded-l-none lg:border-l-0"

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-accent-line/60"

const ICON_BUTTON = `text-fg-muted! ${ALVY_PANEL_BUTTON} ${FOCUS_RING}`

type ActivityRowProps = {
  activity: AssistantActivitySummary
  group: ActivityGroupKey
  active: boolean
  onSelect: () => void
}

/** One activity: its title, then what came of it, or when it was if nothing did. */
const ActivityRow = ({ activity, group, active, onSelect }: ActivityRowProps) => {
  const t = useTranslations("alvyHistory")
  const format = useFormatter()
  const fileCount = activity.fileNames.length
  const { ticketCount, toConfirmCount } = activity
  const hasOutcome = fileCount > 0 || ticketCount > 0

  const when = () => {
    const date = new Date(activity.updatedAt)
    if (group === "today" || group === "yesterday") {
      return format.dateTime(date, { hour: "2-digit", minute: "2-digit" })
    }
    return group === "thisWeek" ? format.dateTime(date, { weekday: "short" }) : format.dateTime(date, NUMERIC_DATE)
  }

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? "true" : undefined}
      className={`flex w-full cursor-pointer flex-col gap-1 rounded-xl px-2.5 py-2 text-left ${sidebarEntryColors(active)} ${FOCUS_RING}`}
    >
      <span className="truncate text-[13px] text-fg">{activity.title}</span>
      {hasOutcome ? (
        <span className="flex min-w-0 items-center gap-1.5 truncate text-[11.5px] text-fg-subtle">
          {fileCount > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1">
              <Paperclip aria-hidden size={11} />
              {t("files", { count: fileCount })}
            </span>
          )}
          {ticketCount > 0 && <span className="shrink-0 text-emerald-700 dark:text-emerald-400">{t("tickets", { count: ticketCount })}</span>}
          {toConfirmCount > 0 && <span className="truncate text-accent-fg">{t("toConfirm", { count: toConfirmCount })}</span>}
        </span>
      ) : (
        <span className="text-[11.5px] text-fg-subtle">{when()}</span>
      )}
    </button>
  )
}

type AlvyHistoryPanelProps = {
  /** Null until loaded. */
  activities: AssistantActivitySummary[] | null
  activeId: number | null
  onSelect: (id: number) => void
  onNew: () => void
  open: boolean
  onToggle: () => void
}

/** Alvy's history: start a new activity, search and reopen the older ones. Closed, it's a thin rail. Dark-only. */
export const AlvyHistoryPanel = ({ activities, activeId, onSelect, onNew, open, onToggle }: AlvyHistoryPanelProps) => {
  const t = useTranslations("alvyHistory")
  const tChat = useTranslations("assistantChat")
  const searchId = useId()
  const [search, setSearch] = useState("")
  // The rail's search opens the panel, whose field only exists then.
  const focusSearchOnOpen = useRef(false)

  useEffect(() => {
    if (open && focusSearchOnOpen.current) {
      focusSearchOnOpen.current = false
      document.getElementById(searchId)?.focus()
    }
  }, [open, searchId])

  if (!open) {
    return (
      // A card next to the sidebar, which sets its rows: a gap beside the logo (the toggle sits on the edge, level
      // with it), the new button beside Ask Alvy, then search and history beside its first two entries.
      <aside aria-label={t("label")} className={`relative z-20 flex w-[52px] shrink-0 flex-col items-center gap-3 self-start py-4 lg:self-stretch ${ALVY_PANEL_CARD} ${JOINED}`}>
        <button type="button" onClick={onToggle} aria-label={t("openPanel")} title={t("openPanel")} aria-expanded={false} className={EDGE_TOGGLE}>
          <ChevronsRight aria-hidden className="size-4" />
        </button>
        <div aria-hidden className="size-10 shrink-0" />
        <Tooltip label={t("new")}>
          <Button variant="accent" size="sm" square icon={Plus} aria-label={t("new")} onClick={onNew} className={`rounded-xl! ${FOCUS_RING} ${ALVY_RAIL_LARGE}`} />
        </Tooltip>
        <div className="flex flex-col items-center gap-0.5">
          <Tooltip label={t("search")}>
            <Button
              variant="ghost"
              size="sm"
              square
              icon={Search}
              aria-label={t("search")}
              onClick={() => {
                focusSearchOnOpen.current = true
                onToggle()
              }}
              className={`${ICON_BUTTON} ${ALVY_RAIL_ENTRY}`}
            />
          </Tooltip>
          <Tooltip label={t("history")}>
            <Button variant="ghost" size="sm" square icon={History} aria-label={t("history")} onClick={onToggle} className={`${ICON_BUTTON} ${ALVY_RAIL_ENTRY}`} />
          </Tooltip>
        </div>
      </aside>
    )
  }

  const visible = activities?.filter((activity) => matchesActivity(activity, search)) ?? []
  // Only ever non-empty in the browser, so "now" can't differ from the server's.
  const groups = groupActivities(visible, new Date())

  return (
    <aside
      aria-label={t("label")}
      className={`relative flex w-[260px] shrink-0 flex-col gap-3 px-3 pt-4 pb-3 max-lg:absolute max-lg:inset-y-0 max-lg:left-0 max-lg:z-20 ${ALVY_PANEL_CARD} ${JOINED}`}
    >
      {/* These three rows line up with the sidebar's: its logo, Ask Alvy and first entry. */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 pl-1">
        <span className="flex min-w-0 items-center gap-2 text-[14px] font-semibold text-fg">
          <AlvyIcon className="size-[18px] shrink-0 text-accent-fg" />
          {tChat("title")}
        </span>
      </div>
      <button type="button" onClick={onToggle} aria-label={t("closePanel")} title={t("closePanel")} aria-expanded className={EDGE_TOGGLE}>
        <ChevronsLeft aria-hidden className="size-4" />
      </button>

      {/* Its + sits above the search's lens. The `!`: `Button` sets these too, and its classes aren't merged. */}
      <Button
        variant="accent"
        icon={Plus}
        onClick={onNew}
        className={`h-10! w-full shrink-0 justify-start! rounded-xl! px-2.5! font-semibold! transition-[background-color,border-color,scale]! duration-[120ms]! ease-out! hover:border-accent-line! dark:hover:border-[#e8d232]! hover:bg-[#e8d232]! motion-safe:active:scale-[0.98] ${FOCUS_RING}`}
      >
        {t("new")}
      </Button>

      <SearchBar id={searchId} size="md" shortcut={false} placeholder={t("search")} value={search} onChange={setSearch} />

      {/* The negative margins leave room for the selected row's glow, which scrolling would clip. */}
      <div className="-mx-3 -my-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-1">
        {activities !== null && groups.length === 0 && (
          <p className="px-2.5 py-2 text-[12.5px] text-fg-subtle">{search.trim() ? t("noResults") : t("empty")}</p>
        )}
        {groups.map((group) => (
          <section key={group.key} className="flex flex-col gap-0.5">
            <h2 className="px-2.5 pb-1 text-[11px] font-medium tracking-wide text-fg-subtle uppercase">{t(`groups.${group.key}`)}</h2>
            <ul className="flex flex-col gap-0.5">
              {group.activities.map((activity) => (
                <li key={activity.id}>
                  <ActivityRow activity={activity} group={group.key} active={activity.id === activeId} onSelect={() => onSelect(activity.id)} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="flex shrink-0 items-center gap-1.5 px-1 text-[11.5px] text-fg-subtle">
        <Shield aria-hidden size={12} className="shrink-0" />
        {t("privacy")}
      </p>
    </aside>
  )
}
