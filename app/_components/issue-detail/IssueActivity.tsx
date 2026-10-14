"use client"

import { useState, type ReactNode } from "react"
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CircleDot,
  Clock,
  Link2,
  ListChecks,
  Pencil,
  Signal,
  ShieldCheck,
  Tag,
  Timer,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { FilterTabs } from "@/app/_components/filter-tabs/FilterTabs"
import {
  clausesOf,
  groupActivity,
  hiddenChanges,
  noteOf,
  type ActivityItem,
  type CommentEntry,
  type DecisionEntry,
  type EventEntry,
} from "@/app/_lib/issues/activity"
import type { ApprovalOutcome, Issue, IssueEvent } from "@/app/_lib/issues/types"
import { RichText } from "./RichText"
import { BOX, BODY_TEXT, DIVIDER, LABEL_TEXT, MUTED_TEXT, TITLE_TEXT } from "./styles"
import { useDescribeEvent } from "./use-describe-event"

type ActivityTab = "all" | "comments" | "history" | "time"

type IssueActivityProps = {
  issue: Issue
  issues: Issue[]
  me: string
  now: number
  onOpenIssue: (id: number) => void
}

const ICONS: Partial<Record<IssueEvent["type"], LucideIcon>> = {
  created: CircleDot,
  assigned: UserPlus,
  unassigned: UserPlus,
  reassigned: UserPlus,
  accepted: UserPlus,
  stage: ArrowRight,
  status: ArrowRight,
  state: ArrowRight,
  priority: Signal,
  ticketField: Pencil,
  renamed: Pencil,
  description: Pencil,
  template: Pencil,
  group: Users,
  approvalStarted: ShieldCheck,
  approvalInvalidated: ShieldCheck,
  approvalAutoApproved: ShieldCheck,
  approvalReminder: BellRing,
  approvalEscalated: BellRing,
  slaWarning: Timer,
  slaBreached: Timer,
  effort: Clock,
  spent: Clock,
  start: CalendarDays,
  due: CalendarDays,
  labelAdded: Tag,
  labelRemoved: Tag,
  taskDone: ListChecks,
  tasksAdded: ListChecks,
  linked: Link2,
}

const OUTCOME_CLASSES: Record<ApprovalOutcome, string> = {
  approved: "text-emerald-700 dark:text-[#86efac]",
  changes_requested: "text-amber-700 dark:text-[#facc15]",
  rejected: "text-red-700 dark:text-[#fca5a5]",
}

const Time = ({ at, now }: { at: number, now: number }) => {
  const format = useFormatter()
  return (
    <time dateTime={new Date(at).toISOString()} title={format.dateTime(at, { dateStyle: "medium", timeStyle: "short" })}>
      {format.relativeTime(at, now)}
    </time>
  )
}

