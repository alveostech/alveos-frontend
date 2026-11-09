"use client"

import { useState } from "react"
import { Ban, CircleCheck, Mail, Phone, UserMinus, X } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import client from "@/sdk/client"
import type { DepartmentWithAdmins } from "@/app/_hooks/use-organization-departments"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Drawer } from "@/app/_components/dialog/Drawer"
import { Select } from "@/app/_components/input/Select"
import { RoleChanges } from "@/app/_components/role-changes/RoleChanges"
import { UserAccessSummary, type UserAccessItem } from "@/app/_components/user-access-summary/UserAccessSummary"
import { userProjects, useProjects } from "@/app/_lib/issues/use-projects"
import type { OrganizationUserPublicSchema } from "@/sdk/api"

type Membership = OrganizationUserPublicSchema["departments"][number]
type Role = OrganizationUserPublicSchema["role"]

const ROLES: Role[] = ["MEMBER", "ADMIN"]

type ManageUserDrawerProps = {
  open: boolean
  onClose: () => void
  /** Kept by the parent through the exit animation, like any dialog content. */
  user: OrganizationUserPublicSchema | null
  organizationId: number
  /**
   * The organization's departments, for "Add to department" — loaded by the parent before the
   * drawer opens: fetching them on open would render a placeholder first and shift the content.
   */
  departments: DepartmentWithAdmins[]
  /** The signed-in user: their org role and access can't be changed from here. */
  isSelf: boolean
  onSaved: () => void
  onBlock: (user: OrganizationUserPublicSchema) => void
  onUnblock: (user: OrganizationUserPublicSchema) => void
  onRemove: (user: OrganizationUserPublicSchema) => void
}

const membershipsKey = (memberships: Membership[]) =>
  memberships.map(({ id, role }) => `${id}:${role}`).sort().join(",")

