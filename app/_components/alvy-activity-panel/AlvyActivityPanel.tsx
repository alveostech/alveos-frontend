"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { AudioLines, Check, CircleAlert, PanelRightOpen, Paperclip, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { AssistantFileCard } from "@/app/_components/assistant-chat/AssistantFiles"
import { Button } from "@/app/_components/button/Button"
import { FilterTabs, type FilterTabItem } from "@/app/_components/filter-tabs/FilterTabs"
import { Tooltip } from "@/app/_components/tooltip/Tooltip"
import { assistantFileKind, isAssistantRecording } from "@/app/_lib/assistant/file-kind"
import { ALVY_PANEL_BUTTON, ALVY_PANEL_CARD, ALVY_RAIL_ENTRY, ALVY_RAIL_LARGE } from "@/app/_lib/assistant/panel-card"
import { formatTimestamp } from "@/app/_lib/issues/timestamp"
import type { AssistantActivity, AssistantTicket } from "@/app/_lib/assistant/assistant-exchange"
import { AlvyTranscript } from "./AlvyTranscript"

type PanelTab = "transcript" | "tickets" | "files"

const RAIL_BUTTON = `text-[#a1a1aa]! outline-none focus-visible:ring-2 focus-visible:ring-[#f5d33b]/60 ${ALVY_PANEL_BUTTON}`

const FOCUS_RING = "rounded outline-none focus-visible:ring-2 focus-visible:ring-[#f5d33b]/60"

const TAG = "rounded-full border border-[#2a2a30] px-2 py-0.5 text-[11.5px] text-[#a1a1aa]"

const STATUS_CLASSES: Record<AssistantTicket["status"], string> = {
  done: "bg-emerald-500/15 text-emerald-300",
  toConfirm: "bg-[#f5d33b]/15 text-[#f5d33b]",
  dismissed: "bg-white/5 text-[#a1a1aa]",
  failed: "bg-red-500/15 text-red-300",
}

const PRIORITIES = ["URGENT", "HIGH", "MEDIUM", "LOW"] as const

const isPriority = (value: string | null): value is typeof PRIORITIES[number] => PRIORITIES.some((priority) => priority === value)

/** The status as the card says it: a done change is "Updated", a done creation "Created". */
const statusKey = ({ kind, status }: AssistantTicket) => {
  if (status === "done") {
    return kind === "create" ? "created" : "updated"
  }
  return status
}

/** What a proposed change does to the issue, one line per property: "Priority: High → Low". */
const TicketChanges = ({ changes }: { changes: AssistantTicket["changes"] }) => {
  const tFields = useTranslations("assistantChat.actions.fields")
  const tActions = useTranslations("assistantChat.actions")
  const tPriority = useTranslations("issuePriority.values")
  const value = (field: string, raw: string | null) => {
    if (raw === null) {
      return tActions("none")
    }
    return field === "priority" && isPriority(raw) ? tPriority(raw) : raw
  }
  return (
    <ul className="flex flex-col gap-0.5 text-[12.5px] text-[#d4d4d8]">
      {changes.map((change) => (
        <li key={change.field}>
          <span className="text-[#a1a1aa]">{tFields(change.field)}:</span> {value(change.field, change.from)} → {value(change.field, change.to)}
        </li>
      ))}
    </ul>
  )
}

/** Where a ticket comes from: a recording's kind and moment ("Audio 1:38"), otherwise the file's name. */
const useEvidenceLabel = () => {
  const tKinds = useTranslations("assistantChat.files.kinds")
  return ({ fileName, at }: NonNullable<AssistantTicket["evidence"]>) =>
    (isAssistantRecording(fileName) && at !== null ? `${tKinds(assistantFileKind(fileName))} ${formatTimestamp(at)}` : fileName)
}

type TicketCardProps = {
  ticket: AssistantTicket
  focused: boolean
  onConfirm: (actionId: number) => Promise<boolean>
  onDismiss: (actionId: number) => Promise<boolean>
}

