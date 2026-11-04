// Mock fixtures for the Alvy page, standing in for backend data until the API serves it.

import type { AlvyCitation } from "@/app/_components/alvy-composer/AlvyComposer"

export const ALVY_DEPARTMENTS = ["Support", "Operations", "Development"]

export const ALVY_CITATIONS: AlvyCitation[] = [
  { id: "c1", kind: "issue", label: "SUP-12 Coffee machine leaks" },
  { id: "c2", kind: "issue", label: "SUP-18 Grinder noise" },
  { id: "c3", kind: "department", label: "Support" },
  { id: "c4", kind: "project", label: "X200 rollout" },
  { id: "c5", kind: "article", label: "Descaling guide" },
]
