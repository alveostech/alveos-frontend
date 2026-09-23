"use client"

import { useSession } from "@/app/_providers/session-provider"
import { WelcomeBanner } from "@/app/_components/welcome-banner/WelcomeBanner"

export const HomeWelcome = () => {
  const { loading, user, memberships, activeOrganizationId } = useSession()

  const activeOrganization = memberships.find(
    (m) => m.organizationId === activeOrganizationId,
  )?.organization

  return (
    <WelcomeBanner
      loading={loading}
      userName={user?.name}
      organizationName={activeOrganization?.name}
    />
  )
}
