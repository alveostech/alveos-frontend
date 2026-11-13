"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowRightLeft, CalendarDays, CirclePlus, Flag, Folder, ListPlus, MessageSquarePlus, Pencil, Share2, Tag, UserRound, type LucideIcon } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import { IssueOriginBadge } from "@/app/_components/issue-origin-badge/IssueOriginBadge"
import { MarkdownPreview } from "@/app/_components/markdown-editor/MarkdownPreview"
import { MessageAttachments } from "@/app/_components/message-attachments/MessageAttachments"
import { fromDateKey } from "@/app/_lib/issues/my-work"
import { formatTimestamp } from "@/app/_lib/issues/timestamp"
import type { IssueConversationEntry, SourceRef } from "@/app/_lib/issues/types"

type MessageEntry = Extract<IssueConversationEntry, { kind: "message" }>
type LogEntry = Exclude<IssueConversationEntry, { kind: "message" }>

const CONVERSATION_FILTERS = ["all", "replies", "internal", "activity"] as const
type ConversationFilter = (typeof CONVERSATION_FILTERS)[number]

const MATCHES: Record<ConversationFilter, (entry: IssueConversationEntry) => boolean> = {
  all: () => true,
  replies: (entry) => entry.kind === "message" && !entry.internal,
  internal: (entry) => entry.kind === "message" && entry.internal,
  activity: (entry) => entry.kind !== "message",
}

/** The tab that shows an entry on its own, beside All. */
const tabOf = (entry: IssueConversationEntry): ConversationFilter =>
  entry.kind !== "message" ? "activity" : entry.internal ? "internal" : "replies"

const LOG_ICONS: Record<LogEntry["kind"], LucideIcon> = {
  fieldsSet: Pencil,
  shared: Share2,
  unshared: Share2,
  departmentChanged: ArrowRightLeft,
  movedIntoProject: Folder,
  movedOutOfProject: Folder,
  statusChanged: ArrowRightLeft,
  assigneeChanged: UserRound,
  priorityChanged: Flag,
  checklistItemAdded: ListPlus,
  checklistItemUpdated: Pencil,
  dueChanged: CalendarDays,
  labelsChanged: Tag,
  otherIssueUpdated: MessageSquarePlus,
  issueCreated: CirclePlus,
}

/** "from <source>, 04:12" after an entry made by an accepted change, in blue. */
const FromSource = ({ source }: { source: SourceRef }) => {
  const t = useTranslations("issueDetail.conversation")
  const tags = {
    source: source.title,
    from: (chunks: ReactNode) => <span className="text-blue-700 dark:text-blue-400">{chunks}</span>,
    i: (chunks: ReactNode) => <i>{chunks}</i>,
  }
  return (
    <>
      {" · "}
      {source.at === null ? t.rich("fromSource", tags) : t.rich("fromSourceAt", { ...tags, time: formatTimestamp(source.at) })}
    </>
  )
}

// Internal notes are yellow, so nobody mistakes one for a reply the customer sees.
const BUBBLE_CLASSES = {
  default: "border-black/8 dark:border-white/[.145]",
  internal: "border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30",
}

type IssueMessageProps = {
  entry: MessageEntry
  now: number
  /** Pointed out with a ring, e.g. the message that mentioned the user; the conversation scrolls to it. */
  highlighted?: boolean
}

/** A message on an issue: from the customer, a reply to them, or an internal note. */
const IssueMessage = ({ entry, now, highlighted = false }: IssueMessageProps) => {
  const t = useTranslations("issueDetail.conversation")
  const format = useFormatter()
  const role = entry.fromCustomer ? "customer" : entry.internal ? "internalNote" : "reply"

  return (
    <div data-highlighted={highlighted || undefined} className="flex gap-2.5 text-sm">
      <Avatar name={entry.author} size="md" decorative />
      <div
        className={`min-w-0 flex-1 rounded-lg border px-3 py-2 leading-relaxed text-zinc-700 dark:text-zinc-300 ${
          BUBBLE_CLASSES[entry.internal ? "internal" : "default"]
        } ${highlighted ? "ring-2 ring-blue-500 dark:ring-blue-400" : ""}`}
      >
        <p className="mb-1 text-xs text-zinc-500 dark:text-zinc-400">
          {t.rich("byline", {
            author: entry.author,
            role: t(`roles.${role}`),
            relative: format.relativeTime(new Date(entry.at), now),
            b: (chunks) => <b className="font-semibold text-black dark:text-zinc-50">{chunks}</b>,
          })}
          {entry.source && <FromSource source={entry.source} />}
          {entry.origin && <> <IssueOriginBadge origin={entry.origin} /></>}
        </p>
        <MarkdownPreview className="text-zinc-700 dark:text-zinc-300">{entry.body}</MarkdownPreview>
        {entry.attachments && entry.attachments.length > 0 && (
          <div className="mt-2">
            <MessageAttachments attachments={entry.attachments} />
          </div>
        )}
      </div>
    </div>
  )
}

