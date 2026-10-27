"use client"

import type { Messages } from "next-intl"
import { useTranslations } from "next-intl"
import { Table, type TableColumn } from "@/app/_components/table/Table"
import { useOrganizationSummary } from "../_summary/summary-context"

type Area = keyof Messages["organization"]["roles"]["areas"]
type Permission = keyof Messages["organization"]["roles"]["permissions"]
type Access = keyof Messages["organization"]["roles"]["access"]
type Role = "orgAdmin" | "departmentAdmin" | "member" | "guest"

type PermissionRow = { area: Area, permission: Permission, access: Record<Role, Access> }

// What each fixed role can do. Guests aren't in the API yet: the column shows the planned rules.
const PERMISSIONS: PermissionRow[] = [
  { area: "issues", permission: "workOnIssues", access: { orgAdmin: "all", departmentAdmin: "ownDepartment", member: "ownDepartments", guest: "sharedOnly" } },
  { area: "issues", permission: "acceptAiProposals", access: { orgAdmin: "yes", departmentAdmin: "yes", member: "yes", guest: "no" } },
  { area: "issues", permission: "shareIssues", access: { orgAdmin: "yes", departmentAdmin: "yes", member: "yes", guest: "no" } },
  { area: "issues", permission: "deleteIssues", access: { orgAdmin: "yes", departmentAdmin: "ownDepartment", member: "no", guest: "no" } },
  { area: "knowledge", permission: "writeDrafts", access: { orgAdmin: "yes", departmentAdmin: "yes", member: "yes", guest: "no" } },
  { area: "knowledge", permission: "publishArticles", access: { orgAdmin: "yes", departmentAdmin: "ownDepartment", member: "no", guest: "no" } },
  { area: "configuration", permission: "configureDepartments", access: { orgAdmin: "all", departmentAdmin: "ownDepartment", member: "no", guest: "no" } },
  { area: "configuration", permission: "addDepartmentMembers", access: { orgAdmin: "yes", departmentAdmin: "ownDepartment", member: "no", guest: "no" } },
  { area: "configuration", permission: "manageDepartments", access: { orgAdmin: "yes", departmentAdmin: "no", member: "no", guest: "no" } },
  { area: "organization", permission: "invitePeople", access: { orgAdmin: "yes", departmentAdmin: "no", member: "no", guest: "no" } },
  { area: "organization", permission: "manageSettings", access: { orgAdmin: "yes", departmentAdmin: "no", member: "no", guest: "no" } },
  { area: "organization", permission: "seeAuditLog", access: { orgAdmin: "yes", departmentAdmin: "ownDepartment", member: "no", guest: "no" } },
  { area: "organization", permission: "billing", access: { orgAdmin: "yes", departmentAdmin: "no", member: "no", guest: "no" } },
]

const ROLES: Role[] = ["orgAdmin", "departmentAdmin", "member", "guest"]

// Every value but "no" and "sharedOnly" grants the permission, at least in part.
const GRANTS: Record<Access, boolean> = { all: true, yes: true, ownDepartment: true, ownDepartments: true, sharedOnly: false, no: false }

/** The fixed roles and what each can do, read only: custom roles are not in the MVP. */
const OrganizationRolesPage = () => {
  const t = useTranslations("organization.roles")
  const { summary } = useOrganizationSummary()

  // active members only, as in the summary: users − admins − blocked
  const counts: Record<Role, string | undefined> = {
    orgAdmin: summary ? t("people", { count: summary.admins }) : undefined,
    departmentAdmin: t("perDepartment"),
    member: summary ? t("people", { count: summary.users - summary.admins - summary.blocked }) : undefined,
    guest: t("notAvailable"),
  }

  const columns: TableColumn<PermissionRow>[] = [
    {
      key: "permission",
      header: t("columns.permission"),
      accessor: (row) => <span className="text-zinc-800 dark:text-zinc-200">{t(`permissions.${row.permission}`)}</span>,
    },
    ...ROLES.map((role): TableColumn<PermissionRow> => ({
      key: role,
      header: t(`columns.${role}`),
      caption: counts[role],
      accessor: (row) => {
        const access = row.access[role]
        return (
          <span className={GRANTS[access] ? "text-green-700 dark:text-green-400" : "text-zinc-500 dark:text-zinc-500"}>
            {t(`access.${access}`)}
          </span>
        )
      },
    })),
  ]

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("description")}</p>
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
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("footnote")}</p>
    </div>
  )
}

export default OrganizationRolesPage
