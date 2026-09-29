"use client"

import { createContext, useContext } from "react"

/**
 * The organization's headline counts. `users` includes blocked members; `admins` counts active
 * admins only; `blocked` counts every blocked member — so active members = users − admins − blocked.
 */
export type OrganizationSummary = { users: number, admins: number, blocked: number, departments: number }

type OrganizationSummaryContextValue = {
  /** `null` while loading or when loading failed: counts are simply not shown then. */
  summary: OrganizationSummary | null
  /** Reloads the counts — call it after a change that affects them. */
  refreshSummary: () => void
}

const OrganizationSummaryContext = createContext<OrganizationSummaryContextValue | null>(null)

export const OrganizationSummaryProvider = OrganizationSummaryContext.Provider

/** The counts loaded by the organization layout, and a way for its tabs to refresh them. */
export const useOrganizationSummary = (): OrganizationSummaryContextValue => {
  const value = useContext(OrganizationSummaryContext)
  if (!value) {
    throw new Error("useOrganizationSummary must be used inside the organization layout")
  }
  return value
}
