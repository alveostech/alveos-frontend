import type { ApprovalRule, Directory } from "./approvals"
import type { GroupDefinition, RoutingRule } from "./routing"
import type { BusinessCalendar, PriorityMatrix, SlaPolicy } from "./sla"
import type { TicketStage, TicketType } from "./types"
import type { WorkflowDefinition, WorkflowTransition } from "./workflow"

/*
 * Everything an administrator would configure: workflows, approval rules, SLA
 * targets, calendars, groups and routing. It is data on purpose — the engine
 * reads it, and none of it is hard-coded there. Until the backend serves it,
 * this file is the stand-in; names here are fixtures, so they are not translated.
 */

export type TicketingConfig = {
  /** Every version of every workflow: a ticket keeps the version it was born with. */
  workflows: WorkflowDefinition[]
  approvalRules: ApprovalRule[]
  directory: Directory
  groups: GroupDefinition[]
  routing: RoutingRule[]
  sla: SlaPolicy
  calendar: BusinessCalendar
  priorityMatrix: PriorityMatrix
  categories: string[]
  closureCategories: string[]
  departments: string[]
  /** How long an approval link stays valid. */
  tokenTtlHours: number
}

const STAGES_WITH_APPROVAL: TicketStage[] = [
  "new",
  "triage",
  "approval",
  "in_progress",
  "waiting",
  "resolved",
  "closed",
  "rejected",
]

const WORK_TRANSITIONS: WorkflowTransition[] = [
  { from: "new", to: "triage", actors: ["operator", "system"] },
  { from: "in_progress", to: "waiting", actors: ["assignee"], requires: ["waitReason"] },
  { from: "waiting", to: "in_progress", actors: ["assignee", "system"], guards: ["notWaitingOnRequester"] },
  { from: "in_progress", to: "resolved", actors: ["assignee"], requires: ["resolution"] },
  { from: "resolved", to: "in_progress", actors: ["requester"], guards: ["withinReopenWindow"] },
  { from: "resolved", to: "closed", actors: ["requester", "system"], guards: ["noPendingApproval"] },
]

const APPROVAL_TRANSITIONS: WorkflowTransition[] = [
  { from: "triage", to: "approval", actors: ["system"], guards: ["approvalRuleApplies"] },
  { from: "triage", to: "in_progress", actors: ["operator"], guards: ["noApprovalRule", "triageComplete"] },
  { from: "approval", to: "in_progress", actors: ["system"], guards: ["approvalApproved"] },
  { from: "approval", to: "rejected", actors: ["system"], guards: ["approvalRejected"] },
  { from: "approval", to: "waiting", actors: ["system"], guards: ["approvalChangesRequested"] },
  // After a request for changes the ticket goes back to its approvers, not to work.
  { from: "waiting", to: "approval", actors: ["requester", "system"], guards: ["waitingOnRequester"] },
]

const withApproval = (
  type: TicketType,
  version: number,
  settings: Pick<WorkflowDefinition, "autoTriage" | "reopenWindowDays" | "autoCloseDays">,
): WorkflowDefinition => ({
  type,
  version,
  stages: STAGES_WITH_APPROVAL,
  transitions: [...WORK_TRANSITIONS, ...APPROVAL_TRANSITIONS],
  ...settings,
})

