"use client"

import { useEffect, useId, useRef, useState } from "react"
import { History, PanelLeft, PanelLeftOpen, Paperclip, Plus, Search, Shield } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { AlvyIcon } from "@/app/_components/alvy-icon/AlvyIcon"
import { Button } from "@/app/_components/button/Button"
import { SearchBar } from "@/app/_components/search-bar/SearchBar"
import { Tooltip } from "@/app/_components/tooltip/Tooltip"
import { ALVY_PANEL_BUTTON, ALVY_PANEL_CARD } from "@/app/_lib/assistant/panel-card"
import type { AssistantActivity } from "@/app/_lib/assistant/use-assistant"
import { sidebarEntryColors } from "@/app/_lib/entry-colors"
import { NUMERIC_DATE } from "@/i18n/config"
import { groupActivities, matchesActivity, type ActivityGroupKey } from "./group-activities"

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-[#f5d33b]/60"

const ICON_BUTTON = `text-[#a1a1aa]! ${ALVY_PANEL_BUTTON} ${FOCUS_RING}`

type ActivityRowProps = {
  activity: AssistantActivity
  group: ActivityGroupKey
  active: boolean
  onSelect: () => void
}

/** One activity: its title, then what came of it, or when it was if nothing did. */
const ActivityRow = ({ activity, group, active, onSelect }: ActivityRowProps) => {
  const t = useTranslations("alvyHistory")
  const format = useFormatter()
  const fileCount = activity.exchanges.reduce((total, exchange) => total + (exchange.files?.length ?? 0), 0)
  const ticketCount = activity.tickets.length
  const toConfirmCount = activity.tickets.filter((ticket) => ticket.status === "toConfirm").length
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
      <span className="truncate text-[13px] text-[#f4f4f5]">{activity.title}</span>
      {hasOutcome ? (
        <span className="flex min-w-0 items-center gap-1.5 truncate text-[11.5px] text-[#71717a]">
          {fileCount > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1">
              <Paperclip aria-hidden size={11} />
              {t("files", { count: fileCount })}
            </span>
          )}
          {ticketCount > 0 && <span className="shrink-0 text-emerald-400">{t("tickets", { count: ticketCount })}</span>}
          {toConfirmCount > 0 && <span className="truncate text-[#f5d33b]">{t("toConfirm", { count: toConfirmCount })}</span>}
        </span>
      ) : (
        <span className="text-[11.5px] text-[#71717a]">{when()}</span>
      )}
    </button>
  )
}

type AlvyHistoryPanelProps = {
  /** Null until loaded. */
  activities: AssistantActivity[] | null
  activeId: string | null
  onSelect: (id: string) => void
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
      <aside aria-label={t("label")} className={`relative z-20 flex w-[52px] shrink-0 flex-col items-center gap-2 py-3 ${ALVY_PANEL_CARD}`}>
        <Tooltip label={t("openPanel")}>
          <Button variant="ghost" size="sm" square icon={PanelLeftOpen} aria-label={t("openPanel")} aria-expanded={false} onClick={onToggle} className={ICON_BUTTON} />
        </Tooltip>
        <Tooltip label={t("new")}>
          <Button variant="accent" square pill icon={Plus} aria-label={t("new")} onClick={onNew} className={FOCUS_RING} />
        </Tooltip>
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
            className={ICON_BUTTON}
          />
        </Tooltip>
        <span aria-hidden className="my-1 h-px w-6 bg-[#2a2a30]" />
        <Tooltip label={t("history")}>
          <Button variant="ghost" size="sm" square icon={History} aria-label={t("history")} onClick={onToggle} className={ICON_BUTTON} />
        </Tooltip>
      </aside>
    )
  }

  const visible = activities?.filter((activity) => matchesActivity(activity, search)) ?? []
  // Only ever non-empty in the browser, so "now" can't differ from the server's.
  const groups = groupActivities(visible, new Date())

  return (
    <aside
      aria-label={t("label")}
      className={`relative flex w-[260px] shrink-0 flex-col gap-3 px-3 pt-3 pb-3 max-lg:absolute max-lg:inset-y-0 max-lg:left-0 max-lg:z-20 ${ALVY_PANEL_CARD}`}
    >
      <div className="flex items-center justify-between gap-2 pl-1">
        <span className="flex min-w-0 items-center gap-2 text-[14px] font-semibold text-[#f4f4f5]">
          <AlvyIcon className="size-[18px] shrink-0 text-[#f5d33b]" />
          {tChat("title")}
        </span>
        <Button variant="ghost" size="sm" square icon={PanelLeft} aria-label={t("closePanel")} aria-expanded onClick={onToggle} className={ICON_BUTTON} />
      </div>

      <Button variant="accent" pill icon={Plus} onClick={onNew} className={`w-full shrink-0 ${FOCUS_RING}`}>
        {t("new")}
      </Button>

      <SearchBar id={searchId} size="sm" shortcut={false} placeholder={t("search")} value={search} onChange={setSearch} />

      {/* The negative margins leave room for the selected row's glow, which scrolling would clip. */}
      <div className="-mx-3 -my-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-1">
        {activities !== null && groups.length === 0 && (
          <p className="px-2.5 py-2 text-[12.5px] text-[#71717a]">{search.trim() ? t("noResults") : t("empty")}</p>
        )}
        {groups.map((group) => (
          <section key={group.key} className="flex flex-col gap-0.5">
            <h2 className="px-2.5 pb-1 text-[11px] font-medium tracking-wide text-[#71717a] uppercase">{t(`groups.${group.key}`)}</h2>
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

      <p className="flex shrink-0 items-center gap-1.5 px-1 text-[11.5px] text-[#71717a]">
        <Shield aria-hidden size={12} className="shrink-0" />
        {t("privacy")}
      </p>
    </aside>
  )
}
