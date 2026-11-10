"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Select } from "@/app/_components/input/Select"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { SettingRow } from "@/app/_components/setting-row/SettingRow"
import { useSession } from "@/app/_providers/session-provider"
import client from "@/sdk/client"

// what an org admin picks from; "never" (null) is the default: nothing archived goes by itself
const RETENTION_CHOICES = ["never", "30", "90", "180", "365"] as const
type Setting = "archivedProjectsRetentionDays" | "archivedDepartmentsRetentionDays"

const toChoice = (days: number | null | undefined) => (days ? String(days) : "never")

/**
 * The organization's archive: after how many days archived projects, and archived departments, are deleted
 * by themselves — never by default. Each choice is saved as soon as it's picked; only org admins see the page.
 */
export const ArchiveRetentionSettings = () => {
  const t = useTranslations("organization.settings.archive")
  const { memberships, activeOrganizationId, refresh } = useSession()
  const organization = memberships.find((membership) => membership.organizationId === activeOrganizationId)?.organization
  const [saving, setSaving] = useState<Setting | null>(null)
  const [failed, setFailed] = useState(false)

  const save = (setting: Setting, choice: string) => {
    if (activeOrganizationId === null) {
      return
    }
    setSaving(setting)
    setFailed(false)
    void client.organizations.updateOrganizationSettings({
      handler: { targetOrganizationId: activeOrganizationId },
      [setting]: choice === "never" ? null : Number(choice),
    })
      .then(({ status }) => {
        if (status === 200) {
          // the organization comes with the session: what the other pages read the setting from
          refresh()
        } else {
          setFailed(true)
        }
      })
      .catch(() => setFailed(true))
      .finally(() => setSaving(null))
  }

  const options = RETENTION_CHOICES.map((choice) => ({ value: choice, label: choice === "never" ? t("never") : t("days", { days: Number(choice) }) }))

  return (
    <SectionCard title={t("title")}>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("description")}</p>
      <div>
        <SettingRow htmlFor="organization-archived-projects-retention" label={t("projects.label")} description={t("projects.description")}>
          <Select
            id="organization-archived-projects-retention"
            size="sm"
            options={options}
            value={toChoice(organization?.archivedProjectsRetentionDays)}
            disabled={saving !== null}
            onChange={(choice) => save("archivedProjectsRetentionDays", choice)}
          />
        </SettingRow>
        <SettingRow htmlFor="organization-archived-departments-retention" label={t("departments.label")} description={t("departments.description")}>
          <Select
            id="organization-archived-departments-retention"
            size="sm"
            options={options}
            value={toChoice(organization?.archivedDepartmentsRetentionDays)}
            disabled={saving !== null}
            onChange={(choice) => save("archivedDepartmentsRetentionDays", choice)}
          />
        </SettingRow>
      </div>
      {failed && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{t("error")}</p>}
    </SectionCard>
  )
}
