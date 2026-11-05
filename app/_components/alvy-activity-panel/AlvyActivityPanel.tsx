"use client"

import { useEffect, useId, useRef, useState } from "react"
import { AudioLines, CircleAlert, PanelRightOpen, Paperclip, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { AssistantFileCard } from "@/app/_components/assistant-chat/AssistantFiles"
import { Button } from "@/app/_components/button/Button"
import { FilterTabs, type FilterTabItem } from "@/app/_components/filter-tabs/FilterTabs"
import { Tooltip } from "@/app/_components/tooltip/Tooltip"
import { isAssistantRecording } from "@/app/_lib/assistant/file-kind"
import { ALVY_PANEL_BUTTON, ALVY_PANEL_CARD } from "@/app/_lib/assistant/panel-card"
import type { AssistantActivity, AssistantTicket } from "@/app/_lib/assistant/use-assistant"
import { AlvyTranscript } from "./AlvyTranscript"

type PanelTab = "transcript" | "tickets" | "files"

const TAG = "rounded-full border border-[#2a2a30] px-2 py-0.5 text-[11.5px] text-[#a1a1aa]"

const STATUS_CLASSES: Record<AssistantTicket["status"], string> = {
  created: "bg-emerald-500/15 text-emerald-300",
  toConfirm: "bg-[#f5d33b]/15 text-[#f5d33b]",
}

const TicketCard = ({ ticket, focused }: { ticket: AssistantTicket, focused: boolean }) => {
  const t = useTranslations("alvyActivity")
  const ref = useRef<HTMLLIElement>(null)

  useEffect(() => {
    if (focused) {
      ref.current?.scrollIntoView({ block: "nearest" })
    }
  }, [focused])

  return (
    <li ref={ref} className={`flex flex-col gap-2 rounded-xl border bg-[#161618] p-3 ${focused ? "border-[#f5d33b]/60" : "border-[#26262a]"}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11.5px] leading-5 text-[#a1a1aa]">{ticket.key}</span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-medium ${STATUS_CLASSES[ticket.status]}`}>{t(`status.${ticket.status}`)}</span>
      </div>
      <p className="text-[13.5px] font-medium text-[#f4f4f5]">{ticket.title}</p>
      <div className="flex flex-wrap gap-1.5">
        <span className={TAG}>{ticket.department}</span>
        <span className={TAG}>{t(`priority.${ticket.priority}`)}</span>
        <span className={TAG}>{t("source", { source: ticket.source })}</span>
      </div>
    </li>
  )
}

type AlvyActivityPanelProps = {
  activity: AssistantActivity
  open: boolean
  onToggle: () => void
}

/**
 * Beside the conversation of an activity with files: the transcript of its recordings, its tickets and
 * its files. The tabs stay mounted, so that a recording keeps playing behind the others. Closed, it's a
 * thin rail with a shortcut to each tab, and whatever was playing stops. Dark-only.
 */
export const AlvyActivityPanel = ({ activity, open, onToggle }: AlvyActivityPanelProps) => {
  const t = useTranslations("alvyActivity")
  const panelId = useId()
  const files = activity.exchanges.flatMap((exchange) => exchange.files ?? [])
  const recordings = files.filter((file) => isAssistantRecording(file.name))
  const hasRecordings = recordings.length > 0
  const [chosenTab, setChosenTab] = useState<PanelTab>(hasRecordings ? "transcript" : "files")
  const [focusedTicket, setFocusedTicket] = useState<string | null>(null)
  // A recording can arrive with a follow-up question.
  const tab = chosenTab === "transcript" && !hasRecordings ? "files" : chosenTab

  const showTicket = (key: string) => {
    setFocusedTicket(key)
    setChosenTab("tickets")
  }

  const tabs: FilterTabItem<PanelTab>[] = [
    ...(hasRecordings ? [{ value: "transcript" as const, label: t("tabs.transcript"), icon: AudioLines }] : []),
    { value: "tickets", label: t("tabs.tickets"), icon: CircleAlert, count: activity.tickets.length },
    { value: "files", label: t("tabs.files"), icon: Paperclip, count: files.length },
  ]

  if (!open) {
    return (
      <aside aria-label={t("label")} className={`relative z-20 flex w-[52px] shrink-0 flex-col items-center gap-2 py-3 ${ALVY_PANEL_CARD}`}>
        <Tooltip label={t("openPanel")} side="left">
          <Button variant="ghost" size="sm" square icon={PanelRightOpen} aria-label={t("openPanel")} aria-expanded={false} onClick={onToggle} className={`text-[#a1a1aa]! outline-none focus-visible:ring-2 focus-visible:ring-[#f5d33b]/60 ${ALVY_PANEL_BUTTON}`} />
        </Tooltip>
        <span aria-hidden className="my-1 h-px w-6 bg-[#2a2a30]" />
        {tabs.map((item) => (
          <Tooltip key={item.value} label={item.label} side="left">
            <span className="relative inline-flex">
              <Button
                variant="ghost"
                size="md"
                square
                icon={item.icon}
                aria-label={item.count === undefined ? item.label : t("tabCount", { name: item.label, count: item.count })}
                onClick={() => {
                  setChosenTab(item.value)
                  onToggle()
                }}
                className={`text-[#a1a1aa]! outline-none focus-visible:ring-2 focus-visible:ring-[#f5d33b]/60 ${ALVY_PANEL_BUTTON}`}
              />
              {item.count !== undefined && item.count > 0 && (
                <span aria-hidden className="pointer-events-none absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f5d33b] px-1 text-[10px] font-semibold text-black tabular-nums">
                  {item.count}
                </span>
              )}
            </span>
          </Tooltip>
        ))}
      </aside>
    )
  }

  return (
    <aside
      aria-label={t("label")}
      className={`relative flex w-[380px] max-w-full shrink-0 flex-col max-xl:absolute max-xl:inset-y-0 max-xl:right-0 max-xl:z-20 ${ALVY_PANEL_CARD}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-1 border-b border-[#1f1f23] px-3 pt-3">
        <FilterTabs items={tabs} value={tab} onChange={setChosenTab} label={t("label")} controls={panelId} className="min-w-0" />
        {/* The header's toggle is underneath when the panel covers the page. */}
        <Button
          variant="ghost"
          size="sm"
          square
          icon={X}
          aria-label={t("closePanel")}
          onClick={onToggle}
          className={`mb-1 shrink-0 text-[#a1a1aa]! xl:hidden ${ALVY_PANEL_BUTTON}`}
        />
      </div>

      <div id={panelId} role="tabpanel" className="flex min-h-0 flex-1 flex-col">
        {hasRecordings && (
          <div hidden={tab !== "transcript"} className="min-h-0 flex-1 flex-col [&:not([hidden])]:flex">
            <AlvyTranscript recordings={recordings} transcripts={activity.transcripts} onShowTicket={showTicket} />
          </div>
        )}

        {tab === "tickets" && (
          activity.tickets.length > 0
            ? (
              <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4">
                {activity.tickets.map((ticket) => <TicketCard key={ticket.key} ticket={ticket} focused={ticket.key === focusedTicket} />)}
              </ul>
            )
            : <p className="p-4 text-[13px] text-[#a1a1aa]">{t("noTickets")}</p>
        )}

        {tab === "files" && (
          <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4">
            {files.map((file, index) => (
              <li key={`${file.name}-${index}`}>
                <AssistantFileCard file={file} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  )
}
