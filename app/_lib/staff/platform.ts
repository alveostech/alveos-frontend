import type client from "@/sdk/client"

type Data<T extends (...args: never[]) => Promise<{ data: unknown }>> = Awaited<ReturnType<T>>["data"]

export type PlatformOverview = Data<typeof client.staff.getPlatformOverview>
export type PlatformOrganization = Data<typeof client.staff.listPlatformOrganizations>["items"][number]
export type PlatformUser = Data<typeof client.staff.listPlatformUsers>["items"][number]
export type PlatformOrganizationUsage = Data<typeof client.staff.getPlatformOrganizationUsage>
export type PlatformAiUsage = Data<typeof client.staff.getPlatformAiUsage>

/** What a usage breakdown has in common, the platform's or an organization's. */
export type UsageBreakdown = Pick<PlatformAiUsage, "from" | "to" | "costUsd" | "calls" | "unpricedCalls" | "byOperation" | "byDay">

export type AiUsageOperation = UsageBreakdown["byOperation"][number]["operation"]

/** Dollars as the dashboard shows a cost: cents, more digits only for an amount under a cent. */
export const usdCost = (value: number) =>
  ({ style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: value > 0 && value < 0.01 ? 4 : 2 }) as const

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Every UTC day of the range, oldest first, with its cost: the API only returns the days with calls, a
 * chart needs the empty ones at 0.
 */
export const dailyCost = ({ from, to, byDay }: Pick<UsageBreakdown, "from" | "to" | "byDay">) => {
  const costs = new Map(byDay.map((day) => [day.day, day.costUsd]))
  const start = new Date(from)
  const days: { day: Date, costUsd: number }[] = []
  for (let time = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()); time < new Date(to).getTime(); time += DAY_MS) {
    const day = new Date(time)
    days.push({ day, costUsd: costs.get(day.toISOString().slice(0, 10)) ?? 0 })
  }
  return days
}
