"use client"

import { useState, type FormEvent } from "react"
import { Send } from "lucide-react"
import { useTranslations } from "next-intl"
import type { DepartmentOption } from "@/app/_hooks/use-organization-departments"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Input } from "@/app/_components/input/Input"
import { RadioGroup } from "@/app/_components/input/RadioGroup"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Select } from "@/app/_components/input/Select"
import client from "@/sdk/client"
import type { OrganizationUserPublicSchema } from "@/sdk/api"

type Role = OrganizationUserPublicSchema["role"]

const ROLES: Role[] = ["MEMBER", "ADMIN"]

const FORM_ID = "add-user-form"

// Same check the browser does for type="email", enough to catch typos before the API's own check
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type InviteResult = { status: "INVITED" | "ADDED", email: string }

type AddUserModalProps = {
  open: boolean
  onClose: () => void
  organizationId: number
  /**
   * The organization's departments, loaded by the parent before the modal opens:
   * fetching them on open would render a placeholder first and resize the modal mid-animation.
   */
  departments: DepartmentOption[]
  /** After a successful invite; the modal closes itself. */
  onInvited: (result: InviteResult) => void
}

/**
 * Invites someone to the organization by email: someone new gets a link to finish their
 * account, someone who already has one is added right away (the API decides).
 */
export const AddUserModal = ({ open, onClose, organizationId, departments, onInvited }: AddUserModalProps) => {
  const t = useTranslations("addUserModal")
  const tManage = useTranslations("manageUserDrawer")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<Role>("MEMBER")
  // department id → role in it, for the checked departments
  const [departmentRoles, setDepartmentRoles] = useState<Map<number, Role>>(new Map())
  const [showErrors, setShowErrors] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<"alreadyMember" | "failed" | null>(null)

  // Reset the form on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setName("")
      setEmail("")
      setRole("MEMBER")
      setDepartmentRoles(new Map())
      setShowErrors(false)
      setSendError(null)
    }
  }

  const nameError = showErrors && !name.trim() && t("errors.nameRequired")
  const emailError = showErrors && !EMAIL_PATTERN.test(email.trim()) && t("errors.invalidEmail")

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!name.trim() || !EMAIL_PATTERN.test(email.trim())) {
      setShowErrors(true)
      return
    }
    setSending(true)
    setSendError(null)
    void client.organizations
      .inviteOrganizationUser({
        handler: { targetOrganizationId: organizationId },
        name: name.trim(),
        email: email.trim(),
        role,
        departments: [...departmentRoles].map(([departmentId, departmentRole]) => ({ departmentId, role: departmentRole })),
      })
      .then(({ status, data }) => {
        if (status !== 200) {
          setSendError(status === 409 ? "alreadyMember" : "failed")
          return
        }
        onInvited({ status: data.status, email: email.trim() })
        onClose()
      })
      .catch(() => setSendError("failed"))
      .finally(() => setSending(false))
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
          <Button variant="secondary" onClick={onClose} disabled={sending}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Send} loading={sending}>
            {t("send")}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="add-user-name"
            label={t("name")}
            required
            maxLength={255}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={nameError}
          />
          <Input
            id="add-user-email"
            type="email"
            label={t("email")}
            required
            maxLength={255}
            autoComplete="off"
            placeholder={t("emailPlaceholder")}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setSendError(null)
            }}
            error={emailError || (sendError === "alreadyMember" && t("errors.alreadyMember"))}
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

        {sendError === "failed" && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {t("errors.failed")}
          </p>
        )}
      </form>
    </Modal>
  )
}
