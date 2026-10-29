// Mock knowledge articles the organisation's projects can link, until the API has project knowledge.
import { DEVELOPMENT, OPERATIONS, SUPPORT } from "./mock-config"
import type { LinkedArticle, ProjectKnowledge } from "./types"

const DESCALING: LinkedArticle = {
  id: 1,
  title: "X200 descaling procedure",
  status: "published",
  kind: "procedure",
  department: SUPPORT,
  note: "step by step for technicians",
}
const FIRMWARE: LinkedArticle = {
  id: 2,
  title: "Firmware update guide",
  status: "draft",
  kind: "article",
  department: DEVELOPMENT,
  note: null,
  writtenInProject: true,
}
const SPARE_PARTS: LinkedArticle = {
  id: 3,
  title: "X200 spare parts list",
  status: "published",
  kind: "article",
  department: OPERATIONS,
  note: "shared with this project",
}
const BLUETOOTH: LinkedArticle = { id: 4, title: "Bluetooth pairing", status: "published", kind: "article", department: DEVELOPMENT, note: null }

/** Every article a project can link, across the organisation's departments. */
export const MOCK_ARTICLES: LinkedArticle[] = [
  DESCALING,
  FIRMWARE,
  SPARE_PARTS,
  BLUETOOTH,
  { id: 5, title: "Coffee machine troubleshooting", status: "published", kind: "procedure", department: SUPPORT, note: null },
  { id: 6, title: "First week in Support", status: "published", kind: "procedure", department: SUPPORT, note: null },
  { id: 7, title: "Customer portal FAQ", status: "draft", kind: "article", department: DEVELOPMENT, note: null },
  { id: 8, title: "Warehouse move checklist", status: "published", kind: "procedure", department: OPERATIONS, note: null },
]

/** X200 rollout's knowledge, from the wireframe. */
export const X200_KNOWLEDGE: ProjectKnowledge = {
  articles: [DESCALING, FIRMWARE, SPARE_PARTS],
  suggestions: [
    { id: 1, topic: "Gasket replacement", kind: "draft", closedIssues: 3 },
    { id: 2, topic: "Bluetooth pairing", kind: "link", article: BLUETOOTH },
  ],
  archivedArticles: "leadDepartment",
  membersSeeOtherDepartments: true,
}

/** A project with no knowledge linked yet. */
export const EMPTY_KNOWLEDGE: ProjectKnowledge = {
  articles: [],
  suggestions: [],
  archivedArticles: "leadDepartment",
  membersSeeOtherDepartments: true,
}
