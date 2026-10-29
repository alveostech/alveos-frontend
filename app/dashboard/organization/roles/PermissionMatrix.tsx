"use client"

import { useState } from "react"
import { Lock, Save } from "lucide-react"
import type { Messages } from "next-intl"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Select } from "@/app/_components/input/Select"
import { Table, type TableColumn } from "@/app/_components/table/Table"

type Area = keyof Messages["organization"]["roles"]["areas"]
type Permission = keyof Messages["organization"]["roles"]["permissions"]
type Access = keyof Messages["organization"]["roles"]["access"]
type Role = "orgAdmin" | "departmentAdmin" | "member"
// Org admins keep every permission, so nobody can lock the organization out of its own settings.
type EditableRole = Exclude<Role, "orgAdmin">

type PermissionRow = {
  area: Area
  permission: Permission
  /** The values that make sense for this permission; "ownDepartment" reads "own departments" for members. */
  options: Access[]
  /** The starting value for each role. */
  access: Record<Role, Access>
}

// What each fixed role can do.
const PERMISSIONS: PermissionRow[] = [
  { area: "issues", permission: "workOnIssues", options: ["all", "ownDepartment", "no"], access: { orgAdmin: "all", departmentAdmin: "ownDepartment", member: "ownDepartments" } },
  { area: "issues", permission: "seeProjectIssues", options: ["all", "ownDepartment", "projectsTheyAreIn", "no"], access: { orgAdmin: "all", departmentAdmin: "ownDepartment", member: "projectsTheyAreIn" } },
  { area: "issues", permission: "shareIssues", options: ["yes", "no"], access: { orgAdmin: "yes", departmentAdmin: "yes", member: "yes" } },
  { area: "issues", permission: "closeIssues", options: ["yes", "ownDepartment", "no"], access: { orgAdmin: "yes", departmentAdmin: "ownDepartment", member: "yes" } },
  { area: "issues", permission: "deleteIssues", options: ["yes", "ownDepartment", "no"], access: { orgAdmin: "yes", departmentAdmin: "ownDepartment", member: "no" } },
  { area: "issues", permission: "acceptAiProposals", options: ["yes", "no"], access: { orgAdmin: "yes", departmentAdmin: "yes", member: "yes" } },
  { area: "projects", permission: "createProjects", options: ["yesAsLeadDepartment", "no"], access: { orgAdmin: "yes", departmentAdmin: "yesAsLeadDepartment", member: "no" } },
  { area: "projects", permission: "manageProjectMembers", options: ["yes", "leadDepartment", "no"], access: { orgAdmin: "yes", departmentAdmin: "leadDepartment", member: "no" } },
  { area: "knowledge", permission: "writeDrafts", options: ["yes", "no"], access: { orgAdmin: "yes", departmentAdmin: "yes", member: "yes" } },
  { area: "knowledge", permission: "publishArticles", options: ["yes", "ownDepartment", "no"], access: { orgAdmin: "yes", departmentAdmin: "ownDepartment", member: "no" } },
  { area: "configuration", permission: "configureDepartments", options: ["all", "ownDepartment", "no"], access: { orgAdmin: "all", departmentAdmin: "ownDepartment", member: "no" } },
  { area: "configuration", permission: "sharedViews", options: ["all", "ownDepartment", "no"], access: { orgAdmin: "all", departmentAdmin: "ownDepartment", member: "no" } },
  { area: "configuration", permission: "addDepartmentMembers", options: ["yes", "ownDepartment", "no"], access: { orgAdmin: "yes", departmentAdmin: "ownDepartment", member: "no" } },
  { area: "organization", permission: "manageDepartments", options: ["yes", "no"], access: { orgAdmin: "yes", departmentAdmin: "no", member: "no" } },
  { area: "organization", permission: "invitePeople", options: ["yes", "no"], access: { orgAdmin: "yes", departmentAdmin: "no", member: "no" } },
]

const ROLES: Role[] = ["orgAdmin", "departmentAdmin", "member"]

// Full access reads green, access limited to part of the organization blue, none grey.
const ACCESS_CLASSES: Record<Access, string> = {
  all: "text-green-700 dark:text-green-400",
  yes: "text-green-700 dark:text-green-400",
  ownDepartment: "text-blue-700 dark:text-blue-400",
  ownDepartments: "text-blue-700 dark:text-blue-400",
  projectsTheyAreIn: "text-blue-700 dark:text-blue-400",
  yesAsLeadDepartment: "text-blue-700 dark:text-blue-400",
  leadDepartment: "text-blue-700 dark:text-blue-400",
  no: "text-zinc-500 dark:text-zinc-500",
}

// A member can be in several departments, so their scoped value is "own departments".
const scopedAccess = (role: Role, access: Access): Access =>
  role === "member" && access === "ownDepartment" ? "ownDepartments" : access

const initialAccess = () =>
  Object.fromEntries(
    PERMISSIONS.map((row) => [row.permission, { departmentAdmin: row.access.departmentAdmin, member: row.access.member }]),
  ) as Record<Permission, Record<EditableRole, Access>>

/**
 * What each fixed role can do. The department admin and member columns can be tuned; the org
 * admin column stays fixed.
 * UI only for now: the API has no configurable permissions, so nothing here is saved — Save stays
 * disabled until it can.
 */
export const PermissionMatrix = () => {
  const t = useTranslations("organization.roles")
  const [access, setAccess] = useState(initialAccess)

  const changeAccess = (permission: Permission, role: EditableRole, value: Access) =>
    setAccess((current) => ({ ...current, [permission]: { ...current[permission], [role]: value } }))

  const columns: TableColumn<PermissionRow>[] = [
    {
      key: "permission",
      header: t("matrix.columns.permission"),
      accessor: (row) => <span className="text-zinc-800 dark:text-zinc-200">{t(`permissions.${row.permission}`)}</span>,
    },
    ...ROLES.map((role): TableColumn<PermissionRow> => ({
      key: role,
      header: t(`matrix.columns.${role}`),
      accessor: (row) => {
        if (role === "orgAdmin") {
          return <span className={ACCESS_CLASSES[row.access.orgAdmin]}>{t(`access.${row.access.orgAdmin}`)}</span>
        }
        const id = `role-${row.permission}-${role}`
        const value = access[row.permission][role]
        return (
          <div className="max-w-56">
            <label htmlFor={id} className="sr-only">
              {t("cellLabel", { permission: t(`permissions.${row.permission}`), role: t(`matrix.columns.${role}`) })}
            </label>
            <Select
              id={id}
              size="sm"
              value={value}
              onChange={(next) => changeAccess(row.permission, role, next as Access)}
              options={row.options.map((option) => {
                const scoped = scopedAccess(role, option)
                return { value: scoped, label: <span className={ACCESS_CLASSES[scoped]}>{t(`access.${scoped}`)}</span> }
              })}
            />
          </div>
        )
      },
    })),
  ]

  return (
    <section aria-labelledby="role-permissions" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="role-permissions" className="text-base font-semibold text-black dark:text-zinc-50">{t("matrix.title")}</h2>
        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          <Lock aria-hidden className="size-3.5" />
          {t("matrix.note")}
        </span>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-3xl">
          <Table
            columns={columns}
            data={PERMISSIONS}
            rowKey={(row) => row.permission}
            rowGroup={(row) => t(`areas.${row.area}`)}
          />
        </div>
      </div>
      <div className="flex items-center justify-end gap-3">
        <p className="mr-auto text-sm text-zinc-500">{t("comingSoon")}</p>
        <Button icon={Save} disabled>
          {t("save")}
        </Button>
      </div>
    </section>
  )
}
