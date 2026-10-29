"use client"

import { createContext, useContext } from "react"
import type { ProjectSummary } from "@/app/_lib/issues/types"

type ProjectContextValue = {
  project: ProjectSummary
  /** Replaces the loaded project, e.g. after its settings are saved. */
  updateProject: (project: ProjectSummary) => void
}

const ProjectContext = createContext<ProjectContextValue | null>(null)

export const ProjectProvider = ProjectContext.Provider

/** The project loaded by the project layout. */
export const useProject = (): ProjectContextValue => {
  const value = useContext(ProjectContext)
  if (!value) {
    throw new Error("useProject must be used inside the project layout")
  }
  return value
}
