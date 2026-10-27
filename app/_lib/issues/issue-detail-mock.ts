// Mock fixtures for an issue's page and drawer, until the API has issue
// endpoints. "Coffee machine leaks after descaling" has the wireframe's data;
// every other issue gets a plainer detail built from its board fields.
import { ANA, JANE, MARCO, minutesFromNow, MOCK_BOARD_ISSUES } from "./department-board-mock"
import { CUSTOMER_REQUEST, DEPARTMENT_STATUSES, MOCK_CUSTOMERS, X200_ROLLOUT } from "./mock-config"
import { toDateKey } from "./my-work"
import { MOCK_MENTION_NOTES } from "./mentions-mock"
import { MOCK_MY_SOURCES } from "./my-work-mock"
import { MOCK_PROJECT_ISSUES } from "./project-issues-mock"
import { MOCK_TRIAGE_ISSUES } from "./triage-mock"
import { findCreatedIssue } from "./use-created-issues"
import type { BoardIssue, IssueDetail, IssueEditOptions, IssueFieldValue, IssueSlaDetail } from "./types"

const HOUR = 60
const DAY = 24 * HOUR

const TOM = { id: 5, name: "Tom Keller" }

const dayFromToday = (offset: number) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return toDateKey(date)
}

// The project's version first: it knows which project an issue is in.
const findBoardIssue = (issueId: number): BoardIssue | undefined =>
  [...Object.values(MOCK_PROJECT_ISSUES).flat(), ...MOCK_BOARD_ISSUES, ...MOCK_TRIAGE_ISSUES.map((entry) => entry.issue)].find(
    (issue) => issue.id === issueId,
  )

const customerRequestFields = (issueId: number): IssueFieldValue[] => [
  { id: 1, name: "Machine model", required: true, value: "X200" },
  { id: 2, name: "Serial number", required: true, value: `X2-${40000 + issueId * 7}` },
  { id: 3, name: "Installation date", required: false, value: null },
]

const slaDetailOf = (issue: BoardIssue): IssueSlaDetail | null => {
  if (!issue.sla) {
    return null
  }
  const answered = issue.sla.target === "resolution"
  return {
    firstResponse: { targetMinutes: HOUR, metInMinutes: answered ? 25 : null },
    resolution: { targetMinutes: 4 * HOUR, dueAt: answered ? issue.sla.dueAt : minutesFromNow(4 * HOUR) },
    pausedMinutes: issue.sla.paused ? 2 * HOUR : 0,
  }
}

const COFFEE_MACHINE_LEAKS: Omit<IssueDetail, keyof BoardIssue> & Partial<BoardIssue> = {
  project: X200_ROLLOUT,
  description:
    "After running the descaling cycle, water drips from under the brew group. It started after the last firmware update. The machine is in our main bar and we need it working by the weekend.",
  requester: { name: "Bar Centrale", customer: true, channel: "publicPage" },
  openedAt: minutesFromNow(-2 * DAY),
  labels: ["warranty", "firmware"],
  fields: [
    { id: 1, name: "Machine model", required: true, value: "X200" },
    { id: 2, name: "Serial number", required: true, value: "X2-44821" },
    { id: 3, name: "Installation date", required: false, value: null },
  ],
  checklistItems: [
    { id: 1, text: "Ask the customer for the serial number", assignee: JANE, due: null, doneAt: minutesFromNow(-DAY), reminder: false },
    { id: 2, text: "Send the spare-part date", assignee: JANE, due: dayFromToday(-1), doneAt: null, reminder: true },
    { id: 3, text: "Check whether firmware 2.4 causes the leak", assignee: MARCO, due: dayFromToday(3), doneAt: null, reminder: true },
  ],
  sources: [
    { id: 301, title: "Call with the customer", kind: "video", uploadedBy: "Jane Cooper", state: "toReview", proposedChanges: 6 },
    {
      id: 310,
      title: "First email from the customer",
      kind: "email",
      uploadedBy: "Jane Cooper",
      state: "processed",
      appliedChanges: [
        { id: 1, at: 0, kind: "field", fieldId: 1, name: "Machine model", from: null, to: "X200" },
        { id: 2, at: 0, kind: "field", fieldId: 2, name: "Serial number", from: null, to: "X2-44821" },
      ],
    },
  ],
  conversation: [
    { id: 1, at: minutesFromNow(-2 * DAY), kind: "message", author: "Bar Centrale", fromCustomer: true, internal: false, body: "Water drips from under the brew group after descaling. Serial on the back: X2-44821." },
    { id: 2, at: minutesFromNow(-2 * DAY + 30), kind: "fieldsSet", actor: "Jane Cooper", fields: [{ name: "Machine model", value: "X200" }, { name: "Serial number", value: "X2-44821" }], source: { title: "First email from the customer", at: null } },
    { id: 3, at: minutesFromNow(-DAY), kind: "message", author: "Jane Cooper", fromCustomer: false, internal: true, body: "Looks like the gasket issue from firmware 2.4. @Marco can you confirm?" },
    { id: 4, at: minutesFromNow(-DAY + 10), kind: "shared", actor: "Jane Cooper", person: "Marco Rossi", department: "Development" },
    { id: 5, at: minutesFromNow(-DAY + 20), kind: "movedIntoProject", actor: "Jane Cooper", project: X200_ROLLOUT.name },
  ],
  slaDetail: {
    firstResponse: { targetMinutes: HOUR, metInMinutes: 12 },
    resolution: { targetMinutes: 4 * HOUR, dueAt: minutesFromNow(3 * HOUR) },
    pausedMinutes: 0,
  },
  visibility: { projectMembers: 8, projectMembersOutside: 5, sharedWith: [MARCO, TOM] },
}

