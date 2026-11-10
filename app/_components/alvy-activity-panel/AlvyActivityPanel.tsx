"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Check, ChevronsLeft, ChevronsRight, Inbox, Paperclip, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { AssistantFileCard } from "@/app/_components/assistant-chat/AssistantFiles"
import { Button } from "@/app/_components/button/Button"
import { FilterTabs, type FilterTabItem } from "@/app/_components/filter-tabs/FilterTabs"
import { Tooltip } from "@/app/_components/tooltip/Tooltip"
import { assistantFileKind, isAssistantRecording } from "@/app/_lib/assistant/file-kind"
import { ALVY_PANEL_BUTTON, ALVY_PANEL_CARD, ALVY_RAIL_ENTRY } from "@/app/_lib/assistant/panel-card"
import { EDGE_TOGGLE_START } from "@/app/_lib/entry-colors"
import { formatTimestamp } from "@/app/_lib/issues/timestamp"
import type { AssistantActivity, AssistantTicket } from "@/app/_lib/assistant/assistant-exchange"
import { AlvyRecordingCard } from "./AlvyTranscript"

type PanelTab = "tickets" | "files"

const RAIL_BUTTON = `text-fg-muted! outline-none focus-visible:ring-2 focus-visible:ring-accent-line/60 ${ALVY_PANEL_BUTTON}`

const FOCUS_RING = "rounded outline-none focus-visible:ring-2 focus-visible:ring-accent-line/60"

const TAG = "rounded-full border border-line dark:border-[#2a2a30] px-2 py-0.5 text-[11.5px] text-fg-muted"

