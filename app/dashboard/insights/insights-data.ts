// Isolated preview dataset. Replace this adapter when analytics endpoints exist.
// All reports, comparisons and exports derive from the same ticket records.
export const CATEGORIES = [
  "integrations",
  "billing",
  "access",
  "bugs",
  "onboarding",
] as const
export type Category = (typeof CATEGORIES)[number]
export type RequestChannel = "form" | "email" | "calls"
export const REQUEST_SOURCES = [
  { channel: "form", detail: "acme.alveos.io/support", live: true },
  { channel: "email", detail: "support@acme.alveos.io", live: true },
  { channel: "calls", detail: null, live: false },
] satisfies { channel: RequestChannel; detail: string | null; live: boolean }[]
// Half of the sample comes through the form, a third by email, the rest from calls.
// Scrambled, so every department and project gets all three channels.
const sampleChannel = (seed: number): RequestChannel => {
  const share = (seed * 7) % 100
  return share < 50 ? "form" : share < 83 ? "email" : "calls"
}
export type InsightTicket = {
  id: number
  day: number
  department: number
  project: number | null
  category: Category
  channel: RequestChannel
  resolved: boolean
  responseMinutes: number
  resolutionMinutes: number | null
  slaMet: boolean
  assisted: boolean
}

export const PREVIEW_END = "2026-09-28"
export const dateForDay = (day: number) => new Date(Date.UTC(2026, 8, 28 + day))

export const PERIODS = ["7d", "30d", "month", "year", "all"] as const
export type Period = (typeof PERIODS)[number]
/** An inclusive range of days, relative to `PREVIEW_END` (day 0). */
export type DayRange = { from: number; to: number }

const DAY_MS = 86_400_000
const END = dateForDay(0)
// The day of the given date, moved back to the month's last day when it has fewer days.
const dayOf = (year: number, month: number, date: number) => {
  const monthDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return Math.round(
    (Date.UTC(year, month, Math.min(date, monthDays)) - END.getTime()) / DAY_MS,
  )
}

// The sample covers the previous year too, so year to date has something to compare with.
export const FIRST_DAY = dayOf(END.getUTCFullYear() - 1, 0, 1)

/**
 * The days a period covers, and the ones it compares with: the same span of the
 * previous month or year to date, the days just before for the rolling ones.
 */
export const periodRanges = (
  period: Period,
): { current: DayRange; previous: DayRange | null } => {
  const year = END.getUTCFullYear()
  const month = END.getUTCMonth()
  const date = END.getUTCDate()
  if (period === "all") {
    return { current: { from: FIRST_DAY, to: 0 }, previous: null }
  }
  if (period === "month") {
    return {
      current: { from: dayOf(year, month, 1), to: 0 },
      previous: {
        from: dayOf(year, month - 1, 1),
        to: dayOf(year, month - 1, date),
      },
    }
  }
  if (period === "year") {
    return {
      current: { from: dayOf(year, 0, 1), to: 0 },
      previous: {
        from: dayOf(year - 1, 0, 1),
        to: dayOf(year - 1, month, date),
      },
    }
  }
  const days = period === "7d" ? 7 : 30
  return {
    current: { from: 1 - days, to: 0 },
    previous: { from: 1 - 2 * days, to: -days },
  }
}

// Sample tickets spread over the given department ids — none without departments —
// and the given project ids, some tickets belonging to no project.
export const sampleTickets = (
  departmentIds: number[],
  projectIds: number[] = [],
): InsightTicket[] =>
  !departmentIds.length
    ? []
    : Array.from({ length: 1 - FIRST_DAY }, (_, index) => {
        const day = FIRST_DAY + index
        const weekend = [0, 6].includes(dateForDay(day).getUTCDay())
        const volume = (weekend ? 12 : 29) + ((index * 7) % 17)
        return Array.from({ length: volume }, (_, item): InsightTicket => {
          const seed = index * 41 + item * 17
          const resolved = seed % 100 < (day < -7 ? 91 : 76)
          return {
            id: 46000 + index * 100 + item,
            day,
            department: departmentIds[(item + index) % departmentIds.length],
            project: [...projectIds, null][
              (item * 5 + index) % (projectIds.length + 1)
            ],
            category: CATEGORIES[(item * 3 + index) % CATEGORIES.length],
            channel: sampleChannel(seed),
            resolved,
            responseMinutes: 5 + (seed % (day < -30 ? 83 : 65)),
            resolutionMinutes: resolved ? 40 + (seed % 920) : null,
            slaMet: seed % 100 < (day < -30 ? 87 : 94),
            assisted: seed % 100 < (day < -30 ? 41 : 58),
          }
        })
      }).flat()

export const median = (values: number[]): number | null => {
  if (!values.length) {
    return null
  }
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2
}

export const summarize = (tickets: InsightTicket[]) => ({
  received: tickets.length,
  resolved: tickets.filter((ticket) => ticket.resolved).length,
  response: median(tickets.map((ticket) => ticket.responseMinutes)),
  resolution: median(
    tickets.flatMap((ticket) =>
      ticket.resolutionMinutes === null ? [] : [ticket.resolutionMinutes],
    ),
  ),
  sla: tickets.length
    ? (tickets.filter((ticket) => ticket.slaMet).length / tickets.length) * 100
    : null,
  assisted: tickets.filter((ticket) => ticket.assisted).length,
})

export const selectTickets = (
  tickets: InsightTicket[],
  range: DayRange,
  department: number | "all",
  project: number | "all",
) =>
  tickets.filter(
    (ticket) =>
      ticket.day >= range.from &&
      ticket.day <= range.to &&
      (department === "all" || ticket.department === department) &&
      (project === "all" || ticket.project === project),
  )

/** Every request channel with how many of the tickets came through it. */
export const channelTotals = (tickets: InsightTicket[]) =>
  REQUEST_SOURCES.map((source) => ({
    ...source,
    count: tickets.filter((ticket) => ticket.channel === source.channel).length,
  }))

/** Tickets received and resolved on each day of the range, in one pass. */
export const dailyTotals = (tickets: InsightTicket[], range: DayRange) => {
  const series = Array.from(
    { length: range.to - range.from + 1 },
    (_, index) => ({ day: range.from + index, received: 0, resolved: 0 }),
  )
  for (const ticket of tickets) {
    const row = series[ticket.day - range.from]
    if (row) {
      row.received += 1
      row.resolved += ticket.resolved ? 1 : 0
    }
  }
  return series
}

/**
 * The chart's points: one per day up to a month, one per calendar month beyond,
 * each starting at its first day in the range.
 */
export const chartTotals = (tickets: InsightTicket[], range: DayRange) => {
  const daily = dailyTotals(tickets, range)
  if (daily.length <= 31) {
    return { unit: "day" as const, series: daily }
  }
  const months = new Map<string, (typeof daily)[number]>()
  for (const row of daily) {
    const date = dateForDay(row.day)
    const key = `${date.getUTCFullYear()}-${date.getUTCMonth()}`
    const month = months.get(key) ?? { day: row.day, received: 0, resolved: 0 }
    month.received += row.received
    month.resolved += row.resolved
    months.set(key, month)
  }
  return { unit: "month" as const, series: [...months.values()] }
}

export const toCsv = (rows: (string | number)[][]) =>
  "\uFEFF" +
  rows
    .map((row) =>
      row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","),
    )
    .join("\r\n")
