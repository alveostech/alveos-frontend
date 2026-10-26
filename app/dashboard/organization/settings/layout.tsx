"use client"

import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import { SettingsNav, type SettingsNavItem } from "@/app/_components/settings-nav/SettingsNav"

const OrganizationSettingsLayout = ({ children }: { children: ReactNode }) => {
  const t = useTranslations("organization.settings.nav")
  const base = "/dashboard/organization/settings"

  const items: SettingsNavItem[] = [
    { label: t("general"), href: base },
    { label: t("accessRoles"), href: `${base}/access-roles` },
  ]

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <SettingsNav label={t("label")} items={items} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export default OrganizationSettingsLayout
