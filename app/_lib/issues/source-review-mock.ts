// Mock fixtures for what processing a source produces (summary, transcript and
// change set), until the API has them. "Call with the customer" on "Coffee
// machine leaks after descaling" has the wireframe's data; every other source
// gets a short, generic review built from its issue.
import { ANA, JANE, MARCO } from "./department-board-mock"
import { BUG, DEPARTMENT_STATUSES, DEVELOPMENT, OPERATIONS, WAITING_FOR_CUSTOMER, WORKING_ON_IT } from "./mock-config"
import { toDateKey } from "./my-work"
import type { IssueDetail, IssueSource, ProposedChange, SourceReview } from "./types"

const TOM = { id: 5, name: "Tom Keller" }
const PEOPLE = [JANE, MARCO, ANA, TOM]

const dayFromToday = (offset: number) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return toDateKey(date)
}

const optionsFor = (issue: IssueDetail): SourceReview["options"] => ({
  people: PEOPLE,
  statuses: (DEPARTMENT_STATUSES[issue.department.id] ?? []).filter((status) => status.kind !== "DONE"),
})

/** "Call with the customer", on "Coffee machine leaks after descaling". */
const CALL_WITH_THE_CUSTOMER_ID = 301

const CALL_WITH_THE_CUSTOMER = (issue: IssueDetail): SourceReview => ({
  format: "MP4",
  durationSeconds: 18 * 60 + 3,
  summary:
    "The customer confirms the leak starts after descaling on firmware 2.4. The machine was installed in March 2025. Jane promises a replacement gasket kit and will wait for the customer to test it.",
  transcript: [
    { at: 65, text: "…we installed it in March last year, it worked fine until the update." },
    { at: 252, text: "I'll send you a new gasket kit today, can you try it and let me know?" },
    { at: 400, text: "Our other bar has the same model, it started dripping too." },
    { at: 558, text: "Could your developers check the descaling program in 2.4?" },
  ],
  changes: [
    { id: 1, at: 252, kind: "note", body: "Customer confirms the leak starts after descaling on firmware 2.4; replacement gasket kit promised." },
    { id: 2, at: 65, kind: "field", fieldId: 3, name: "Installation date", from: null, to: "March 2025" },
    { id: 3, at: 252, kind: "checklistItem", text: "Send a replacement gasket kit to Bar Centrale", assignee: TOM, due: dayFromToday(1), reminder: true },
    { id: 4, at: 252, kind: "status", from: WORKING_ON_IT, to: WAITING_FOR_CUSTOMER },
    { id: 5, at: 400, kind: "otherIssue", issue: { id: 104, title: "Order replacement gaskets for Q4" }, department: OPERATIONS.name, note: "+1 kit for Bar Centrale, second site has the same leak" },
    { id: 6, at: 558, kind: "newIssue", type: BUG.name, department: DEVELOPMENT.name, title: "Descaling program in firmware 2.4 damages the brew group gasket" },
  ],
  options: optionsFor(issue),
})

const FORMATS: Record<IssueSource["kind"], string> = {
  video: "MP4",
  audio: "M4A",
  document: "PDF",
  email: "EML",
}

// The file's own extension when its title has one (an uploaded file's name).
const formatOf = (source: IssueSource) => {
  const extension = source.title.match(/\.([a-z0-9]{2,4})$/i)?.[1]
  return extension ? extension.toUpperCase() : FORMATS[source.kind]
}

const genericReview = (issue: IssueDetail, source: IssueSource): SourceReview => {
  const timed = source.kind === "video" || source.kind === "audio"
  const emptyField = issue.fields.find((field) => field.value === null)
  const options = optionsFor(issue)
  const waiting = options.statuses.find((status) => status.kind === "WAITING")

  const changes: ProposedChange[] = [
    { id: 1, at: timed ? 30 : 0, kind: "note", body: `Summary of “${source.title}”: the requester describes the problem and agrees on next steps.` },
    { id: 2, at: timed ? 95 : 0, kind: "checklistItem", text: "Follow up with the requester", assignee: issue.assignee, due: dayFromToday(2), reminder: false },
  ]
  if (emptyField) {
    changes.push({ id: 3, at: timed ? 140 : 0, kind: "field", fieldId: emptyField.id, name: emptyField.name, from: null, to: "To confirm" })
  }
  if (waiting && issue.status.kind === "OPEN") {
    changes.push({ id: 4, at: timed ? 210 : 0, kind: "status", from: issue.status, to: waiting })
  }

  return {
    format: formatOf(source),
    durationSeconds: timed ? 5 * 60 + 12 : null,
    summary: "The requester describes the problem and agrees on next steps with the team.",
    transcript: timed
      ? [
          { at: 30, text: "Thanks for calling, can you tell me what happened?" },
          { at: 95, text: "I'll get back to you once I've checked with the team." },
          { at: 210, text: "Let me know when you've had a chance to try it." },
        ]
      : [],
    changes,
    options,
  }
}

/** What processing `source` produced. Change ids are unique within the review. */
export const mockSourceReview = (issue: IssueDetail, source: IssueSource): SourceReview =>
  source.id === CALL_WITH_THE_CUSTOMER_ID ? CALL_WITH_THE_CUSTOMER(issue) : genericReview(issue, source)
