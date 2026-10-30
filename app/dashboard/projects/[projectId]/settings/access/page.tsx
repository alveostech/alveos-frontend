"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { CountTile } from "@/app/_components/count-tile/CountTile"
import { SectionCard } from "@/app/_components/section-card/SectionCard"
import { SettingSelectRow } from "@/app/_components/setting-row/SettingSelectRow"
import { SettingSwitchRow } from "@/app/_components/setting-row/SettingSwitchRow"
import {
  PROJECT_ISSUE_SHARERS,
  PROJECT_MEMBER_MANAGERS,
  PROJECT_ROLES,
  type ProjectAccess,
} from "@/app/_lib/issues/types"
import { useProjectAudience } from "@/app/_lib/issues/use-projects"
import { useProject } from "../../project-context"

/**
 * Who sees the project and how its members and issues are shared. Each change is saved at once,
 * and put back if the API refuses it. The people themselves are in the Members tab.
 */
const ProjectAccessSettingsPage = () => {
  const t = useTranslations("project.settings.access")
  const tProject = useTranslations("project")
  const { project, saveChanges } = useProject()
  const audience = useProjectAudience(project.id, project.members.length)
  const [saveFailed, setSaveFailed] = useState(false)
  const { access } = project
  const department = project.leadDepartment.name
  const hiddenInLead = audience?.hidden.find((entry) => entry.department.id === project.leadDepartment.id)?.hidden ?? 0

  const leadAdmins = audience?.leadAdmins.length ?? 0
  const orgAdmins = audience?.orgAdmins.length ?? 0

  const change = (next: Partial<ProjectAccess>) => {
    setSaveFailed(false)
    void saveChanges(next).then((saved) => setSaveFailed(!saved))
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("title")}</h2>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("subtitle")}</span>
      </div>

      {saveFailed && <p className="text-sm text-red-600 dark:text-red-400">{tProject("saveError")}</p>}

      <SectionCard title={t("audience.title")}>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <CountTile
            value={project.members.length}
            label={t("audience.members", { count: project.members.length, departments: project.departments.length })}
          />
          <CountTile value={leadAdmins} label={t("audience.leadAdmins", { department, count: leadAdmins })} />
          <CountTile value={orgAdmins} label={t("audience.orgAdmins", { count: orgAdmins })} />
          <CountTile value={hiddenInLead} label={t("audience.hiddenInLead", { department, count: hiddenInLead })} />
        </div>
        <SettingSelectRow
          id="project-access-manage-members"
          label={t("manageMembers.label")}
          description={t("manageMembers.description")}
          value={access.manageMembers}
          onChange={(manageMembers) => change({ manageMembers })}
          options={PROJECT_MEMBER_MANAGERS.map((value) => ({ value, label: t(`manageMembers.options.${value}`) }))}
        />
        <SettingSelectRow
          id="project-access-default-role"
          label={t("defaultRole.label")}
          description={t("defaultRole.description")}
          value={access.defaultRole}
          onChange={(defaultRole) => change({ defaultRole })}
          options={PROJECT_ROLES.map((value) => ({ value, label: t(`defaultRole.options.${value}`) }))}
        />
        <SettingSwitchRow
          id="project-access-whole-department"
          label={t("wholeDepartment.label")}
          description={t("wholeDepartment.description")}
          checked={access.wholeDepartment}
          onChange={(wholeDepartment) => change({ wholeDepartment })}
        />
      </SectionCard>

      <SectionCard title={t("sharing.title")}>
        <SettingSelectRow
          id="project-access-share-issues"
          label={t("sharing.shareIssues.label")}
          description={t("sharing.shareIssues.description")}
          value={access.shareIssues}
          onChange={(shareIssues) => change({ shareIssues })}
          options={PROJECT_ISSUE_SHARERS.map((value) => ({ value, label: t(`sharing.shareIssues.options.${value}`) }))}
        />
        <SettingSwitchRow
          id="project-access-show-project-name"
          label={t("sharing.showProjectName.label")}
          description={t(access.showProjectName ? "sharing.showProjectName.on" : "sharing.showProjectName.off")}
          checked={access.showProjectName}
          onChange={(showProjectName) => change({ showProjectName })}
        />
      </SectionCard>
    </div>
  )
}

export default ProjectAccessSettingsPage
