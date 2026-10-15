import type { Issue, TicketType } from "./types"

/*
 * Queue routing: a ticket goes to a group first, then to one of its members.
 * Pure — the round-robin cursor lives with the caller.
 */

export type RoutingStrategy = "round_robin" | "least_loaded" | "skills"

export type RoutingRule = {
  /** A rule with no condition matches everything: keep it last, as the default. */
  types?: TicketType[]
  categories?: string[]
  group: string
  strategy: RoutingStrategy
}

export type GroupDefinition = {
  name: string
  members: string[]
  /** Member → categories they are good at, for the `skills` strategy. */
  skills?: Record<string, string[]>
}

export const routeFor = (rules: RoutingRule[], issue: Issue): RoutingRule | null =>
  rules.find(
    (rule) =>
      (!rule.types || rule.types.includes(issue.ticket.type)) &&
      (!rule.categories || (!!issue.ticket.category && rule.categories.includes(issue.ticket.category))),
  ) ?? null

const isActive = (issue: Issue) =>
  issue.state === "open" && !["resolved", "closed", "rejected"].includes(issue.ticket.stage)

const leastLoaded = (members: string[], issues: Issue[]) => {
  const load = (name: string) => issues.filter((issue) => isActive(issue) && issue.assignees.includes(name)).length
  return members.reduce<string | null>((best, name) => (best === null || load(name) < load(best) ? name : best), null)
}

/** Who in the group takes the ticket. `cursor` counts the round-robin picks made so far. */
export const pickAssignee = (
  strategy: RoutingStrategy,
  group: GroupDefinition,
  issue: Issue,
  issues: Issue[],
  cursor: number,
): string | null => {
  if (group.members.length === 0) {
    return null
  }
  if (strategy === "round_robin") {
    return group.members[cursor % group.members.length]
  }
  if (strategy === "skills") {
    const skilled = group.members.filter(
      (name) => !!issue.ticket.category && (group.skills?.[name] ?? []).includes(issue.ticket.category),
    )
    if (skilled.length > 0) {
      return leastLoaded(skilled, issues)
    }
  }
  return leastLoaded(group.members, issues)
}
