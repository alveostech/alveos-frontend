"use client"

import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import { SettingsNav, type SettingsNavItem } from "@/app/_components/settings-nav/SettingsNav"
import { useProject } from "../project-context"

const ProjectSettingsLayout = ({ children }: { children: ReactNode }) => {
  const t = useTranslations("project.settings.nav")
  const { project } = useProject()

  const base = `/dashboard/projects/${project.id}/settings`

  const items: SettingsNavItem[] = [
    { label: t("general"), href: base },
    { label: t("access"), href: `${base}/access` },
    { label: t("knowledge"), href: `${base}/knowledge` },
    { label: t("archive"), href: `${base}/archive` },
  ]

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <SettingsNav label={t("label")} items={items} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export default ProjectSettingsLayout
