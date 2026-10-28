"use client"

import type { ReactNode } from "react"
import { useTranslations } from "next-intl"
import { SettingsNav, type SettingsNavItem } from "@/app/_components/settings-nav/SettingsNav"
import { useDepartmentIssueTypes } from "@/app/_lib/issues/use-department-issue-types"
import { useDepartmentStatuses } from "@/app/_lib/issues/use-department-statuses"
import { useDepartment } from "../department-context"

const DepartmentSettingsLayout = ({ children }: { children: ReactNode }) => {
  const t = useTranslations("department.settings.nav")
  const { department, memberCount } = useDepartment()
  const { statuses, loading: loadingStatuses } = useDepartmentStatuses(department.id)
  const { issueTypes, loading: loadingTypes, fields } = useDepartmentIssueTypes(department.id)
  const base = `/dashboard/departments/${department.id}/settings`

  const items: SettingsNavItem[] = [
    { label: t("general"), href: base },
    { label: t("members"), href: `${base}/members`, count: memberCount ?? undefined },
    { label: t("statuses"), href: `${base}/statuses`, count: loadingStatuses ? undefined : statuses.length },
    { label: t("issueTypes"), href: `${base}/issue-types`, count: loadingTypes ? undefined : issueTypes.filter((issueType) => !issueType.archived).length },
    { label: t("customFields"), href: `${base}/custom-fields`, count: fields.filter((field) => field.archivedAt === null).length },
  ]

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <SettingsNav label={t("label")} items={items} note={t("note", { department: department.name })} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export default DepartmentSettingsLayout
