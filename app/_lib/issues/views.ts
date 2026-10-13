import type { Issue, IssuePriority, IssueStatus } from "./types"
import { ISSUE_PRIORITIES, ISSUE_STATUSES } from "./types"
import { isOverdue } from "./query"

export const BUILT_IN_VIEWS = [
  "overview",
  "mine",
  "team",
  "mentions",
  "queue",
  "approvals",
] as const
export type BuiltInViewId = (typeof BUILT_IN_VIEWS)[number]

export const VIEW_ICONS = ["calendar", "target", "flag", "bolt", "folder", "tag", "star", "people"] as const
export type ViewIcon = (typeof VIEW_ICONS)[number]

export const SEGMENTS = ["unread", "all", "open", "urgent", "progress", "review", "closed"] as const
export type SegmentId = (typeof SEGMENTS)[number]

export type ViewLayout = "overview" | "board" | "columns" | "split" | "queue"
export type ColumnsBy = "status" | "priority"
export type BoardId = "mine" | "team"

export type ViewDefinition = {
  id: string
  /** Set on built-in views, whose name is translated. */
  builtIn?: BuiltInViewId
  /** Set on custom views, whose name is typed by the user. */
  name?: string
  icon?: ViewIcon
  layout: ViewLayout
  /** Always applied, and not shown in the search bar. */
  fixed: string
  /** What the search bar starts with; the user can change it. */
  defaultQuery: string
  /** The segment a view opens on; views without one show no segment tabs. */
  segment?: SegmentId
  /** Boards whose lanes the user can reorder and hide. */
  board?: BoardId
  columnsBy?: ColumnsBy
  sortByDue?: boolean
  /** Hides the quick filters. */
  simple?: boolean
}

export const BUILT_IN_VIEW_DEFINITIONS: ViewDefinition[] = [
  { id: "overview", builtIn: "overview", layout: "overview", fixed: "", defaultQuery: "", simple: true },
  { id: "mine", builtIn: "mine", layout: "board", fixed: "assignee:@me is:open", defaultQuery: "", board: "mine" },
  { id: "team", builtIn: "team", layout: "columns", fixed: "is:open", defaultQuery: "", segment: "open", board: "team", simple: true },
  { id: "mentions", builtIn: "mentions", layout: "split", fixed: "mentions:@me", defaultQuery: "", segment: "unread", simple: true },
  // After the tracker's views, so their 1–4 shortcuts stay where they were.
  { id: "queue", builtIn: "queue", layout: "queue", fixed: "", defaultQuery: "", simple: true },
  { id: "approvals", builtIn: "approvals", layout: "split", fixed: "approval:@me", defaultQuery: "", simple: true },
]

export type CustomViewLayout = "status" | "priority" | "split"

/** A view saved by the user: a filter plus how to lay it out. */
export type CustomView = {
  id: string
  name: string
  icon: ViewIcon
  query: string
  layout: CustomViewLayout
  segment: SegmentId
}

export const customViewDefinition = (view: CustomView): ViewDefinition => ({
  id: view.id,
  name: view.name,
  icon: view.icon,
  layout: view.layout === "split" ? "split" : "columns",
  columnsBy: view.layout === "priority" ? "priority" : "status",
  fixed: view.query,
  defaultQuery: "",
  segment: view.segment,
  sortByDue: /due:/i.test(view.query),
  simple: true,
})

export const segmentsFor = (view: ViewDefinition): SegmentId[] =>
  SEGMENTS.filter((segment) => segment !== "unread" || view.id === "mentions")

export const segmentMatches = (
  segment: SegmentId,
  issue: Issue,
  isUnread: (issue: Issue) => boolean,
) => {
  switch (segment) {
    case "unread":
      return isUnread(issue)
    case "all":
      return true
    case "open":
      return issue.state === "open"
    case "urgent":
      return issue.state === "open" && issue.priority === "urgent"
    case "progress":
      return issue.state === "open" && issue.status === "progress"
    case "review":
      return issue.state === "open" && issue.status === "review"
    case "closed":
      return issue.state !== "open"
  }
}

/* ---------- board lanes ---------- */

export type SmartLaneId = "_new" | "_urgent" | "_late" | "_fav"
export type LaneId = IssueStatus | SmartLaneId

export const BOARD_LANES: Record<BoardId, LaneId[]> = {
  mine: ["_new", "_urgent", "_late", "_fav", ...ISSUE_STATUSES],
  team: ["_late", ...ISSUE_STATUSES],
}

export const isStatusLane = (lane: LaneId): lane is IssueStatus =>
  (ISSUE_STATUSES as readonly string[]).includes(lane)

export type BoardLayout = { order: LaneId[], hidden: LaneId[] }

/** The saved order, cleaned of unknown lanes and completed with any new ones. */
export const laneOrder = (board: BoardId, layout: BoardLayout | undefined): LaneId[] => {
  const lanes = BOARD_LANES[board]
  const order = (layout?.order ?? []).filter((lane) => lanes.includes(lane))
  return [...order, ...lanes.filter((lane) => !order.includes(lane))]
}

export const visibleLanes = (board: BoardId, layout: BoardLayout | undefined): LaneId[] => {
  const hidden = new Set(layout?.hidden ?? [])
  return laneOrder(board, layout).filter((lane) => !hidden.has(lane))
}

export const NEW_ISSUE_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000

export type LaneContext = { now: number, stars: ReadonlySet<number> }

/**
 * The one visible lane an issue lands in. My work: released, then late,
 * urgent, favourite, new, else its status. Team: late, else its status.
 */
export const laneOf = (
  board: BoardId,
  issue: Issue,
  visible: ReadonlySet<LaneId>,
  context: LaneContext,
): LaneId => {
  if (issue.status === "done") {
    return "done"
  }
  if (visible.has("_late") && isOverdue(issue, context.now)) {
    return "_late"
  }
  if (board === "team") {
    return issue.status
  }
  if (visible.has("_urgent") && issue.priority === "urgent") {
    return "_urgent"
  }
  if (visible.has("_fav") && context.stars.has(issue.id)) {
    return "_fav"
  }
  if (
    visible.has("_new") &&
    issue.status === "todo" &&
    context.now - issue.createdAt < NEW_ISSUE_DAYS * DAY_MS
  ) {
    return "_new"
  }
  return issue.status
}

/* ---------- sorting ---------- */

const PRIORITY_RANK: Record<IssuePriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 }

export const priorityRank = (priority: IssuePriority | null) =>
  priority ? PRIORITY_RANK[priority] : ISSUE_PRIORITIES.length

export const byRecentUpdate = (a: Issue, b: Issue) => b.updatedAt - a.updatedAt

export const byPriorityThenUpdate = (a: Issue, b: Issue) =>
  priorityRank(a.priority) - priorityRank(b.priority) || byRecentUpdate(a, b)

export const byDueThenUpdate = (a: Issue, b: Issue) =>
  (a.due ?? "9999").localeCompare(b.due ?? "9999") || byRecentUpdate(a, b)