const STATUS_CLASSES: Record<AssistantTicket["status"], string> = {
  done: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  toConfirm: "bg-accent/15 text-accent-fg",
  dismissed: "bg-fg/5 dark:bg-white/5 text-fg-muted",
  failed: "bg-red-500/15 text-red-700 dark:text-red-300",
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
    <ul className="flex flex-col gap-0.5 text-[12.5px] text-fg-soft">
      {changes.map((change) => (
        <li key={change.field}>
          <span className="text-fg-muted">{tFields(change.field)}:</span> {value(change.field, change.from)} → {value(change.field, change.to)}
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
  /** Opens the ticket's issue beside the conversation, in the drawer. */
  onOpenIssue: (issueId: number) => void
}

const TicketCard = ({ ticket, focused, onConfirm, onDismiss, onOpenIssue }: TicketCardProps) => {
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
      data-panel
      className={`flex flex-col gap-2 rounded-xl border bg-surface dark:bg-[#161618] p-3 ${focused ? "border-accent-line/60" : "border-line"} ${ticket.status === "dismissed" ? "opacity-60" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11.5px] leading-5 text-fg-muted">{ticket.key ?? t("newTicket")}</span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-medium ${STATUS_CLASSES[ticket.status]}`}>{t(`status.${statusKey(ticket)}`)}</span>
      </div>
      {ticket.issueId === null
        ? <p className="text-[13.5px] font-medium text-fg">{ticket.title}</p>
        : (
          // a click opens the drawer, keeping the conversation; ⌘/Ctrl-click (or middle click) still opens its page in a new tab
          <Link
            href={`/dashboard/issues/${ticket.issueId}`}
            onClick={(event) => {
              if (!event.metaKey && !event.ctrlKey && !event.shiftKey && event.button === 0 && ticket.issueId !== null) {
                event.preventDefault()
                onOpenIssue(ticket.issueId)
              }
            }}
            className={`text-[13.5px] font-medium text-fg hover:underline ${FOCUS_RING}`}
          >
            {ticket.title}
          </Link>
        )}
      {ticket.kind === "update" && ticket.changes.length > 0 && <TicketChanges changes={ticket.changes} />}
      <div className="flex flex-wrap gap-1.5">
        {ticket.department && <span className={TAG}>{ticket.department}</span>}
        {isPriority(ticket.priority) && <span className={TAG}>{tPriority(ticket.priority)}</span>}
        {ticket.evidence && <span className={TAG} title={ticket.evidence.quote ?? undefined}>{t("source", { source: evidenceLabel(ticket.evidence) })}</span>}
      </div>
      {ticket.status === "failed" && ticket.error && <p className="text-[12.5px] text-red-700 dark:text-red-300">{ticket.error}</p>}
      {ticket.status === "toConfirm" && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="accent" size="sm" icon={Check} loading={busy === "confirm"} disabled={busy !== null} onClick={() => void settle("confirm")}>
            {t("confirm")}
          </Button>
          <Button variant="ghost" size="sm" icon={X} loading={busy === "dismiss"} disabled={busy !== null} onClick={() => void settle("dismiss")}>
            {t("dismiss")}
          </Button>
          {requestFailed && <p role="alert" className="text-[12.5px] text-red-700 dark:text-red-300">{t("requestFailed")}</p>}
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
  /** Names the speakers of one of its recordings, once transcribed; whether they were saved. */
  onNameSpeakers: (fileId: number, names: { label: string, name: string | null }[]) => Promise<boolean>
  /** Opens a ticket's issue in the drawer. */
  onOpenIssue: (issueId: number) => void
}

/**
 * Beside the conversation of an activity with files: its tickets and its files, a recording with its
 * player and transcript. The files stay mounted, so that a recording keeps playing behind the tickets.
 * Closed, it's a thin rail with a shortcut to each tab, and whatever was playing stops. Dark-only.
 */
export const AlvyActivityPanel = ({ activity, open, onToggle, onConfirmTicket, onDismissTicket, onNameSpeakers, onOpenIssue }: AlvyActivityPanelProps) => {
  const t = useTranslations("alvyActivity")
  const panelId = useId()
  const files = activity.exchanges.flatMap((exchange) => exchange.files ?? [])
  const recordings = files.filter((file) => isAssistantRecording(file.name))
  const others = files.filter((file) => !isAssistantRecording(file.name))
  // The panel only shows with files or tickets: its files first, if any.
  const [tab, setChosenTab] = useState<PanelTab>(files.length > 0 ? "files" : "tickets")
  const [focusedTicket, setFocusedTicket] = useState<string | null>(null)

  const showTicket = (key: string) => {
    setFocusedTicket(key)
    setChosenTab("tickets")
  }

  const tabs: FilterTabItem<PanelTab>[] = [
    { value: "tickets", label: t("tabs.tickets"), icon: Inbox, count: activity.tickets.length },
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
      // The history's card mirrored, on the same rows: the toggle on the edge level with its toggle, the first
      // tab beside its new button, the others beside its search and history.
      <aside aria-label={t("label")} className={`relative z-20 ml-2 flex w-[52px] shrink-0 flex-col items-center gap-3 self-start py-4 lg:self-stretch ${ALVY_PANEL_CARD}`}>
        <button type="button" onClick={onToggle} aria-label={t("openPanel")} title={t("openPanel")} aria-expanded={false} className={EDGE_TOGGLE_START}>
          <ChevronsLeft aria-hidden className="size-4" />
        </button>
        <div aria-hidden className="size-10 shrink-0" />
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
      {/* Beside the page only: covering it, the X below closes it. */}
      <button type="button" onClick={onToggle} aria-label={t("closePanel")} title={t("closePanel")} aria-expanded className={`${EDGE_TOGGLE_START} max-xl:hidden`}>
        <ChevronsRight aria-hidden className="size-4" />
      </button>
      {/* The line under the tabs stops 24px short of the card's sides, as the conversation header's does. */}
      <div className="relative flex shrink-0 items-end justify-center px-2 pb-px after:pointer-events-none after:absolute after:inset-x-6 after:bottom-0 after:h-px after:bg-surface-2 dark:after:bg-[#1f1f23]">
        {/* The tabs' line is level with the conversation header's (h-14): 8px of card margin, 1px of border,
            7px here and 40px of tabs. The `!`: the browser variant sets its own top margin. Centred, and no
            wider than two tabs need. Above the line, so the selected tab still opens onto the content. */}
        <FilterTabs variant="browser" fill items={tabs} value={tab} onChange={setChosenTab} label={t("label")} controls={panelId} className="z-10 mt-[7px]! w-full max-w-60 min-w-0" />
        {/* Only while the panel covers the page: beside it, the edge toggle closes it. */}
        <Button
          variant="ghost"
          size="sm"
          square
          icon={X}
          aria-label={t("closePanel")}
          onClick={onToggle}
          className={`absolute right-2 bottom-1 text-fg-muted! xl:hidden ${ALVY_PANEL_BUTTON}`}
        />
      </div>

      {/* The lists end short of the card's rounded bottom: their scroll line stops there too. */}
      <div id={panelId} role="tabpanel" className="flex min-h-0 flex-1 flex-col pb-4">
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
                    onOpenIssue={onOpenIssue}
                  />
                ))}
              </ul>
            )
            : <p className="p-4 text-[13px] text-fg-muted">{t("noTickets")}</p>
        )}

        {/* Kept mounted behind the tickets, so that a recording keeps playing. Recordings first, the first one open. */}
        <ul hidden={tab !== "files"} className="min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4 [&:not([hidden])]:flex">
          {recordings.map((file, index) => (
            <li key={`${file.name}-${index}`}>
              <AlvyRecordingCard
                file={file}
                transcript={activity.transcripts.find((transcript) => transcript.fileName === file.name)}
                tickets={activity.tickets}
                defaultOpen={index === 0}
                onShowTicket={showTicket}
                onNameSpeakers={(names) => onNameSpeakers(file.id, names)}
              />
            </li>
          ))}
          {others.map((file, index) => (
            <li key={`${file.name}-${index}`}>
              {file.url
                ? (
                  // The source itself, in a new tab.
                  <a
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("openFile", { name: file.name })}
                    className={`group relative block rounded-xl ${FOCUS_RING}`}
                  >
                    <AssistantFileCard file={file} className="pr-10 transition-colors duration-150 group-hover:border-line-strong dark:group-hover:border-[#3f3f46]" />
                    <ArrowUpRight aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-fg-subtle transition-colors duration-150 group-hover:text-fg dark:group-hover:text-white" />
                  </a>
                )
                : <AssistantFileCard file={file} />}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
