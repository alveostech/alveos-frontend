"use client"

import { createContext, useContext } from "react"
import type { ProjectSummary } from "@/app/_lib/issues/types"

const ProjectContext = createContext<ProjectSummary | null>(null)

export const ProjectProvider = ProjectContext.Provider

/** The project loaded by the project layout. */
export const useProject = (): ProjectSummary => {
  const value = useContext(ProjectContext)
  if (!value) {
    throw new Error("useProject must be used inside the project layout")
  }
  return value
}