/** One or more changes by the same person, as one compact line. */
const ChangesRow = ({ entries, who, at, now }: { entries: EventEntry[], who: string, at: number, now: number }) => {
  const t = useTranslations("issueDetail.activity")
  const format = useFormatter()
  const { sentence, clause, actorName } = useDescribeEvent()
  const [expanded, setExpanded] = useState(false)
  const Icon = ICONS[entries[0].event.type] ?? CircleDot
  const note = entries.length === 1 ? noteOf(entries[0].event) : null

  let text: ReactNode
  let hidden = 0
  if (entries.length === 1) {
    text = sentence(entries[0].event, who)
  } else {
    const clauses = clausesOf(entries)
    const said = clauses.map(clause).filter((item): item is string => item !== null)
    const unsaid = clauses.length - said.length
    if (unsaid > 0) {
      said.push(t("clause.others", { count: unsaid }))
    }
    hidden = hiddenChanges(clauses) + unsaid
    text = t.rich("grouped", {
      actor: actorName(who),
      changes: format.list(said),
      b: (chunks) => <span className="font-medium text-black dark:text-zinc-100">{chunks}</span>,
    })
  }

  return (
    <li className={`flex gap-2.5 py-1.5 text-[12.5px] ${LABEL_TEXT}`}>
      <Icon size={16} aria-hidden="true" className="mt-px shrink-0 text-zinc-400 dark:text-[#6b6b74]" />
      <div className="min-w-0 flex-1">
        <p>
          {text} <span className={MUTED_TEXT}>· </span>
          <span className={MUTED_TEXT}>
            <Time at={at} now={now} />
          </span>
          {hidden > 0 && (
            <>
              {" "}
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={expanded}
                className="ml-1 h-auto! px-1! py-0! text-[12.5px]! font-normal! text-zinc-600! underline-offset-2 hover:underline dark:text-zinc-300! dark:hover:bg-transparent!"
                onClick={() => setExpanded((open) => !open)}
              >
                {expanded ? t("hideChanges") : t("showChanges", { count: hidden })}
              </Button>
            </>
          )}
        </p>
        {note && <p className={`mt-0.5 ${BODY_TEXT}`}>{t("note", { note })}</p>}
        {expanded && (
          <ul className={`mt-1 flex flex-col gap-0.5 border-l pl-3 ${DIVIDER}`}>
            {entries.map((entry) => (
              <li key={entry.id}>{sentence(entry.event, who)}</li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

const CommentCard = ({ entry, issues, me, now, onOpenIssue }: { entry: CommentEntry } & Omit<IssueActivityProps, "issue">) => {
  const t = useTranslations("issueDetail")
  const { actorName } = useDescribeEvent()
  return (
    <li className="flex gap-3 py-2">
      <Avatar name={actorName(entry.who)} size="md" ring="none" />
      <article className={`${BOX} min-w-0 flex-1 px-4 py-3`}>
        <p className={`flex flex-wrap items-baseline gap-x-1.5 text-[12.5px] ${MUTED_TEXT}`}>
          <span className={`font-medium ${TITLE_TEXT}`}>{actorName(entry.who)}</span>
          <span>·</span>
          <Time at={entry.at} now={now} />
          {entry.internal !== undefined && (
            <>
              <span>·</span>
              <span>{t(entry.internal ? "commentKind.internal" : "commentKind.public")}</span>
            </>
          )}
        </p>
        <p className={`mt-1.5 text-sm whitespace-pre-wrap ${BODY_TEXT}`}>
          <RichText text={entry.text} me={me} issues={issues} onOpenIssue={onOpenIssue} />
        </p>
      </article>
    </li>
  )
}

/** An approver's decision reads like a comment: who, what they decided, why. */
const DecisionCard = ({ entry, now }: { entry: DecisionEntry, now: number }) => {
  const t = useTranslations("issueDetail.activity")
  const tChannel = useTranslations("ticket.channel")
  const { actorName } = useDescribeEvent()
  const { event } = entry
  const values = {
    actor: actorName(entry.who),
    level: event.level + 1,
    b: (chunks: ReactNode) => <span className={`font-medium ${TITLE_TEXT}`}>{chunks}</span>,
    outcome: (chunks: ReactNode) => <span className={OUTCOME_CLASSES[event.outcome]}>{chunks}</span>,
  }
  return (
    <li className="flex gap-3 py-2">
      <Avatar name={actorName(entry.who)} size="md" ring="none" />
      <article className={`${BOX} min-w-0 flex-1 px-4 py-3`}>
        <p className={`text-[12.5px] ${MUTED_TEXT}`}>
          {event.onBehalfOf
            ? t.rich(`decisionFor.${event.outcome}`, { ...values, name: event.onBehalfOf })
            : t.rich(`decision.${event.outcome}`, values)}{" "}
          · <Time at={entry.at} now={now} /> · {tChannel(event.channel)}
        </p>
        {event.note && <p className={`mt-1.5 text-sm whitespace-pre-wrap ${BODY_TEXT}`}>{event.note}</p>}
      </article>
    </li>
  )
}

const TimeLog = ({ issue, now }: { issue: Issue, now: number }) => {
  const t = useTranslations("issueDetail.timeLog")
  const entries = [...issue.timeLog].sort((a, b) => b.at - a.at)
  if (entries.length === 0) {
    return <p className={`py-3 text-[12.5px] ${LABEL_TEXT}`}>{t("empty")}</p>
  }
  return (
    <div className="flex flex-col gap-2">
      <p className={`text-[12.5px] ${LABEL_TEXT}`}>
        {t.rich("total", { hours: issue.spent ?? 0, mono: (chunks) => <span className={`font-mono ${TITLE_TEXT}`}>{chunks}</span> })}
      </p>
      <ul className={`${BOX} divide-y ${DIVIDER} dark:divide-[#222227]`}>
        {entries.map((entry) => (
          <li key={entry.id} className={`flex items-baseline gap-3 px-4 py-2.5 text-[12.5px] ${LABEL_TEXT}`}>
            <span className={`w-14 shrink-0 font-mono ${TITLE_TEXT}`}>{t("hoursValue", { hours: entry.hours })}</span>
            <span className="min-w-0 flex-1">
              <span className={TITLE_TEXT}>{entry.who}</span>
              {entry.note && <span className={BODY_TEXT}> · {entry.note}</span>}
            </span>
            <span className={MUTED_TEXT}>
              <Time at={entry.at} now={now} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Everything that happened to the issue, oldest first, filtered by tab. */
export const IssueActivity = ({ issue, issues, me, now, onOpenIssue }: IssueActivityProps) => {
  const t = useTranslations("issueDetail.activity")
  const [tab, setTab] = useState<ActivityTab>("all")
  const panelId = `issue-${issue.id}-activity`

  const items = groupActivity(issue.activity)
  const shown = items.filter((item: ActivityItem) =>
    tab === "comments" ? item.kind !== "changes" : tab === "history" ? item.kind !== "comment" : true,
  )

  return (
    <section aria-label={t("label")} className="flex flex-col gap-3">
      <FilterTabs
        label={t("tabsLabel")}
        controls={panelId}
        value={tab}
        onChange={setTab}
        size="sm"
        className={`border-b ${DIVIDER}`}
        items={[
          { value: "all", label: t("tabs.all") },
          { value: "comments", label: t("tabs.comments") },
          { value: "history", label: t("tabs.history") },
          { value: "time", label: t("tabs.time") },
        ]}
      />
      <div id={panelId} role="tabpanel" aria-label={t(`tabs.${tab}`)}>
        {tab === "time" ? (
          <TimeLog issue={issue} now={now} />
        ) : shown.length === 0 ? (
          <p className={`py-3 text-[12.5px] ${LABEL_TEXT}`}>{t(`empty.${tab}`)}</p>
        ) : (
          <ol className="flex flex-col">
            {shown.map((item) =>
              item.kind === "comment" ? (
                <CommentCard key={item.id} entry={item.entry} issues={issues} me={me} now={now} onOpenIssue={onOpenIssue} />
              ) : item.kind === "decision" ? (
                <DecisionCard key={item.id} entry={item.entry} now={now} />
              ) : (
                <ChangesRow key={item.id} entries={item.entries} who={item.who} at={item.at} now={now} />
              ),
            )}
          </ol>
        )}
      </div>
    </section>
  )
}
