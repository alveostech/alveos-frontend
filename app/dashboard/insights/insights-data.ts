// Isolated preview dataset. Replace this adapter when analytics endpoints exist.
// All reports, comparisons and exports derive from the same ticket records.
export const DEPARTMENTS = ["support", "engineering", "operations"] as const
export const CATEGORIES = [
  "integrations",
  "billing",
  "access",
  "bugs",
  "onboarding",
] as const
export type Department = (typeof DEPARTMENTS)[number]
export type Category = (typeof CATEGORIES)[number]
export type InsightTicket = {
  id: number
  day: number
  department: Department
  category: Category
  resolved: boolean
  responseMinutes: number
  resolutionMinutes: number | null
  slaMet: boolean
  assisted: boolean
}

export const PREVIEW_END = "2026-09-28"
export const dateForDay = (day: number) => new Date(Date.UTC(2026, 8, 28 + day))

export const SAMPLE_TICKETS: InsightTicket[] = Array.from(
  { length: 60 },
  (_, index) => {
    const day = index - 59
    const weekend = [0, 6].includes(dateForDay(day).getUTCDay())
    const volume = (weekend ? 12 : 29) + ((index * 7) % 17)
    return Array.from({ length: volume }, (_, item): InsightTicket => {
      const seed = index * 41 + item * 17
      const resolved = seed % 100 < (day < -7 ? 91 : 76)
      return {
        id: 46000 + index * 100 + item,
        day,
        department: DEPARTMENTS[(item + index) % DEPARTMENTS.length],
        category: CATEGORIES[(item * 3 + index) % CATEGORIES.length],
        resolved,
        responseMinutes: 5 + (seed % (day < -30 ? 83 : 65)),
        resolutionMinutes: resolved ? 40 + (seed % 920) : null,
        slaMet: seed % 100 < (day < -30 ? 87 : 94),
        assisted: seed % 100 < (day < -30 ? 41 : 58),
      }
    })
  },
).flat()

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
  days: number,
  department: string,
  previous = false,
) =>
  SAMPLE_TICKETS.filter(
    (ticket) =>
      ticket.day <= (previous ? -days : 0) &&
      ticket.day > (previous ? -days * 2 : -days) &&
      (department === "all" || ticket.department === department),
  )

export const toCsv = (rows: (string | number)[][]) =>
  "\uFEFF" +
  rows
    .map((row) =>
      row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","),
    )
    .join("\r\n")
