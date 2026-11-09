"use client"

import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { Logo } from "@/app/_components/logo/Logo"
import { UserMenu } from "@/app/_components/user-menu/UserMenu"
import { useLogout } from "@/app/_hooks/use-logout"
import { NEW_ORGANIZATION_HREF, useSession } from "@/app/_providers/session-provider"

/**
 * The header of a full-page flow outside the dashboard (e.g. creating an organization): the logo, back to the
 * dashboard, and the user menu. Needs a SessionProvider above it. Dark-only, like the dashboard.
 */
export const StandaloneHeader = () => {
  const router = useRouter()
  const tRoles = useTranslations("common.roles")
  const { user, memberships, activeOrganizationId, setActiveOrganizationId } = useSession()
  const { logout, loggingOut } = useLogout()

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-line px-6">
      <Logo href="/dashboard" />
      <div className="w-64">
        {user && (
          <UserMenu
            id="standalone-user-menu"
            placement="below"
            name={user.name}
            email={user.email}
            avatarColor={user.avatarColor}
            profileHref="/dashboard/profile"
            onLogout={() => void logout()}
            loggingOut={loggingOut}
            organizations={memberships.map((membership) => ({
              id: membership.organizationId,
              name: membership.organization.name,
              role: tRoles(membership.role),
            }))}
            newOrganizationHref={NEW_ORGANIZATION_HREF}
            activeOrganizationId={activeOrganizationId}
            onOrganizationChange={(organizationId) => {
              setActiveOrganizationId(organizationId)
              router.push("/dashboard")
            }}
          />
        )}
      </div>
    </header>
  )
}
