"use client"

import { createContext, useContext } from "react"
import type { ProjectChanges } from "@/app/_lib/issues/projects-api"
import type { ProjectSummary } from "@/app/_lib/issues/types"
import type { ProjectSummarySchema } from "@/sdk/api"

type ProjectContextValue = {
  project: ProjectSummary
  /** Whether the user can change it: its admins, org admins and the lead department's admins. */
  canManage: boolean
  /** Replaces the loaded project, without saving: for settings the API doesn't have yet. */
  updateProject: (project: ProjectSummary) => void
  /** Saves changes and shows them; resolves to whether they were saved. */
  saveChanges: (changes: ProjectChanges) => Promise<boolean>
  /** Shows the project an API call returned. */
  showSaved: (project: ProjectSummarySchema) => void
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
