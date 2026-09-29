"use client"

import { useState } from "react"
import { Send } from "lucide-react"
import { useTranslations } from "next-intl"
import type { DepartmentOption } from "@/app/_hooks/use-organization-departments"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { RadioGroup } from "@/app/_components/input/RadioGroup"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Select } from "@/app/_components/input/Select"
import type { OrganizationUserPublicSchema } from "@/sdk/api"

type Role = OrganizationUserPublicSchema["role"]

const ROLES: Role[] = ["MEMBER", "ADMIN"]

type AddUserModalProps = {
  open: boolean
  onClose: () => void
  /**
   * The organization's departments, loaded by the parent before the modal opens:
   * fetching them on open would render a placeholder first and resize the modal mid-animation.
   */
  departments: DepartmentOption[]
}

/**
 * Invites a new user to the organization by email.
 * UI only for now: sending invites needs email delivery, which the API doesn't have yet —
 * the submit button stays disabled until then (validation and the request come with it).
 */
export const AddUserModal = ({ open, onClose, departments }: AddUserModalProps) => {
  const t = useTranslations("addUserModal")
  const tManage = useTranslations("manageUserDrawer")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<Role>("MEMBER")
  // department id → role in it, for the checked departments
  const [departmentRoles, setDepartmentRoles] = useState<Map<number, Role>>(new Map())

  // Reset the form on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName("")
      setEmail("")
      setRole("MEMBER")
      setDepartmentRoles(new Map())
    }
  }

  const toggleDepartment = (departmentId: number, checked: boolean) =>
    setDepartmentRoles((current) => {
      const next = new Map(current)
      if (checked) {
        next.set(departmentId, "MEMBER")
      } else {
        next.delete(departmentId)
      }
      return next
    })

  const setDepartmentRole = (departmentId: number, nextRole: Role) =>
    setDepartmentRoles((current) => new Map(current).set(departmentId, nextRole))

  const departmentRoleOptions = ROLES.map((value) => ({ value, label: tManage(`departmentRoles.${value}`) }))

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("title")}
      description={t("description")}
      footer={
        <>
          <p className="mr-auto self-center text-sm text-zinc-500">{t("comingSoon")}</p>
          <Button variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button icon={Send} disabled>
            {t("send")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="add-user-name"
            label={t("name")}
            required
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Input
            id="add-user-email"
            type="email"
            label={t("email")}
            required
            autoComplete="off"
            placeholder={t("emailPlaceholder")}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>

        <RadioGroup
          name="add-user-role"
          label={t("organizationRole")}
          value={role}
          onChange={(value) => setRole(value as Role)}
          items={ROLES.map((value) => ({
            value,
            label: t(`roles.${value}.label`),
            caption: t(`roles.${value}.caption`),
          }))}
        />

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-black dark:text-zinc-50">{t("departments")}</legend>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">{t("departmentsHint")}</p>
          {departments.length === 0 && (
            <p className="text-sm text-zinc-500">{t("noDepartments")}</p>
          )}
          {departments.length > 0 && (
            <ul className="flex flex-col rounded-lg border border-black/8 dark:border-white/[.145]">
              {departments.map((department) => {
                const departmentRole = departmentRoles.get(department.id)
                return (
                  <li
                    key={department.id}
                    className="flex min-h-12 items-center justify-between gap-3 border-b border-black/8 px-3 py-2 last:border-0 dark:border-white/[.145]"
                  >
                    <Checkbox
                      id={`add-user-department-${department.id}`}
                      label={department.name}
                      checked={departmentRole !== undefined}
                      onChange={(event) => toggleDepartment(department.id, event.target.checked)}
                    />
                    {departmentRole !== undefined && (
                      <div className="w-44">
                        <label htmlFor={`add-user-department-role-${department.id}`} className="sr-only">
                          {t("roleIn", { name: department.name })}
                        </label>
                        <Select
                          id={`add-user-department-role-${department.id}`}
                          size="sm"
                          options={departmentRoleOptions}
                          value={departmentRole}
                          onChange={(value) => setDepartmentRole(department.id, value as Role)}
                        />
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </fieldset>
      </div>
    </Modal>
  )
}
