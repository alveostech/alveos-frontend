// Mock fixtures for the organisation's projects, until the API has them.
import { DEVELOPMENT, OPERATIONS, SUPPORT, X200_ROLLOUT } from "./mock-config"
import type { ProjectSummary } from "./types"

const people = (...names: string[]) => names.map((name, index) => ({ id: index + 1, name }))

export const MOCK_PROJECTS: ProjectSummary[] = [
  {
    ...X200_ROLLOUT,
    leadDepartment: SUPPORT,
    description: "Support guides, firmware fixes and spare parts for the X200 launch.",
    endDate: "2026-12-15",
    departments: [SUPPORT, DEVELOPMENT, OPERATIONS],
    issueCounts: { OPEN: 12, WAITING: 3, DONE: 21 },
    members: people(
      "Jane Cooper",
      "Sara Kim",
      "Andrea Pozzi",
      "Marco Rossi",
      "Ana Lungu",
      "Tom Keller",
      "Luca Bianchi",
      "Eva Novak",
    ),
    health: "atRisk",
    insight: "2 overdue · gasket supplier late",
  },
  {
    id: 2,
    name: "Customer portal",
    leadDepartment: DEVELOPMENT,
    description: "Self-service portal where customers follow their requests.",
    endDate: null,
    departments: [DEVELOPMENT],
    issueCounts: { OPEN: 5, WAITING: 1, DONE: 9 },
    members: people("Marco Rossi", "Jane Cooper", "Paul Weber", "Ines Moreau"),
    health: "onTrack",
    insight: null,
  },
  {
    id: 3,
    name: "Office move",
    leadDepartment: OPERATIONS,
    description: "Moving the service centre to the new building.",
    endDate: "2026-11-30",
    departments: [OPERATIONS, SUPPORT],
    issueCounts: { OPEN: 7, WAITING: 0, DONE: 4 },
    members: people("Tom Keller", "Ana Lungu"),
    health: "quiet",
    insight: "no activity for 6 days",
  },
  {
    id: 4,
    name: "Training videos",
    leadDepartment: SUPPORT,
    description: "Recorded procedures for onboarding new support staff.",
    endDate: null,
    departments: [SUPPORT],
    issueCounts: { OPEN: 0, WAITING: 0, DONE: 0 },
    members: people("Jane Cooper"),
    health: "empty",
    insight: null,
  },
]

export const findMockProject = (projectId: number) => MOCK_PROJECTS.find((project) => project.id === projectId)
