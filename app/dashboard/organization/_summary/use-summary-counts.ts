import { useEffect, useState } from "react"
import client from "@/sdk/client"
import type { OrganizationSummary } from "./summary-context"

/**
 * Loads the organization's headline counts, again each time `reloadKey` changes.
 * The previous counts stay in place while a reload is in flight, so they don't flash.
 */
export const useSummaryCounts = (organizationId: number | null, reloadKey: number) => {
  const [summary, setSummary] = useState<OrganizationSummary | null>(null)

  useEffect(() => {
    if (organizationId === null) {
      return
    }

    let cancelled = false

    void client.organizations
      .getOrganizationSummary({ handler: { targetOrganizationId: organizationId } })
      .then(({ status, data }) => {
        if (!cancelled) {
          // on failure the counts just aren't shown: they're a hint, not the page's content
          setSummary(status === 200 ? data : null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSummary(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [organizationId, reloadKey])

  return summary
}
