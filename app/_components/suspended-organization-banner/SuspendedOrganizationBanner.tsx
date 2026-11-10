"use client"

import { Lock } from "lucide-react"
import { useTranslations } from "next-intl"
import { Banner } from "@/app/_components/banner/Banner"
import { useSession } from "@/app/_providers/session-provider"

/**
 * Says the active organization is suspended by the Alveos staff: everything can still be read, nothing can
 * be changed and AI is off (the API refuses it). Nothing while it isn't.
 */
export const SuspendedOrganizationBanner = () => {
  const t = useTranslations("suspendedOrganization")
  const { memberships, activeOrganizationId } = useSession()
  const active = memberships.find((membership) => membership.organization.id === activeOrganizationId)
  // the SDK types nullable timestamps as `null`
  const blockedAt = active?.organization.blockedAt as string | null | undefined

  if (!active || !blockedAt) {
    return null
  }

  return (
    <div className="mb-6">
      <Banner icon={Lock}>
        <span className="font-medium">{t("title", { organization: active.organization.name })}</span>{" "}
        {t("body")}
      </Banner>
    </div>
  )
}
