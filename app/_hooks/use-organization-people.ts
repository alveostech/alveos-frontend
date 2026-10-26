import { useEffect, useState } from "react"
import client from "@/sdk/client"
import type { OrganizationUserPublicSchema } from "@/sdk/api"

export type OrganizationPerson = Pick<OrganizationUserPublicSchema, "id" | "name" | "email" | "avatarColor" | "departments">

// One page of the paginated endpoint, sorted by name — enough for pickers at MVP sizes;
// revisit (searchable fetch) if organizations get bigger.
const PEOPLE_PAGE_SIZE = 100

/**
 * The organization's members for a picker, loaded when `enabled` turns true.
 * `people` is `null` while loading, or if loading failed.
 */
export const useOrganizationPeople = (enabled: boolean, organizationId: number) => {
  const [people, setPeople] = useState<OrganizationPerson[] | null>(null)

  useEffect(() => {
    if (!enabled) {
      return
    }

    let cancelled = false

    void client.organizations
      .listOrganizationUsers({
        handler: { targetOrganizationId: organizationId },
        nItems: PEOPLE_PAGE_SIZE,
        sorter: "name",
      })
      .then(({ status, data }) => {
        if (!cancelled) {
          setPeople(status === 200
            ? data.items.map(({ id, name, email, avatarColor, departments }) => ({ id, name, email, avatarColor, departments }))
            : null)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPeople(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [enabled, organizationId])

  return { people }
}
