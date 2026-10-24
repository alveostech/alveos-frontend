// Mock fixtures for a project's Overview tab, until the API has them. X200
// rollout gets the wireframe's data; other projects a plainer overview built
// from their summary. Dates are relative to now.
import { DEVELOPMENT, OPERATIONS, SUPPORT, X200_ROLLOUT } from "./mock-config"
import { toDateKey } from "./my-work"
import type { IssueStatusKind, ProjectOverview, ProjectSummary } from "./types"

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

const dayFromToday = (offset: number) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return toDateKey(date)
}

const timeAgo = (ms: number) => new Date(Date.now() - ms).toISOString()

const x200Overview = (): ProjectOverview => ({
  startDate: "2026-09-01",
  progress: [
    { department: SUPPORT, counts: { open: 4, waiting: 1, done: 9 } },
    { department: DEVELOPMENT, counts: { open: 4, waiting: 1, done: 8 } },
    { department: OPERATIONS, counts: { open: 4, waiting: 1, done: 4 } },
  ],
  overdue: [
    { kind: "issue", id: 101, title: "Coffee machine leaks after descaling", priority: "urgent", department: SUPPORT, due: dayFromToday(-1) },
    { kind: "issue", id: 111, title: "Bluetooth module certification", priority: "low", department: DEVELOPMENT, due: dayFromToday(-4) },
    { kind: "checklist", id: 204, text: "Send spare-part prices to distributors", department: OPERATIONS, due: dayFromToday(-2) },
  ],
  activity: [
    { id: 1, actor: "Marco Rossi", at: timeAgo(HOUR), kind: "statusChanged", issueTitle: "Firmware 2.4 breaks the milk frother", status: "In review" },
    { id: 2, actor: "Jane Cooper", at: timeAgo(3 * HOUR), kind: "changesAccepted", count: 4, sourceTitle: "Call with the customer" },
    { id: 3, actor: "Tom Keller", at: timeAgo(DAY), kind: "movedIntoProject", issueTitle: "Order replacement gaskets for Q4" },
    { id: 4, actor: "Jane Cooper", at: timeAgo(2 * DAY), kind: "memberAdded", member: "Andrea Pozzi", department: "Operations" },
  ],
  articles: [
    { id: 1, title: "X200 descaling procedure", status: "published" },
    { id: 2, title: "Firmware update guide", status: "draft" },
  ],
})

// Splits a project's counts across its departments, the lead taking what doesn't divide evenly.
const splitCounts = (project: ProjectSummary) =>
  project.departments.map((department, index) => {
    const share = (kind: IssueStatusKind) => {
      const total = project.issueCounts[kind]
      const each = Math.floor(total / project.departments.length)
      return index === 0 ? total - each * (project.departments.length - 1) : each
    }
    return { department, counts: { open: share("open"), waiting: share("waiting"), done: share("done") } }
  })

export const mockProjectOverview = (project: ProjectSummary): ProjectOverview =>
  project.id === X200_ROLLOUT.id
    ? x200Overview()
    : {
        startDate: null,
        progress: splitCounts(project),
        overdue: [],
        activity: [
          {
            id: 1,
            actor: project.members[0]?.name ?? "",
            at: timeAgo(5 * DAY),
            kind: "memberAdded",
            member: project.members.at(-1)?.name ?? "",
            department: project.leadDepartment.name,
          },
        ],
        articles: [],
      }
