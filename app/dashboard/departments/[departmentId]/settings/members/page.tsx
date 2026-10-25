"use client"

import { useTranslations } from "next-intl"
import { DepartmentMembersManager } from "@/app/_components/department-members-manager/DepartmentMembersManager"
import { useDepartment } from "../../department-context"

/** Who's in the department and what they can do: add members, change roles, remove them. */
const DepartmentSettingsMembersPage = () => {
  const t = useTranslations("department.settings.members")
  const { department, refreshMemberCount } = useDepartment()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-black dark:text-zinc-50">{t("title")}</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("description", { department: department.name })}</p>
      </div>
      <div>
        <DepartmentMembersManager department={department} onMembersChanged={refreshMemberCount} showAdmins />
      </div>
    </div>
  )
}

export default DepartmentSettingsMembersPage
