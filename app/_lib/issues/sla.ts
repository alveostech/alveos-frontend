import type { Issue, IssuePriority, SlaMetric, TicketLevel, TicketStage, WaitReason } from "./types"

/*
 * SLA timers, counted in working minutes of a business calendar and rebuilt
 * from the ticket's event log — so a timer can never drift from the history.
 * Pure: the clock is always passed in.
 */

export type BusinessCalendar = {
  site: string
  /** Opening and closing minute of each weekday (0 = Sunday), in local time; `null` when closed. */
  hours: Record<number, [open: number, close: number] | null>
  /** `YYYY-MM-DD`. */
  holidays: string[]
}

export type SlaBreachAction = "notify" | "assign_lead" | "raise_urgency"

export type SlaPolicy = {
  /** Working minutes allowed, per priority. */
  targets: Record<IssuePriority, Record<SlaMetric, number>>
  /** Share of the target after which the timer counts as at risk. */
  warnAt: number
  /** The resolution clock stops in these stages, and while waiting for these reasons. */
  pause: { stages: TicketStage[], waitReasons: WaitReason[] }
  onBreach: SlaBreachAction[]
}

export type PriorityMatrix = Record<TicketLevel, Record<TicketLevel, IssuePriority>>

/** Priority is read off impact × urgency, never picked freely. */
export const priorityFor = (matrix: PriorityMatrix, impact: TicketLevel | null, urgency: TicketLevel | null) =>
  impact && urgency ? matrix[impact][urgency] : null

const MINUTE_MS = 60 * 1000

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`

/** The working window of the day `offset` days after `from`'s day, or `null` when closed. */
const windowOf = (calendar: BusinessCalendar, from: number, offset: number): [number, number] | null => {
  const start = new Date(from)
  const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset)
  const hours = calendar.hours[day.getDay()]
  if (!hours || calendar.holidays.includes(dayKey(day))) {
    return null
  }
  const at = (minute: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute).getTime()
  return [at(hours[0]), at(hours[1])]
}

/** Working minutes between two instants. */
export const businessMinutesBetween = (calendar: BusinessCalendar, from: number, to: number) => {
  let total = 0
  for (let offset = 0; ; offset++) {
    const dayStart = new Date(from)
    dayStart.setHours(0, 0, 0, 0)
    dayStart.setDate(dayStart.getDate() + offset)
    if (dayStart.getTime() >= to) {
      break
    }
    const window = windowOf(calendar, from, offset)
    if (window) {
      total += Math.max(0, Math.min(to, window[1]) - Math.max(from, window[0]))
    }
  }
  return Math.floor(total / MINUTE_MS)
}

/** The instant `minutes` working minutes after `from`. */
export const addBusinessMinutes = (calendar: BusinessCalendar, from: number, minutes: number) => {
  let left = minutes * MINUTE_MS
  // A year of closed days means the calendar has no working hours at all.
  for (let offset = 0; offset < 366; offset++) {
    const window = windowOf(calendar, from, offset)
    if (!window) {
      continue
    }
    const start = Math.max(from, window[0])
    const available = window[1] - start
    if (available <= 0) {
      continue
    }
    if (left <= available) {
      return start + left
    }
    left -= available
  }
  return from + minutes * MINUTE_MS
}

type StageSpan = { stage: TicketStage, waitReason: WaitReason | null, from: number, to: number }

/** The stages the ticket went through, read from the log. */
export const stageSpans = (issue: Issue, now: number): StageSpan[] => {
  const moves = issue.activity
    .flatMap((entry) => (entry.kind === "event" && entry.event.type === "stage" ? [{ at: entry.at, event: entry.event }] : []))
    .sort((a, b) => a.at - b.at)
  const first: TicketStage = moves[0]?.event.from ?? issue.ticket.stage
  const points = [
    { stage: first, waitReason: moves.length ? null : issue.ticket.waitReason, at: issue.createdAt },
    ...moves.map((move) => ({ stage: move.event.to, waitReason: move.event.reason ?? null, at: move.at })),
  ]
  return points.map((point, index) => ({
    stage: point.stage,
    waitReason: point.waitReason,
    from: point.at,
    to: points[index + 1]?.at ?? now,
  }))
}

/**
 * `ok`, `warning`, `breached`: the clock is running. `paused`: it stopped for
 * now. `met`, `missed`: it stopped for good, inside or outside the target.
 */
export type SlaState = "ok" | "warning" | "breached" | "paused" | "met" | "missed"

export type SlaStatus = {
  metric: SlaMetric
  state: SlaState
  /** Working minutes. */
  target: number
  elapsed: number
  /** Negative once the target is passed. */
  remaining: number
  /** When the target runs out if the clock keeps running; `null` unless it is running. */
  deadline: number | null
  breachedAt: number | null
}

const STOPPED_STAGES: TicketStage[] = ["resolved", "closed", "rejected"]

/** The timer of one metric, or `null` when the ticket has no priority to take a target from. */
export const slaStatus = (
  issue: Issue,
  metric: SlaMetric,
  policy: SlaPolicy,
  calendar: BusinessCalendar,
  now: number,
): SlaStatus | null => {
  if (!issue.priority) {
    return null
  }
  const target = policy.targets[issue.priority][metric]
  const answeredAt = metric === "first_response" ? issue.ticket.firstResponseAt : null
  const end = answeredAt ?? now
  let elapsed = 0
  let breachedAt: number | null = null
  let last: "running" | "paused" | "stopped" = "running"

  for (const span of stageSpans(issue, now)) {
    const stopped = STOPPED_STAGES.includes(span.stage)
    const paused =
      metric === "resolution" &&
      (policy.pause.stages.includes(span.stage) ||
        (span.stage === "waiting" && !!span.waitReason && policy.pause.waitReasons.includes(span.waitReason)))
    last = stopped ? "stopped" : paused ? "paused" : "running"
    const to = Math.min(span.to, end)
    if (last !== "running" || to <= span.from) {
      continue
    }
    const minutes = businessMinutesBetween(calendar, span.from, to)
    if (breachedAt === null && elapsed + minutes > target) {
      breachedAt = addBusinessMinutes(calendar, span.from, target - elapsed)
    }
    elapsed += minutes
  }

  const remaining = target - elapsed
  const done = answeredAt !== null || last === "stopped"
  const state: SlaState = done
    ? remaining < 0
      ? "missed"
      : "met"
    : last === "paused"
      ? "paused"
      : remaining < 0
        ? "breached"
        : elapsed >= target * policy.warnAt
          ? "warning"
          : "ok"
  const running = state === "ok" || state === "warning"
  return {
    metric,
    state,
    target,
    elapsed,
    remaining,
    deadline: running ? addBusinessMinutes(calendar, now, remaining) : null,
    breachedAt,
  }
}

/** The timer that matters most right now: the first response until it's given, then the resolution. */
export const leadingSla = (issue: Issue, policy: SlaPolicy, calendar: BusinessCalendar, now: number) => {
  const response = slaStatus(issue, "first_response", policy, calendar, now)
  const live = (status: SlaStatus | null) => !!status && ["ok", "warning", "breached"].includes(status.state)
  return live(response) ? response : slaStatus(issue, "resolution", policy, calendar, now)
}
