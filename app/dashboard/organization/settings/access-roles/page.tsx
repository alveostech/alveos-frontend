"use client"

import { useState } from "react"
import { Save } from "lucide-react"
import { useTranslations } from "next-intl"
import { useSession } from "@/app/_providers/session-provider"
import { Button } from "@/app/_components/button/Button"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { SettingSelectRow } from "@/app/_components/setting-row/SettingSelectRow"
import { SettingSwitchRow } from "@/app/_components/setting-row/SettingSwitchRow"

const DEPARTMENT_CREATORS = ["departmentAdmins", "orgAdmins", "everyone"] as const
const PROJECT_CREATORS = ["departmentAdmins", "orgAdmins", "everyone"] as const
const DEFAULT_ROLES = ["lead", "member", "viewer"] as const
const DEPARTMENT_CHANGES = ["keepNotify", "remove"] as const
const DEACTIVATIONS = ["reassign", "unassigned"] as const
const NO_DEPARTMENT = ["sharedOnly", "nothing"] as const
const SHARE_SCOPES = ["anyone", "departmentAdmins", "nobody"] as const

/**
 * Organization-wide access rules.
 * UI only for now: the API has none of these rules, so nothing here is saved — Save stays
 * disabled until it can.
 */
const OrganizationAccessRolesPage = () => {
  const t = useTranslations("organization.settings.access")
  const { memberships, activeOrganizationId } = useSession()
  const organizationName = memberships.find(
    (membership) => membership.organizationId === activeOrganizationId,
  )?.organization.name ?? ""

  const [departmentCreator, setDepartmentCreator] = useState<(typeof DEPARTMENT_CREATORS)[number]>("orgAdmins")
  const [projectCreator, setProjectCreator] = useState<(typeof PROJECT_CREATORS)[number]>("departmentAdmins")
  const [defaultRole, setDefaultRole] = useState<(typeof DEFAULT_ROLES)[number]>("member")
  const [wholeDepartment, setWholeDepartment] = useState(true)
  const [otherAdminsSeeProject, setOtherAdminsSeeProject] = useState(false)
  const [departmentChange, setDepartmentChange] = useState<(typeof DEPARTMENT_CHANGES)[number]>("keepNotify")
  const [deactivation, setDeactivation] = useState<(typeof DEACTIVATIONS)[number]>("reassign")
  const [noDepartment, setNoDepartment] = useState<(typeof NO_DEPARTMENT)[number]>("sharedOnly")
  const [shareScope, setShareScope] = useState<(typeof SHARE_SCOPES)[number]>("anyone")
  const [guests, setGuests] = useState(false)

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("description")}</p>

      <SectionCard title={t("departments.title")} meta={t("departments.meta")}>
        <SettingSelectRow
          id="access-department-creator"
          label={t("departments.creator.label")}
          description={t("departments.creator.description")}
          value={departmentCreator}
          onChange={setDepartmentCreator}
          options={DEPARTMENT_CREATORS.map((value) => ({ value, label: t(`departments.creator.options.${value}`) }))}
        />
      </SectionCard>

      <SectionCard title={t("projects.title")} meta={t("projects.meta")}>
        <SettingSelectRow
          id="access-project-creator"
          label={t("projects.creator.label")}
          description={t("projects.creator.description")}
          value={projectCreator}
          onChange={setProjectCreator}
          options={PROJECT_CREATORS.map((value) => ({ value, label: t(`projects.creator.options.${value}`) }))}
        />
        <SettingSelectRow
          id="access-default-role"
          label={t("projects.defaultRole.label")}
          description={t("projects.defaultRole.description")}
          value={defaultRole}
          onChange={setDefaultRole}
          options={DEFAULT_ROLES.map((value) => ({ value, label: t(`projects.defaultRole.options.${value}`) }))}
        />
        <SettingSwitchRow
          id="access-whole-department"
          label={t("projects.wholeDepartment.label")}
          description={t("projects.wholeDepartment.description")}
          checked={wholeDepartment}
          onChange={setWholeDepartment}
        />
        <SettingSwitchRow
          id="access-other-admins"
          label={t("projects.otherAdmins.label")}
          description={t("projects.otherAdmins.description")}
          checked={otherAdminsSeeProject}
          onChange={setOtherAdminsSeeProject}
        />
      </SectionCard>

      <SectionCard title={t("people.title")} meta={t("people.meta")}>
        <SettingSelectRow
          id="access-department-change"
          label={t("people.departmentChange.label")}
          description={t("people.departmentChange.description")}
          value={departmentChange}
          onChange={setDepartmentChange}
          options={DEPARTMENT_CHANGES.map((value) => ({ value, label: t(`people.departmentChange.options.${value}`) }))}
        />
        <SettingSelectRow
          id="access-deactivation"
          label={t("people.deactivation.label")}
          description={t("people.deactivation.description")}
          value={deactivation}
          onChange={setDeactivation}
          options={DEACTIVATIONS.map((value) => ({ value, label: t(`people.deactivation.options.${value}`) }))}
        />
        <SettingSelectRow
          id="access-no-department"
          label={t("people.noDepartment.label")}
          description={t("people.noDepartment.description")}
          value={noDepartment}
          onChange={setNoDepartment}
          options={NO_DEPARTMENT.map((value) => ({ value, label: t(`people.noDepartment.options.${value}`) }))}
        />
      </SectionCard>

      <SectionCard title={t("sharing.title")} meta={t("sharing.meta")}>
        <SettingSelectRow
          id="access-share-scope"
          label={t("sharing.scope.label")}
          description={t("sharing.scope.description")}
          value={shareScope}
          onChange={setShareScope}
          options={SHARE_SCOPES.map((value) => ({ value, label: t(`sharing.scope.options.${value}`) }))}
        />
        <SettingSwitchRow
          id="access-guests"
          label={t("sharing.guests.label", { name: organizationName })}
          description={t("sharing.guests.description")}
          checked={guests}
          onChange={setGuests}
        />
      </SectionCard>

      <div className="flex items-center justify-end gap-3 pt-2">
        <p className="mr-auto text-sm text-zinc-500">{t("comingSoon")}</p>
        <Button icon={Save} disabled>
          {t("save")}
        </Button>
      </div>
    </div>
  )
}

export default OrganizationAccessRolesPage