export const DEFAULT_TICKETING_CONFIG: TicketingConfig = {
  workflows: [
    // Incidents are restored first and discussed later: no approval stage.
    {
      type: "incident",
      version: 1,
      stages: STAGES_WITH_APPROVAL.filter((stage) => stage !== "approval" && stage !== "rejected"),
      transitions: [
        ...WORK_TRANSITIONS,
        { from: "triage", to: "in_progress", actors: ["operator"], guards: ["triageComplete"] },
      ],
      autoTriage: true,
      reopenWindowDays: 7,
      autoCloseDays: 3,
    },
    withApproval("service_request", 1, { autoTriage: false, reopenWindowDays: 7, autoCloseDays: 7 }),
    // v2 closes sooner; requests opened under v1 keep their seven days.
    withApproval("service_request", 2, { autoTriage: false, reopenWindowDays: 7, autoCloseDays: 5 }),
    // Questions only need an answer: no approval stage.
    {
      type: "question",
      version: 1,
      stages: STAGES_WITH_APPROVAL.filter((stage) => stage !== "approval" && stage !== "rejected"),
      transitions: [
        ...WORK_TRANSITIONS,
        { from: "triage", to: "in_progress", actors: ["operator"], guards: ["triageComplete"] },
      ],
      autoTriage: false,
      reopenWindowDays: 7,
      autoCloseDays: 3,
    },
    withApproval("change", 1, { autoTriage: false, reopenWindowDays: 14, autoCloseDays: 7 }),
    withApproval("problem", 1, { autoTriage: false, reopenWindowDays: 14, autoCloseDays: 10 }),
  ],

  approvalRules: [
    {
      id: "hardware-over-1000",
      name: "Hardware purchase over €1,000",
      conditions: { types: ["service_request"], categories: ["Hardware"], minAmount: 1000 },
      levels: [
        { name: "Direct manager", approvers: [{ kind: "dynamic", role: "requester_manager" }], policy: "all" },
        { name: "Finance", approvers: [{ kind: "group", group: "Finance" }], policy: "any" },
        { name: "IT management", approvers: [{ kind: "group", group: "IT management" }], policy: "all" },
      ],
      reminderHours: 24,
      escalationHours: 48,
      onTimeout: "escalate",
      escalateTo: [{ kind: "group", group: "IT management" }],
      invalidatingFields: ["amount", "category"],
    },
    {
      id: "access-request",
      name: "Access request",
      conditions: { types: ["service_request"], categories: ["Access"] },
      levels: [{ name: "Service owner", approvers: [{ kind: "dynamic", role: "service_owner" }], policy: "all" }],
      reminderHours: 8,
      escalationHours: 72,
      // Low risk: an owner who doesn't answer doesn't block the request.
      onTimeout: "auto_approve",
      escalateTo: [],
      invalidatingFields: ["category", "department"],
    },
    {
      id: "change-advisory-board",
      name: "Change advisory board",
      conditions: { types: ["change"] },
      levels: [
        { name: "Change advisory board", approvers: [{ kind: "group", group: "Change board" }], policy: "quorum", quorum: 2 },
      ],
      reminderHours: 24,
      escalationHours: 72,
      onTimeout: "escalate",
      escalateTo: [{ kind: "group", group: "IT management" }],
      invalidatingFields: ["category"],
    },
  ],

  directory: {
    managers: {
      "Giulia Sarti": "Elena Guerra",
      "Marco Pini": "Elena Guerra",
      "Luca Bertoni": "Elena Guerra",
      "Elena Guerra": "Luca Bertoni",
    },
    groups: {
      Finance: ["Elena Guerra"],
      "IT management": ["Luca Bertoni"],
      "Change board": ["Marco Pini", "Luca Bertoni", "Giulia Sarti"],
    },
    serviceOwners: { Access: "Luca Bertoni", Integrations: "Marco Pini" },
  },

  groups: [
    { name: "Service desk", members: ["Giulia Sarti", "Luca Bertoni"] },
    {
      name: "Platform",
      members: ["Marco Pini", "Luca Bertoni"],
      skills: { "Marco Pini": ["Integrations"], "Luca Bertoni": ["Software", "Access"] },
    },
    { name: "Finance", members: ["Elena Guerra"] },
  ],

  routing: [
    { categories: ["Hardware"], group: "Service desk", strategy: "round_robin" },
    { categories: ["Access"], group: "Service desk", strategy: "least_loaded" },
    { categories: ["Integrations", "Software"], group: "Platform", strategy: "skills" },
    { categories: ["Billing"], group: "Finance", strategy: "least_loaded" },
    { group: "Service desk", strategy: "round_robin" },
  ],

  sla: {
    targets: {
      urgent: { first_response: 30, resolution: 4 * 60 },
      high: { first_response: 60, resolution: 9 * 60 },
      medium: { first_response: 4 * 60, resolution: 3 * 9 * 60 },
      low: { first_response: 9 * 60, resolution: 5 * 9 * 60 },
    },
    warnAt: 0.75,
    pause: { stages: ["approval"], waitReasons: ["customer"] },
    onBreach: ["notify"],
  },

  calendar: {
    site: "Milan",
    hours: {
      0: null,
      1: [9 * 60, 18 * 60],
      2: [9 * 60, 18 * 60],
      3: [9 * 60, 18 * 60],
      4: [9 * 60, 18 * 60],
      5: [9 * 60, 18 * 60],
      6: null,
    },
    holidays: ["2026-11-01", "2026-12-08", "2026-12-25", "2026-12-26", "2027-01-01", "2027-01-06"],
  },

  priorityMatrix: {
    high: { high: "urgent", medium: "high", low: "medium" },
    medium: { high: "high", medium: "medium", low: "low" },
    low: { high: "medium", medium: "low", low: "low" },
  },

  categories: ["Hardware", "Software", "Access", "Integrations", "Billing"],
  closureCategories: ["Fixed", "Workaround", "Duplicate", "Not reproducible", "No action needed"],
  departments: ["Support", "Engineering", "Operations", "Sales"],
  tokenTtlHours: 72,
}
