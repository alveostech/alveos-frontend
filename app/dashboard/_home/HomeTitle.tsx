"use client"

import { useTranslations } from "next-intl"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"

export const HomeTitle = () => {
  const t = useTranslations("home")
  const { loading, memberships, activeOrganizationId } = useSession()
  // Same 1s grace period as the sidebar, so a fast session fetch doesn't flash
  // a skeleton where the title will be.
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  if (loading) {
    return showLoadingSkeleton ? <Skeleton className="h-5 w-40" /> : null
  }

  const activeOrganization = memberships.find(
    (m) => m.organizationId === activeOrganizationId,
  )?.organization

  // No membership resolved yet (or none at all) — fall back to the route's own name.
  return <>{activeOrganization?.name ?? t("titleFallback")}</>
}
