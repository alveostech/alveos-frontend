import type { AssistantActivity } from "@/app/_lib/assistant/use-assistant"

export type ActivityGroupKey = "today" | "yesterday" | "thisWeek" | "older"

export type ActivityGroup = { key: ActivityGroupKey, activities: AssistantActivity[] }

const GROUP_ORDER: ActivityGroupKey[] = ["today", "yesterday", "thisWeek", "older"]

/** Which group a date falls in, by calendar day. Weeks start on Monday. */
export const activityGroupOf = (date: Date, now: Date): ActivityGroupKey => {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7)
  if (date >= today) {
    return "today"
  }
  if (date >= yesterday) {
    return "yesterday"
  }
  return date >= monday ? "thisWeek" : "older"
}

/** The activities by group, most recent first, without empty groups. */
export const groupActivities = (activities: AssistantActivity[], now: Date): ActivityGroup[] => {
  const sorted = [...activities].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return GROUP_ORDER
    .map((key) => ({ key, activities: sorted.filter((activity) => activityGroupOf(new Date(activity.updatedAt), now) === key) }))
    .filter((group) => group.activities.length > 0)
}

/** Whether the title or an attached file's name contains the search, ignoring case. */
export const matchesActivity = (activity: AssistantActivity, search: string) => {
  const term = search.trim().toLowerCase()
  return term === ""
    || activity.title.toLowerCase().includes(term)
    || activity.exchanges.some((exchange) => exchange.files?.some((file) => file.name.toLowerCase().includes(term)))
}