/** The issue's detail, or `undefined` for an unknown id. */
export const mockIssueDetail = (issueId: number): IssueDetail | undefined => {
  // Created from the New issue dialog: the store has its whole detail.
  const created = findCreatedIssue(issueId)
  if (created) {
    return created
  }

  const issue = findBoardIssue(issueId)
  if (!issue) {
    return undefined
  }

  if (issueId === 101) {
    return { ...issue, ...COFFEE_MACHINE_LEAKS }
  }

  const fromCustomer = issue.type.id === CUSTOMER_REQUEST.id
  // Waiting in Needs triage: submitted from the public page with required fields left empty.
  const triage = MOCK_TRIAGE_ISSUES.find((entry) => entry.issue.id === issueId)
  const requester = triage
    ? ({ name: triage.requester, customer: true, channel: "publicPage" } as const)
    : fromCustomer
      ? ({ name: MOCK_CUSTOMERS[issueId % MOCK_CUSTOMERS.length], customer: true, channel: issueId % 2 ? "email" : "publicPage" } as const)
      : ({ name: issue.assignee?.name ?? JANE.name, customer: false, channel: "internal" } as const)
  const openedAt = triage ? issue.updatedAt : new Date(new Date(issue.updatedAt).getTime() - DAY * 60 * 1000).toISOString()

  return {
    ...issue,
    description: "",
    requester,
    openedAt,
    labels: [],
    fields: fromCustomer
      ? customerRequestFields(issueId).map((field) => (triage?.missingFieldIds.includes(field.id) ? { ...field, value: null } : field))
      : [],
    checklistItems: Array.from({ length: issue.checklist.total }, (_, index) => ({
      id: index + 1,
      text: `Follow-up ${index + 1}`,
      assignee: issue.assignee,
      due: null,
      doneAt: index < issue.checklist.done ? openedAt : null,
      reminder: false,
    })),
    // The sources My work lists for this issue, waiting for review.
    sources: MOCK_MY_SOURCES.filter((source) => source.issue.id === issueId).map((source) => ({
      id: source.id,
      title: source.title,
      kind: source.kind,
      uploadedBy: JANE.name,
      state: "toReview",
      proposedChanges: source.proposedChanges,
    })),
    conversation: [
      ...(fromCustomer
        ? [{ id: 1, at: openedAt, kind: "message", author: requester.name, fromCustomer: true, internal: false, body: issue.title } as const]
        : []),
      // Notes that mentioned the user, for Mentions and shared.
      ...MOCK_MENTION_NOTES.filter((note) => note.issueId === issueId).map((note) => note.entry),
    ],
    slaDetail: slaDetailOf(issue),
    visibility: {
      projectMembers: issue.project ? 8 : 0,
      projectMembersOutside: issue.project ? 5 : 0,
      sharedWith: [MARCO, TOM].slice(0, issue.sharedWith),
    },
  }
}

export const DEPARTMENT_LABELS =["warranty", "firmware", "installation", "spare parts", "refund"]

/** Who an issue can be assigned to. */
export const MOCK_ISSUE_PEOPLE = [JANE, MARCO, ANA, TOM]

/** What the issue's properties can be set to: its department's statuses, the people, the labels in use. */
export const mockIssueEditOptions = (issue: IssueDetail): IssueEditOptions => ({
  statuses: DEPARTMENT_STATUSES[issue.department.id] ?? [issue.status],
  people: MOCK_ISSUE_PEOPLE,
  labels: [...new Set([...DEPARTMENT_LABELS, ...issue.labels])],
})
