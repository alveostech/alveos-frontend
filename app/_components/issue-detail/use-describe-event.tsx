"use client"

import type { ReactNode } from "react"
import { useFormatter, useTranslations } from "next-intl"
import type { ChangeClause } from "@/app/_lib/issues/activity"
import { parseDay } from "@/app/_lib/issues/query"
import { SYSTEM_ACTOR, type IssueEvent, type TicketLevel, type TicketType } from "@/app/_lib/issues/types"

type TicketFieldEvent = Extract<IssueEvent, { type: "ticketField" }>

/** Turns log entries into sentences: a whole one per change, or a clause for a grouped line. */
export const useDescribeEvent = () => {
  const t = useTranslations("issueDetail.activity")
  const tStatus = useTranslations("issueFields.status")
  const tPriority = useTranslations("issueFields.priority")
  const tTemplate = useTranslations("issueTemplates")
  const tTicket = useTranslations("ticket")
  const format = useFormatter()
  const day = (value: string) => format.dateTime(parseDay(value), { day: "numeric", month: "short" })

  const actorName = (who: string) => (who === SYSTEM_ACTOR ? tTicket("system") : who)

  const fieldValue = (event: TicketFieldEvent) =>
    event.field === "type"
      ? tTicket(`type.${event.value as TicketType}`)
      : event.field === "impact" || event.field === "urgency"
        ? tTicket(`level.${event.value as TicketLevel}`)
        : (event.value ?? "")

  // The actor is part of each message, so word order stays right in every language.
  const sentence = (event: IssueEvent, who: string): ReactNode => {
    const actor = actorName(who)
    const b = (chunks: ReactNode) => <span className="font-medium text-black dark:text-zinc-100">{chunks}</span>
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
        return event.value === null ? say("ticketFieldCleared", { field }) : say("ticketField", { field, value: fieldValue(event) })
      }
      case "slaWarning":
        return say("slaWarning", { metric: tTicket(`sla.metric.${event.metric}`) })
      case "slaBreached":
        return say("slaBreached", { metric: tTicket(`sla.metric.${event.metric}`) })
      case "linked":
        return say("linked", { id: event.id })
    }
  }

  /** The clause without its actor, for a grouped line; `null` when this kind of change has none. */
  const clause = (item: ChangeClause): string | null => {
    const c = (key: Parameters<typeof t>[0], values: Record<string, string | number> = {}) => t(key, values)
    switch (item.kind) {
      case "assigned":
      case "unassigned":
      case "labelAdded":
      case "labelRemoved":
        return c(`clause.${item.kind}`, { names: format.list(item.names), count: item.names.length })
      case "fields":
        return item.events.length === 1
          ? c("clause.field", { field: tTicket(`fieldName.${item.events[0].field}`), value: fieldValue(item.events[0]) })
          : c("clause.fields", { fields: format.list(item.events.map((event) => tTicket(`fieldName.${event.field}`))) })
    }
    const { event } = item
    switch (event.type) {
      case "created":
        return c("clause.created")
      case "stage":
        return event.to === "waiting" ? null : c("clause.stage", { stage: tTicket(`stage.${event.to}`) })
      case "status":
        return c("clause.status", { status: tStatus(event.to) })
      case "priority":
        return event.to ? c("clause.priority", { priority: tPriority(event.to) }) : null
      case "group":
        return c("clause.group", { group: event.to })
      case "approvalStarted":
        return c("clause.approvalStarted")
      case "due":
        return event.date ? c("clause.due", { date: day(event.date) }) : null
      case "start":
        return event.date ? c("clause.start", { date: day(event.date) }) : null
      case "effort":
        return event.hours === null ? null : c("clause.effort", { hours: event.hours })
      case "spent":
        return event.hours === null ? null : c("clause.spent", { hours: event.hours })
      case "accepted":
        return c("clause.accepted")
      case "description":
        return c("clause.description")
      case "renamed":
        return c("clause.renamed", { title: event.title })
      case "tasksAdded":
        return c("clause.tasksAdded", { count: event.count })
      case "taskDone":
        return c("clause.taskDone", { text: event.text })
      default:
        return null
    }
  }

  return { sentence, clause, actorName }
}
