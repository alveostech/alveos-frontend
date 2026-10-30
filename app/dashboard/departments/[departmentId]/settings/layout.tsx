"use client"

import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import { SettingsNav, type SettingsNavItem } from "@/app/_components/settings-nav/SettingsNav"
import { useDepartment } from "../department-context"

const DepartmentSettingsLayout = ({ children }: { children: ReactNode }) => {
  const t = useTranslations("department.settings.nav")
  const { department } = useDepartment()
  const base = `/dashboard/departments/${department.id}/settings`

  const items: SettingsNavItem[] = [
    { label: t("general"), href: base },
    { label: t("knowledge"), href: `${base}/knowledge` },
    { label: t("publicPage"), href: `${base}/public-page` },
    { label: t("members"), href: `${base}/members` },
    { label: t("statuses"), href: `${base}/statuses` },
    { label: t("issueTypes"), href: `${base}/issue-types` },
    { label: t("customFields"), href: `${base}/custom-fields` },
  ]

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <SettingsNav
        label={t("label")}
        items={items}
        // The asterisk hangs on the left, so the wrapped lines align with the text.
        note={
          <span className="flex gap-1">
            <span aria-hidden>*</span>
            <span>{t("note", { department: department.name })}</span>
          </span>
        }
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export default DepartmentSettingsLayout