/** A line of an issue's activity log, e.g. fields set from a source. */
const IssueLogLine = ({ entry, now }: { entry: LogEntry, now: number }) => {
  const t = useTranslations("issueDetail.conversation.log")
  const tPriority = useTranslations("issuePriority")
  const format = useFormatter()
  const Icon = LOG_ICONS[entry.kind]
  const relative = format.relativeTime(new Date(entry.at), now)

  let content: string
  switch (entry.kind) {
    case "fieldsSet": {
      const fields = format.list(
        entry.fields.map((field) => t("field", { name: field.name, value: field.value || t("emptyValue") })),
        { type: "conjunction" },
      )
      content = t("fieldsSet", { actor: entry.actor, fields })
      break
    }
    case "shared":
      content = entry.department
        ? t("shared", { actor: entry.actor, person: entry.person, department: entry.department })
        : t("sharedWith", { actor: entry.actor, person: entry.person })
      break
    case "unshared":
      content = t("unshared", { actor: entry.actor, person: entry.person })
      break
    case "departmentChanged":
      content = t("departmentChanged", { actor: entry.actor, from: entry.from, to: entry.to })
      break
    case "movedIntoProject":
      content = t("movedIntoProject", { actor: entry.actor, project: entry.project })
      break
    case "movedOutOfProject":
      content = t("movedOutOfProject", { actor: entry.actor, project: entry.project })
      break
    case "statusChanged":
      content = t("statusChanged", { actor: entry.actor, status: entry.status })
      break
    case "assigneeChanged":
      content = entry.assignee
        ? t("assigneeChanged", { actor: entry.actor, assignee: entry.assignee })
        : t("assigneeRemoved", { actor: entry.actor })
      break
    case "priorityChanged":
      content = t("priorityChanged", { actor: entry.actor, priority: tPriority(`values.${entry.priority}`) })
      break
    case "checklistItemAdded":
      content = t("checklistItemAdded", { actor: entry.actor, text: entry.text })
      break
    case "checklistItemUpdated": {
      const changes = entry.changes.map((change) => {
        switch (change.kind) {
          case "text":
            return t("itemChanges.text", { text: change.text })
          case "owner":
            return change.owner ? t("itemChanges.owner", { owner: change.owner }) : t("itemChanges.noOwner")
          case "due":
            return change.due
              ? t("itemChanges.due", { due: format.dateTime(fromDateKey(change.due), { weekday: "short", day: "numeric", month: "short" }) })
              : t("itemChanges.noDue")
          case "reminder":
            return change.reminder ? t("itemChanges.reminderOn") : t("itemChanges.reminderOff")
        }
      })
      content = t("checklistItemUpdated", { actor: entry.actor, text: entry.text, changes: format.list(changes, { type: "conjunction" }) })
      break
    }
    case "dueChanged":
      content = entry.due
        ? t("dueChanged", {
            actor: entry.actor,
            due: format.dateTime(fromDateKey(entry.due), { weekday: "short", day: "numeric", month: "short" }),
          })
        : t("dueRemoved", { actor: entry.actor })
      break
    case "labelsChanged":
      content =
        entry.labels.length > 0
          ? t("labelsChanged", { actor: entry.actor, labels: format.list(entry.labels, { type: "conjunction" }) })
          : t("labelsRemoved", { actor: entry.actor })
      break
    case "otherIssueUpdated":
      content = t("otherIssueUpdated", { actor: entry.actor, issue: entry.issueTitle, department: entry.department })
      break
    case "issueCreated":
      content = t("issueCreated", { actor: entry.actor, type: entry.type, title: entry.title, department: entry.department })
      break
  }

  return (
    <p className="flex items-start gap-2 pl-9.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
      <Icon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
      <span>
        {content} · {relative}
        {entry.source && <FromSource source={entry.source} />}
        {entry.origin && <> <IssueOriginBadge origin={entry.origin} /></>}
      </span>
    </p>
  )
}

