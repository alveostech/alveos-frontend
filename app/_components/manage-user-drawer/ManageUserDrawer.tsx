"use client"

import { useState } from "react"
import { Ban, CircleCheck, UserMinus, X } from "lucide-react"
import { useTranslations } from "next-intl"
import client from "@/sdk/client"
import type { DepartmentOption } from "@/app/_hooks/use-organization-departments"
import { Button } from "@/app/_components/button/Button"
import { Drawer } from "@/app/_components/dialog/Drawer"
import { Select } from "@/app/_components/input/Select"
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
  departments: DepartmentOption[]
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
      title={user?.name ?? ""}
      description={user?.email}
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