const TicketCard = ({ ticket, focused, onConfirm, onDismiss }: TicketCardProps) => {
  const t = useTranslations("alvyActivity")
  const tPriority = useTranslations("issuePriority.values")
  const evidenceLabel = useEvidenceLabel()
  const ref = useRef<HTMLLIElement>(null)
  const [busy, setBusy] = useState<"confirm" | "dismiss" | null>(null)
  const [requestFailed, setRequestFailed] = useState(false)

  useEffect(() => {
    if (focused) {
      ref.current?.scrollIntoView({ block: "nearest" })
    }
  }, [focused])

  const settle = async(how: "confirm" | "dismiss") => {
    setBusy(how)
    setRequestFailed(false)
    const settled = await (how === "confirm" ? onConfirm : onDismiss)(ticket.actionId)
    setBusy(null)
    setRequestFailed(!settled)
  }

  return (
    <li
      ref={ref}
      className={`flex flex-col gap-2 rounded-xl border bg-[#161618] p-3 ${focused ? "border-[#f5d33b]/60" : "border-[#26262a]"} ${ticket.status === "dismissed" ? "opacity-60" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11.5px] leading-5 text-[#a1a1aa]">{ticket.key ?? t("newTicket")}</span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-medium ${STATUS_CLASSES[ticket.status]}`}>{t(`status.${statusKey(ticket)}`)}</span>
      </div>
      {ticket.issueId === null
        ? <p className="text-[13.5px] font-medium text-[#f4f4f5]">{ticket.title}</p>
        : (
          <Link href={`/dashboard/issues/${ticket.issueId}`} className={`text-[13.5px] font-medium text-[#f4f4f5] hover:underline ${FOCUS_RING}`}>
            {ticket.title}
          </Link>
        )}
      {ticket.kind === "update" && ticket.changes.length > 0 && <TicketChanges changes={ticket.changes} />}
      <div className="flex flex-wrap gap-1.5">
        {ticket.department && <span className={TAG}>{ticket.department}</span>}
        {isPriority(ticket.priority) && <span className={TAG}>{tPriority(ticket.priority)}</span>}
        {ticket.evidence && <span className={TAG} title={ticket.evidence.quote ?? undefined}>{t("source", { source: evidenceLabel(ticket.evidence) })}</span>}
      </div>
      {ticket.status === "failed" && ticket.error && <p className="text-[12.5px] text-red-300">{ticket.error}</p>}
      {ticket.status === "toConfirm" && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="accent" size="sm" icon={Check} loading={busy === "confirm"} disabled={busy !== null} onClick={() => void settle("confirm")}>
            {t("confirm")}
          </Button>
          <Button variant="ghost" size="sm" icon={X} loading={busy === "dismiss"} disabled={busy !== null} onClick={() => void settle("dismiss")}>
            {t("dismiss")}
          </Button>
          {requestFailed && <p role="alert" className="text-[12.5px] text-red-300">{t("requestFailed")}</p>}
        </div>
      )}
    </li>
  )
}

type AlvyActivityPanelProps = {
  activity: AssistantActivity
  open: boolean
  onToggle: () => void
  /** Settle a ticket still to confirm: `false` when the API refused. */
  onConfirmTicket: (actionId: number) => Promise<boolean>
  onDismissTicket: (actionId: number) => Promise<boolean>
}

/**
 * Beside the conversation of an activity with files: the transcript of its recordings, its tickets and
 * its files. The tabs stay mounted, so that a recording keeps playing behind the others. Closed, it's a
 * thin rail with a shortcut to each tab, and whatever was playing stops. Dark-only.
 */
export const AlvyActivityPanel = ({ activity, open, onToggle, onConfirmTicket, onDismissTicket }: AlvyActivityPanelProps) => {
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
    const railTab = (item: FilterTabItem<PanelTab>) => (
      <Tooltip key={item.value} label={item.label} side="left">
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
          className={`${RAIL_BUTTON} ${ALVY_RAIL_ENTRY}`}
        />
      </Tooltip>
    )

    return (
      // The same short card as the history's, on the same rows: the toggle beside its toggle, the first
      // tab beside its new button, the others beside its search and history.
      <aside aria-label={t("label")} className={`relative z-20 ml-2 flex w-[52px] shrink-0 flex-col items-center gap-3 self-start py-4 ${ALVY_PANEL_CARD}`}>
        <Tooltip label={t("openPanel")} side="left">
          <Button variant="ghost" size="sm" square icon={PanelRightOpen} aria-label={t("openPanel")} aria-expanded={false} onClick={onToggle} className={`${RAIL_BUTTON} ${ALVY_RAIL_LARGE}`} />
        </Tooltip>
        <div className="flex h-10 items-center">{railTab(tabs[0])}</div>
        <div className="flex flex-col items-center gap-0.5">{tabs.slice(1).map(railTab)}</div>
      </aside>
    )
  }

  return (
    <aside
      aria-label={t("label")}
      className={`relative ml-2 flex w-[380px] max-w-full shrink-0 flex-col max-xl:absolute max-xl:inset-y-0 max-xl:right-0 max-xl:z-20 ${ALVY_PANEL_CARD}`}
    >
      <div className="flex shrink-0 items-end justify-between gap-1 border-b border-[#1f1f23] px-2">
        <FilterTabs variant="browser" fill items={tabs} value={tab} onChange={setChosenTab} label={t("label")} controls={panelId} className="min-w-0 flex-1" />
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
                {activity.tickets.map((ticket) => (
                  <TicketCard
                    key={ticket.actionId}
                    ticket={ticket}
                    focused={ticket.key !== null && ticket.key === focusedTicket}
                    onConfirm={onConfirmTicket}
                    onDismiss={onDismissTicket}
                  />
                ))}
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
