"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { Pencil, Plus } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import type { DepartmentSummarySchema, OrganizationUserPublicSchema } from "@/sdk/api"
import { useSession } from "@/app/_providers/session-provider"
import { useDelayedFlag } from "@/app/_hooks/use-delayed-flag"
import { AvatarStack } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { rowColor } from "@/app/_components/issue-flow-card/IssueFlowCard"
import { PersonChip } from "@/app/_components/person-chip/PersonChip"
import { Skeleton } from "@/app/_components/skeleton/Skeleton"
import { Table, type TableColumn } from "@/app/_components/table/Table"
import { Toast, useToast } from "@/app/_components/toast/Toast"
import { useOrganizationSummary } from "../_summary/summary-context"
import { AddOrgAdminModal } from "./AddOrgAdminModal"
import { PermissionMatrix } from "./PermissionMatrix"

type User = OrganizationUserPublicSchema

// People and departments are read in one page each — enough at MVP sizes.
const PAGE_SIZE = 100
// Members shown as avatars in their card; the rest fold into "+N".
const MEMBER_AVATARS = 2

const LINK_CLASSES = "text-sm text-black underline underline-offset-2 hover:text-zinc-600 dark:text-zinc-50 dark:hover:text-zinc-300"
// A secondary `sm` Button's look, for a link.
const BUTTON_LINK_CLASSES = "inline-flex h-8 items-center gap-1.5 rounded-lg border border-black/8 bg-white px-3 text-sm font-medium text-black hover:bg-black/5 dark:border-white/[.145] dark:bg-black dark:text-zinc-50 dark:hover:bg-white/10"
const PEOPLE_HREF = "/dashboard/organization/users"

const isDepartmentAdmin = (user: User) => user.departments.some(({ role }) => role === "ADMIN")

