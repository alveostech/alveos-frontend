import { useCallback, useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { useIssuesVersion } from "@/app/_lib/issues/issue-events"
import { spaceHandler } from "@/app/_lib/knowledge/knowledge-api"
import client from "@/sdk/client"

export const ONBOARDING_STEPS = ["department", "people", "knowledge", "issue"] as const
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number]
export type OnboardingProgress = Record<OnboardingStep, boolean>

// Per organization and browser: "done" once every step was seen complete (never checked again), "hidden" once
// the admin dismissed it. There's nowhere on the server to keep either.
const storageKey = (organizationId: number) => `onboarding:${organizationId}`

const readStored = (organizationId: number): string | null => {
  try {
    return window.localStorage.getItem(storageKey(organizationId))
  } catch {
    return null
  }
}

const writeStored = (organizationId: number, value: "done" | "hidden") => {
  try {
    window.localStorage.setItem(storageKey(organizationId), value)
  } catch {
    // localStorage unavailable: it's checked, or shown, again next time
  }
}

// Knowledge lives in spaces, with no count across them: the organization's and those of its first departments
// are looked at, one at a time, until something is found. Enough for an organization that's just starting.
const KNOWLEDGE_SPACES_CHECKED = 5

const loadProgress = async(organizationId: number): Promise<OnboardingProgress | null> => {
  const handler = { targetOrganizationId: organizationId }
  const [departments, users] = await Promise.all([
    client.departments.listOrganizationDepartments({ handler, nItems: 100, sorter: "name" }),
    client.organizations.listOrganizationUsers({ handler, nItems: 2, sorter: "name" }),
  ])
  if (departments.status !== 200 || users.status !== 200) {
    return null
  }

  const spaces = [null, ...departments.data.items.slice(0, KNOWLEDGE_SPACES_CHECKED).map(({ id }) => id)]
  let knowledge = false
  for (const departmentId of spaces) {
    const { status, data } = await client.knowledge.listKnowledgeItems({
      handler: spaceHandler(organizationId, { departmentId, projectId: null }),
      nItems: 1,
    })
    if (status === 200 && data.items.length > 0) {
      knowledge = true
      break
    }
  }

  return {
    department: departments.data.items.length > 0,
    // someone besides whoever is looking
    people: users.data.items.length > 1,
    knowledge,
    issue: departments.data.items.some(({ issueCounts }) => issueCounts.total > 0),
  }
}

/**
 * How far a new organization's setup has come, for its admins: a department, a second person, something in the
 * knowledge base, a first issue. `progress` is `null` when there's nothing to show: not an admin, still loading,
 * a failed load, all done, or dismissed. Checked again on every page change, so a step ticks soon after it's done.
 */
export const useOnboarding = (organizationId: number | null, enabled: boolean) => {
  const [state, setState] = useState<{ organizationId: number, progress: OnboardingProgress } | null>(null)
  const pathname = usePathname()
  const issuesVersion = useIssuesVersion()

  useEffect(() => {
    if (!enabled || organizationId === null || readStored(organizationId) !== null) {
      return
    }
    let cancelled = false

    void loadProgress(organizationId)
      .catch(() => null)
      .then((progress) => {
        if (cancelled || !progress) {
          return
        }
        if (ONBOARDING_STEPS.every((step) => progress[step])) {
          writeStored(organizationId, "done")
        }
        setState({ organizationId, progress })
      })

    return () => {
      cancelled = true
    }
  }, [enabled, organizationId, pathname, issuesVersion])

  const dismiss = useCallback(() => {
    if (organizationId !== null) {
      writeStored(organizationId, "hidden")
    }
    setState(null)
  }, [organizationId])

  // What was loaded for another organization, or before the role changed, isn't this one's.
  const progress = enabled && state?.organizationId === organizationId ? state.progress : null
  const complete = progress !== null && ONBOARDING_STEPS.every((step) => progress[step])

  return { progress: complete ? null : progress, dismiss }
}
