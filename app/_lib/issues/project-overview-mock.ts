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
  progress: [
    { department: SUPPORT, counts: { OPEN: 4, WAITING: 1, DONE: 9 } },
    { department: DEVELOPMENT, counts: { OPEN: 4, WAITING: 1, DONE: 8 } },
    { department: OPERATIONS, counts: { OPEN: 4, WAITING: 1, DONE: 4 } },
  ],
  overdue: [
    { kind: "issue", id: 101, title: "Coffee machine leaks after descaling", priority: "URGENT", department: SUPPORT, due: dayFromToday(-1) },
    { kind: "issue", id: 111, title: "Bluetooth module certification", priority: "LOW", department: DEVELOPMENT, due: dayFromToday(-4) },
    { kind: "checklist", id: 204, text: "Send spare-part prices to distributors", department: OPERATIONS, due: dayFromToday(-2) },
    { kind: "issue", id: 109, title: "Milk frother pressure is low", priority: "HIGH", department: SUPPORT, due: dayFromToday(-3) },
    { kind: "issue", id: 102, title: "Firmware 2.4 breaks the milk frother", priority: "HIGH", department: DEVELOPMENT, due: dayFromToday(-1) },
  ],
  activity: [
    { id: 1, actor: "Marco Rossi", at: timeAgo(HOUR), kind: "statusChanged", issueTitle: "Firmware 2.4 breaks the milk frother", status: "In review" },
    { id: 2, actor: "Jane Cooper", at: timeAgo(3 * HOUR), kind: "changesAccepted", count: 4, sourceTitle: "Call with the customer" },
    { id: 3, actor: "Tom Keller", at: timeAgo(DAY), kind: "movedIntoProject", issueTitle: "Order replacement gaskets for Q4" },
    { id: 4, actor: "Jane Cooper", at: timeAgo(2 * DAY), kind: "memberAdded", member: "Andrea Pozzi", department: "Operations" },
  ],
  attention: [
    { id: "overdue-101", kind: "overdue", issueId: 101, title: "Coffee machine leaks after descaling", department: SUPPORT, due: dayFromToday(-1) },
    { id: "mention-102", kind: "mention", issueId: 102, title: "Firmware 2.4 breaks the milk frother", actor: "Marco Rossi", at: timeAgo(HOUR) },
    { id: "assigned-105", kind: "assigned", issueId: 105, title: "Update the descaling guide for X200", actor: "Jane Cooper", at: timeAgo(DAY) },
    { id: "checklist-104", kind: "checklist", issueId: 104, text: "Confirm the gasket supplier", department: OPERATIONS },
  ],
  moreAttention: 2,
})

// Splits a project's counts across its departments, the lead taking what doesn't divide evenly.
const splitCounts = (project: ProjectSummary) =>
  project.departments.map((department, index) => {
    const share = (kind: IssueStatusKind) => {
      const total = project.issueCounts[kind]
      const each = Math.floor(total / project.departments.length)
      return index === 0 ? total - each * (project.departments.length - 1) : each
    }
    return { department, counts: { OPEN: share("OPEN"), WAITING: share("WAITING"), DONE: share("DONE") } }
  })

export const mockProjectOverview = (project: ProjectSummary): ProjectOverview =>
  project.id === X200_ROLLOUT.id
    ? x200Overview()
    : {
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
        attention: [],
        moreAttention: 0,
      }