const RoleCard = ({ title, meta, description, children }: { title: string, meta?: string, description: string, children: ReactNode }) => (
  <section data-panel className="flex min-w-0 flex-col gap-3 rounded-xl border border-black/8 bg-white p-4 dark:border-white/[.145] dark:bg-black">
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="text-base font-semibold text-black dark:text-zinc-50">{title}</h2>
      {meta && <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">{meta}</span>}
    </div>
    <p className="text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
    {children}
  </section>
)

/** Who holds each fixed role, who runs each department, and what each role can do. */
const OrganizationRolesPage = () => {
  const t = useTranslations("organization.roles")
  const format = useFormatter()
  const { activeOrganizationId } = useSession()
  const { refreshSummary } = useOrganizationSummary()
  const { toast, show: showToast, dismiss: dismissToast } = useToast()
  const [users, setUsers] = useState<User[]>([])
  const [departments, setDepartments] = useState<DepartmentSummarySchema[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [addOpen, setAddOpen] = useState(false)
  const showLoadingSkeleton = useDelayedFlag(loading, 1000)

  useEffect(() => {
    if (activeOrganizationId === null) {
      return
    }
    let cancelled = false
    const handler = { targetOrganizationId: activeOrganizationId }

    Promise.resolve()
      .then(() => {
        setLoading(true)
        setError(false)
        return Promise.all([
          client.organizations.listOrganizationUsers({ handler, nItems: PAGE_SIZE, sorter: "name" }),
          client.departments.listOrganizationDepartments({ handler, nItems: PAGE_SIZE, sorter: "name" }),
        ])
      })
      .then(([usersResponse, departmentsResponse]) => {
        if (cancelled) {
          return
        }
        if (usersResponse.status !== 200 || departmentsResponse.status !== 200) {
          setError(true)
          return
        }
        setUsers(usersResponse.data.items)
        setDepartments(departmentsResponse.data.items)
      })
      .catch(() => {
        if (!cancelled) {
          setError(true)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeOrganizationId, reloadKey])

  if (loading && users.length === 0) {
    return showLoadingSkeleton ? <Skeleton count={4} /> : null
  }
  if (error) {
    return <p className="text-sm text-red-600 dark:text-red-400">{t("loadError")}</p>
  }

  // Each active person counts once, under their highest role, so the three cards add up.
  const active = users.filter((user) => !user.blocked)
  const orgAdmins = active.filter((user) => user.role === "ADMIN")
  const departmentAdmins = active.filter((user) => user.role !== "ADMIN" && isDepartmentAdmin(user))
  const members = active.filter((user) => user.role !== "ADMIN" && !isDepartmentAdmin(user))
  const colorOf = new Map(users.map((user) => [user.id, user.avatarColor]))
  const candidates = active
    .filter((user) => user.role !== "ADMIN" && user.accountCompleted)
    .map(({ id, name, email }) => ({ id, name, email }))

  const departmentColumns: TableColumn<DepartmentSummarySchema>[] = [
    {
      key: "department",
      header: t("departmentAdmins.columns.department"),
      accessor: (department) => (
        <span className="inline-flex items-center gap-2 font-medium text-black dark:text-zinc-50">
          <span aria-hidden className={`size-2 shrink-0 rounded-full ${rowColor(departments.indexOf(department)).dot}`} />
          {department.name}
        </span>
      ),
    },
    {
      key: "admins",
      header: t("departmentAdmins.columns.admins"),
      accessor: (department) => department.admins.length > 0
        ? (
          <span className="flex flex-wrap gap-1.5">
            {department.admins.map((admin) => (
              <PersonChip key={admin.id} name={admin.name} color={colorOf.get(admin.id)} />
            ))}
          </span>
        )
        : <span className="text-zinc-500 dark:text-zinc-600">{t("departmentAdmins.noAdmins")}</span>,
    },
    {
      key: "members",
      header: t("departmentAdmins.columns.members"),
      accessor: (department) => <span className="tabular-nums">{format.number(department.memberCount)}</span>,
    },
    {
      key: "actions",
      header: "",
      accessor: (department) => (
        <span className="flex justify-end">
          <Link
            href={PEOPLE_HREF}
            aria-label={t("departmentAdmins.editNamed", { name: department.name })}
            className={BUTTON_LINK_CLASSES}
          >
            <Pencil size={16} aria-hidden />
            {t("departmentAdmins.edit")}
          </Link>
        </span>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">{t("description")}</p>

      <div className="grid gap-4 lg:grid-cols-3">
        <RoleCard
          title={t("cards.orgAdmin.title")}
          meta={t("people", { count: orgAdmins.length })}
          description={t("cards.orgAdmin.description")}
        >
          <div className="flex flex-wrap gap-1.5">
            {orgAdmins.map((user) => (
              <PersonChip key={user.id} name={user.name} color={user.avatarColor} />
            ))}
          </div>
          <div className="mt-auto">
            <Button variant="secondary" size="sm" icon={Plus} onClick={() => setAddOpen(true)}>
              {t("cards.orgAdmin.add")}
            </Button>
          </div>
        </RoleCard>

        <RoleCard
          title={t("cards.departmentAdmin.title")}
          meta={t("cards.departmentAdmin.meta", { people: departmentAdmins.length, departments: departments.length })}
          description={t("cards.departmentAdmin.description")}
        >
          <AvatarStack
            names={departmentAdmins.map(({ name }) => name)}
            colors={departmentAdmins.map(({ avatarColor }) => avatarColor)}
            size="lg"
          />
          <a href="#department-admins" className={`mt-auto w-fit ${LINK_CLASSES}`}>{t("cards.departmentAdmin.link")}</a>
        </RoleCard>

        <RoleCard
          title={t("cards.member.title")}
          meta={t("people", { count: members.length })}
          description={t("cards.member.description")}
        >
          <AvatarStack
            names={members.map(({ name }) => name)}
            colors={members.map(({ avatarColor }) => avatarColor)}
            size="lg"
            max={MEMBER_AVATARS}
          />
          <Link href={PEOPLE_HREF} className={`mt-auto w-fit ${LINK_CLASSES}`}>{t("cards.member.link")}</Link>
        </RoleCard>
      </div>

      <section id="department-admins" aria-labelledby="department-admins-title" className="flex scroll-mt-4 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h2 id="department-admins-title" className="text-base font-semibold text-black dark:text-zinc-50">
            {t("departmentAdmins.title")}
          </h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">{t("departmentAdmins.note")}</span>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-2xl">
            <Table columns={departmentColumns} data={departments} rowKey={(department) => department.id} />
          </div>
        </div>
      </section>

      <PermissionMatrix />

      <Callout tone="accent">{t("footnote")}</Callout>

      {activeOrganizationId !== null && (
        <AddOrgAdminModal
          open={addOpen}
          onClose={() => setAddOpen(false)}
          organizationId={activeOrganizationId}
          candidates={candidates}
          onAdded={(name) => {
            setAddOpen(false)
            showToast(t("addOrgAdmin.success", { name }))
            setReloadKey((key) => key + 1)
            refreshSummary()
          }}
        />
      )}
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}

export default OrganizationRolesPage
