"use client"

import { createContext, useContext } from "react"
import type { DepartmentSchema } from "@/sdk/api"
import type { OrganizationMembership } from "@/app/_types/session"

type DepartmentContextValue = {
  department: DepartmentSchema
  /** The current user's membership in the department's organization. */
  membership: OrganizationMembership
}

const DepartmentContext = createContext<DepartmentContextValue | null>(null)

export const DepartmentProvider = DepartmentContext.Provider

/** The department loaded and authorized by the department layout. */
export const useDepartment = (): DepartmentContextValue => {
  const value = useContext(DepartmentContext)
  if (!value) {
    throw new Error("useDepartment must be used inside the department layout")
  }
  return value
}