/** Edits one organization member: org role, department memberships, access. */
export const ManageUserDrawer = ({
  open,
  onClose,
  user,
  organizationId,
  departments,
  isSelf,
  onSaved,
  onBlock,
  onUnblock,
  onRemove,
}: ManageUserDrawerProps) => {
  const t = useTranslations("manageUserDrawer")
  const tRoles = useTranslations("common.roles")
  const { projects: organizationProjects } = useProjects("organization")
  const format = useFormatter()
  const [role, setRole] = useState<Role>("MEMBER")
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)

  // Reset the form on each opening (the drawer stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open && user) {
      setRole(user.role)
      setMemberships(user.departments)
      setSaveError(false)
    }
  }

  const roleOptions = ROLES.map((value) => ({ value, label: tRoles(value) }))
  const departmentRoleOptions = ROLES.map((value) => ({ value, label: t(`departmentRoles.${value}`) }))
  const addableDepartments = departments.filter(
    ({ id }) => !memberships.some((membership) => membership.id === id),
  )

  const setMembershipRole = (departmentId: number, nextRole: Role) =>
    setMemberships((current) => current.map((membership) =>
      membership.id === departmentId ? { ...membership, role: nextRole } : membership,
    ))

  const removeMembership = (departmentId: number) =>
    setMemberships((current) => current.filter(({ id }) => id !== departmentId))

  const addMembership = (departmentId: string) => {
    const department = departments.find(({ id }) => String(id) === departmentId)
    if (department) {
      setMemberships((current) => [...current, { ...department, role: "MEMBER" }])
    }
  }

  // Follows the form, so it previews the access the saved changes would give.
  const accessItems: UserAccessItem[] = []
  if (user) {
    const bold = (chunks: React.ReactNode) => <b className="font-semibold">{chunks}</b>
    if (role === "ADMIN") {
      accessItems.push({ id: "admin", access: "granted", content: t.rich("sees.admin", { b: bold }) })
    } else {
      for (const { id, name } of memberships) {
        const { open, total } = departments.find((department) => department.id === id)?.issueCounts ?? { open: 0, total: 0 }
        accessItems.push({
          id: `department-${id}`,
          access: "granted",
          content: t.rich("sees.department", { b: bold, name }),
          detail: t("sees.openIssues", { open, total }),
        })
      }
      const projects = userProjects(organizationProjects ?? [], user.id)
      for (const { id, name, issues } of projects.member) {
        accessItems.push({
          id: `project-${id}`,
          access: "granted",
          content: t.rich("sees.project", { b: bold, name, role: tRoles("MEMBER") }),
          detail: t("sees.issues", { count: issues }),
        })
      }
      // a department they'd join sees its issues anyway: its shares don't add anything
      for (const { department, count } of user.sharedIssues) {
        if (!memberships.some((membership) => membership.id === department.id)) {
          accessItems.push({
            id: `shared-${department.id}`,
            access: "granted",
            content: t.rich("sees.shared", { b: bold, count, department: department.name }),
          })
        }
      }
      if (projects.other.length > 0) {
        accessItems.push({
          id: "no-access",
          access: "denied",
          content: t.rich("sees.notMember", { b: bold, names: format.list(projects.other.map(({ name }) => name)) }),
        })
      }
    }
  }

  const save = async() => {
    if (!user) {
      return
    }
    const handler = { targetOrganizationId: organizationId }
    const roleChanged = role !== user.role
    const departmentsChanged = membershipsKey(memberships) !== membershipsKey(user.departments)
    if (!roleChanged && !departmentsChanged) {
      onClose()
      return
    }

    setSaving(true)
    setSaveError(false)
    try {
      if (roleChanged) {
        const { status } = await client.organizations.updateOrganizationUser({ handler, userId: user.id, role })
        if (status !== 200) {
          setSaveError(true)
          return
        }
      }
      if (departmentsChanged) {
        const { status } = await client.organizations.setOrganizationUserDepartments({
          handler,
          userId: user.id,
          departments: memberships.map(({ id, role: departmentRole }) => ({ departmentId: id, role: departmentRole })),
        })
        if (status !== 200) {
          setSaveError(true)
          return
        }
      }
      onSaved()
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={user && (
        <span className="flex items-center gap-3">
          <Avatar name={user.name} color={user.avatarColor} size="xl" decorative />
          <span className="flex min-w-0 flex-col">
            <span>{user.name}</span>
            <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
              {t("summary", {
                hasDepartments: memberships.length > 0 ? "yes" : "no",
                departments: format.list(memberships.map(({ name }) => name)),
                role: tRoles(role),
                date: format.dateTime(new Date(user.creationTimestamp), { month: "short", year: "numeric" }),
              })}
            </span>
          </span>
        </span>
      )}
      footer={
        <>
          {saveError && (
            <p className="mr-auto text-sm text-red-600 dark:text-red-400">{t("saveError")}</p>
          )}
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button onClick={() => void save()} loading={saving}>
            {t("save")}
          </Button>
        </>
      }
    >
      {user && (
        <div className="flex flex-col gap-8">
          <ul className="flex flex-col gap-2 text-sm">
            <li className="flex items-center gap-2.5">
              <Mail size={16} aria-hidden="true" className="shrink-0 text-zinc-500 dark:text-zinc-500" />
              <span className="sr-only">{t("contact.email")}</span>
              <a href={`mailto:${user.email}`} className="truncate text-black hover:underline dark:text-zinc-50">
                {user.email}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone size={16} aria-hidden="true" className="shrink-0 text-zinc-500 dark:text-zinc-500" />
              <span className="sr-only">{t("contact.phone")}</span>
              {/* the API doesn't return a mobile number yet */}
              <span className="text-zinc-500 dark:text-zinc-400">{t("contact.phoneMissing")}</span>
            </li>
          </ul>

          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-black dark:text-zinc-50">{t("organizationRole")}</h3>
            <Select
              id="manage-user-role"
              options={roleOptions}
              value={role}
              onChange={(value) => setRole(value as Role)}
              disabled={isSelf}
              caption={isSelf ? t("selfRoleHint") : undefined}
            />
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-black dark:text-zinc-50">{t("departments")}</h3>
            {role === "ADMIN" && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("adminSeesAll")}</p>
            )}
            {memberships.length === 0
              ? <p className="text-sm text-zinc-500">{t("noDepartments")}</p>
              : (
                <ul className="flex flex-col rounded-lg border border-black/8 dark:border-white/[.145]">
                  {memberships.map((membership) => {
                    const selectId = `manage-user-department-${membership.id}`
                    return (
                      <li
                        key={membership.id}
                        className="flex items-center gap-3 border-b border-black/8 px-3 py-2 last:border-0 dark:border-white/[.145]"
                      >
                        <label htmlFor={selectId} className="flex-1 text-sm font-medium text-black dark:text-zinc-50">
                          {membership.name}
                        </label>
                        <div className="w-44">
                          <Select
                            id={selectId}
                            size="sm"
                            options={departmentRoleOptions}
                            value={membership.role}
                            onChange={(value) => setMembershipRole(membership.id, value as Role)}
                          />
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          square
                          icon={X}
                          aria-label={t("removeDepartment", { name: membership.name })}
                          onClick={() => removeMembership(membership.id)}
                        />
                      </li>
                    )
                  })}
                </ul>
              )}
            {addableDepartments.length > 0 && (
              <Select
                id="manage-user-add-department"
                options={addableDepartments.map(({ id, name }) => ({ value: String(id), label: name }))}
                onChange={addMembership}
                placeholder={t("addDepartment")}
              />
            )}
          </section>

          <RoleChanges
            savedRole={user.role}
            role={role}
            savedMemberships={user.departments}
            memberships={memberships}
          />

          <UserAccessSummary title={t("sees.title", { name: user.name })} items={accessItems} />

          {!isSelf && (
            <section className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">{t("access")}</h3>
              <div className="flex flex-col rounded-lg border border-red-200 dark:border-red-900/60">
                <div className="flex items-center justify-between gap-4 border-b border-red-100 p-3 dark:border-red-900/40">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-black dark:text-zinc-50">
                      {user.blocked ? t("unblock.title") : t("block.title")}
                    </span>
                    <span className="text-sm text-zinc-600 dark:text-zinc-400">
                      {user.blocked ? t("unblock.description") : t("block.description")}
                    </span>
                  </div>
                  {user.blocked
                    ? <Button variant="secondary" size="sm" icon={CircleCheck} onClick={() => onUnblock(user)}>{t("unblock.action")}</Button>
                    : <Button variant="secondary" size="sm" icon={Ban} onClick={() => onBlock(user)}>{t("block.action")}</Button>}
                </div>
                <div className="flex items-center justify-between gap-4 p-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-black dark:text-zinc-50">{t("remove.title")}</span>
                    <span className="text-sm text-zinc-600 dark:text-zinc-400">{t("remove.description")}</span>
                  </div>
                  <Button variant="danger" size="sm" icon={UserMinus} onClick={() => onRemove(user)}>
                    {t("remove.action")}
                  </Button>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </Drawer>
  )
}
