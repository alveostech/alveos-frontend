"use client"

import type { ReactNode } from "react"
import { useFormatter, useTranslations } from "next-intl"
import { parseDay } from "@/app/_lib/issues/query"
import { SYSTEM_ACTOR, type Issue, type IssueEvent, type TicketLevel, type TicketType } from "@/app/_lib/issues/types"
import { RichText } from "./RichText"

type IssueTimelineProps = {
  issue: Issue
  issues: Issue[]
  me: string
  now: number
  onOpenIssue: (id: number) => void
}

/** Every change and comment on the issue, oldest first. */
export const IssueTimeline = ({ issue, issues, me, now, onOpenIssue }: IssueTimelineProps) => {
  const t = useTranslations("issueDetail.activity")
  const tStatus = useTranslations("issueFields.status")
  const tPriority = useTranslations("issueFields.priority")
  const tTemplate = useTranslations("issueTemplates")
  const tTicket = useTranslations("ticket")
  const tKind = useTranslations("issueDetail.commentKind")
  const format = useFormatter()
  const day = (value: string) => format.dateTime(parseDay(value), { day: "numeric", month: "short" })

  // The actor is part of each message, so word order stays right in every language.
  const describe = (event: IssueEvent, actor: string): ReactNode => {
    const b = (chunks: ReactNode) => <span className="font-medium text-black dark:text-zinc-50">{chunks}</span>
    const say = (key: Parameters<typeof t.rich>[0], values: Record<string, string | number> = {}) =>
      t.rich(key, { ...values, actor, b })
    switch (event.type) {
      case "created":
        return say("created", { status: tStatus(event.status) })
      case "status":
        return say("status", { status: tStatus(event.to) })
      case "priority":
        return event.to ? say("priority", { priority: tPriority(event.to) }) : say("priorityRemoved")
      case "assigned":
        return say("assigned", { name: event.name })
      case "unassigned":
        return say("unassigned", { name: event.name })
      case "reassigned":
        return say("reassigned", { name: event.name })
      case "accepted":
        return say("accepted")
      case "renamed":
        return say("renamed", { title: event.title })
      case "description":
        return say("description")
      case "state":
        return say(`state.${event.to}`)
      case "effort":
        return event.hours === null ? say("effortRemoved") : say("effort", { hours: event.hours })
      case "spent":
        return event.hours === null ? say("spentRemoved") : say("spent", { hours: event.hours })
      case "start":
        return event.date ? say("start", { date: day(event.date) }) : say("startRemoved")
      case "due":
        return event.date ? say("due", { date: day(event.date) }) : say("dueRemoved")
      case "labelAdded":
        return say("labelAdded", { name: event.name })
      case "labelRemoved":
        return say("labelRemoved", { name: event.name })
      case "drop":
        return event.name ? say("drop", { name: event.name }) : say("dropRemoved")
      case "taskDone":
        return say("taskDone", { text: event.text })
      case "tasksAdded":
        return say("tasksAdded", { count: event.count })
      case "template":
        return say("template", { template: tTemplate(`${event.template}.name`) })
      case "stage":
        return event.to === "waiting" && event.reason
          ? say("stageWaiting", { reason: tTicket(`waitReason.${event.reason}`) })
          : say("stage", { stage: tTicket(`stage.${event.to}`) })
      case "approvalStarted":
        return event.round > 1
          ? say("approvalRestarted", { rule: event.rule, round: event.round })
          : say("approvalStarted", { rule: event.rule })
      case "approvalDecision": {
        const values = { level: event.level + 1, channel: tTicket(`channel.${event.channel}`) }
        return event.onBehalfOf
          ? say(`approvalDecisionFor.${event.outcome}`, { ...values, name: event.onBehalfOf })
          : say(`approvalDecision.${event.outcome}`, values)
      }
      case "approvalInvalidated":
        return say("approvalInvalidated", { field: tTicket(`fieldName.${event.field}`) })
      case "approvalReminder":
        return say("approvalReminder", { level: event.level + 1, names: format.list(event.names) })
      case "approvalEscalated":
        return say("approvalEscalated", { level: event.level + 1, names: format.list(event.names) })
      case "approvalAutoApproved":
        return say("approvalAutoApproved", { level: event.level + 1 })
      case "group":
        return event.note ? say("group", { group: event.to }) : say("groupRouted", { group: event.to })
      case "ticketField": {
        const field = tTicket(`fieldName.${event.field}`)
        if (event.value === null) {
          return say("ticketFieldCleared", { field })
        }
        const value =
          event.field === "type"
            ? tTicket(`type.${event.value as TicketType}`)
            : event.field === "impact" || event.field === "urgency"
              ? tTicket(`level.${event.value as TicketLevel}`)
              : event.value
        return say("ticketField", { field, value })
      }
      case "slaWarning":
        return say("slaWarning", { metric: tTicket(`sla.metric.${event.metric}`) })
      case "slaBreached":
        return say("slaBreached", { metric: tTicket(`sla.metric.${event.metric}`) })
      case "linked":
        return say("linked", { id: event.id })
    }
  }

  /** What was written along with a move: the reason for a hold, a rejection, a transfer. */
  const noteOf = (event: IssueEvent) =>
    (event.type === "stage" || event.type === "group" || event.type === "approvalDecision") && event.note ? event.note : null

  const entries = [...issue.activity].sort((a, b) => a.at - b.at)

  return (
    <ol aria-label={t("label")} className="ml-3 flex flex-col border-l-2 border-black/8 pl-5 dark:border-white/[.145]">
      {entries.map((entry) => {
        const when = (
          <time dateTime={new Date(entry.at).toISOString()} className="text-xs text-zinc-400 dark:text-zinc-500">
            {format.relativeTime(entry.at, now)}
          </time>
        )
        if (entry.kind === "comment") {
          return (
            <li key={entry.id} className="relative py-2">
              <span aria-hidden="true" className="absolute top-4 -left-[27px] size-2.5 rounded-full border-2 border-blue-500 bg-white dark:bg-zinc-950" />
              <div className="rounded-lg border border-black/8 dark:border-white/[.145]">
                <div className="flex items-center gap-2 rounded-t-lg border-b border-black/8 bg-zinc-50 px-3 py-1.5 text-xs dark:border-white/[.145] dark:bg-white/[.03]">
                  <span className="font-semibold text-black dark:text-zinc-50">{entry.who}</span>
                  {when}
                  {entry.internal !== undefined && (
                    <span className="ml-auto font-medium text-zinc-600 dark:text-zinc-400">
                      {tKind(entry.internal ? "internal" : "public")}
                    </span>
                  )}
                </div>
                <p className="px-3 py-2 text-sm whitespace-pre-wrap text-black dark:text-zinc-100">
                  <RichText text={entry.text} me={me} issues={issues} onOpenIssue={onOpenIssue} />
                </p>
              </div>
            </li>
          )
        }
        return (
          <li key={entry.id} className="relative py-1.5 text-sm text-zinc-600 dark:text-zinc-400">
            <span aria-hidden="true" className="absolute top-3 -left-[27px] size-2.5 rounded-full border-2 border-black/20 bg-white dark:border-white/30 dark:bg-zinc-950" />
            {describe(entry.event, entry.who === SYSTEM_ACTOR ? tTicket("system") : entry.who)}{" "}
            {when}
            {noteOf(entry.event) && (
              <span className="mt-0.5 block text-zinc-700 dark:text-zinc-300">{t("note", { note: noteOf(entry.event) ?? "" })}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