type IssueConversationProps = {
  /** Prefixes the tabs' panel id. */
  id: string
  /** Oldest first. */
  entries: IssueConversationEntry[]
  now: number
  /**
   * Keeps the entries in a box of fixed height that scrolls like a chat,
   * starting at (and following) the newest, e.g. in the issue drawer.
   */
  scrollable?: boolean
  /** A message to point out, e.g. the one that mentioned the user. */
  highlightEntryId?: number
  /** E.g. the composer, below the entries. */
  children?: ReactNode
}

/** An issue's messages and activity log, oldest first, filtered by tabs. */
export const IssueConversation = ({ id, entries, now, scrollable = false, highlightEntryId, children }: IssueConversationProps) => {
  const t = useTranslations("issueDetail.conversation")
  const [filter, setFilter] = useState<ConversationFilter>("all")
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = `${id}-panel`
  // A message just sent that the current tab would hide (e.g. a note sent from
  // Replies) switches to its tab. Log lines (e.g. a property edited) don't:
  // they're not what the user is looking at. Adjusted during render, so the
  // message is in the list the scroll below looks at.
  const [entryCount, setEntryCount] = useState(entries.length)
  if (entries.length !== entryCount) {
    setEntryCount(entries.length)
    const newest = entries.at(-1)
    if (entries.length > entryCount && newest?.kind === "message" && !MATCHES[filter](newest)) {
      setFilter(tabOf(newest))
    }
  }
  const shown = entries.filter(MATCHES[filter])

  // Opening a tab starts the box at the highlighted message if it shows, else at
  // the newest entry, without moving the page around it.
  useEffect(() => {
    const panel = panelRef.current
    if (!scrollable || !panel) {
      return
    }
    const highlighted = panel.querySelector<HTMLElement>("[data-highlighted]")
    // A little room above the highlighted message, so it doesn't sit flush with the box's edge.
    panel.scrollTop = highlighted
      ? panel.scrollTop + highlighted.getBoundingClientRect().top - panel.getBoundingClientRect().top - 12
      : panel.scrollHeight
  }, [scrollable, filter, highlightEntryId])

  // A message just sent scrolls every container it's in, the box and the page
  // or drawer around it, until it's in view.
  const scrolledCount = useRef(entries.length)
  const newestIsMessage = entries.at(-1)?.kind === "message"
  useEffect(() => {
    const added = entries.length > scrolledCount.current
    scrolledCount.current = entries.length
    if (added && newestIsMessage) {
      panelRef.current?.lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" })
    }
  }, [entries.length, newestIsMessage])

  return (
    <div className="flex flex-col gap-3.5">
      <FilterTabs
        label={t("filtersLabel")}
        size="sm"
        controls={panelId}
        value={filter}
        onChange={setFilter}
        items={CONVERSATION_FILTERS.map((value) => ({ value, label: t(`filters.${value}`) }))}
        className="border-b border-black/8 dark:border-white/[.145]"
      />
      <div
        ref={panelRef}
        id={panelId}
        role="tabpanel"
        // Focusable when it scrolls, so the keyboard can scroll it.
        tabIndex={scrollable ? 0 : undefined}
        className={`flex flex-col gap-3 ${
          scrollable
            ? "max-h-96 overflow-y-auto rounded-lg border border-black/8 bg-zinc-50/60 p-3 dark:border-white/[.145] dark:bg-white/[.02]"
            : ""
        }`}
      >
        {shown.length === 0 && <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("empty")}</p>}
        {shown.map((entry) =>
          entry.kind === "message" ? (
            <IssueMessage key={entry.id} entry={entry} now={now} highlighted={entry.id === highlightEntryId} />
          ) : (
            <IssueLogLine key={entry.id} entry={entry} now={now} />
          ),
        )}
      </div>
      {children}
    </div>
  )
}
