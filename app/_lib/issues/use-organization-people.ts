"use client"

import { useEffect, useState } from "react"
import type { FollowerCandidate } from "@/app/_components/followers-field/FollowersField"
import { useSession } from "@/app/_providers/session-provider"
import client from "@/sdk/client"

// One page of the people, sorted by name — enough for a picker at MVP sizes.
const PEOPLE_PAGE_SIZE = 100

/** The active organization's unblocked people, with their departments. Empty while loading or on an error. */
export const useOrganizationPeople = () => {
  const { activeOrganizationId } = useSession()
  const [people, setPeople] = useState<FollowerCandidate[]>([])

  useEffect(() => {
    if (activeOrganizationId === null) {
      return
    }
    let cancelled = false

    void client.organizations
      .listOrganizationUsers({ handler: { targetOrganizationId: activeOrganizationId }, nItems: PEOPLE_PAGE_SIZE, sorter: "name" })
      .then(({ status, data }) => {
        if (!cancelled && status === 200) {
          setPeople(
            data.items
              .filter(({ blocked }) => !blocked)
              .map(({ id, name, avatarColor, departments }) => ({
                id,
                name,
                avatarColor,
                departments: departments.map((department) => ({ id: department.id, name: department.name })),
              })),
          )
        }
      })
      .catch(() => {
        // stays empty
      })

    return () => {
      cancelled = true
    }
  }, [activeOrganizationId])

  return people
}
