"use client"

import { useState, type FormEvent } from "react"
import { Send } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import type { DepartmentOption } from "@/app/_hooks/use-organization-departments"
import { useSession } from "@/app/_providers/session-provider"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { EMAIL_PATTERN, EmailListInput } from "@/app/_components/input/EmailListInput"
import { RadioGroup } from "@/app/_components/input/RadioGroup"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Select } from "@/app/_components/input/Select"
import { Textarea } from "@/app/_components/input/Textarea"
import client from "@/sdk/client"
import type { OrganizationUserPublicSchema } from "@/sdk/api"

type Role = OrganizationUserPublicSchema["role"]

const ROLES: Role[] = ["MEMBER", "ADMIN"]

const FORM_ID = "add-user-form"

const domainOf = (email: string) => email.slice(email.lastIndexOf("@") + 1).toLowerCase()

export type InviteResult = { status: "INVITED" | "ADDED", email: string }

type InviteOutcome = { email: string, result: InviteResult } | { email: string, error: "alreadyMember" | "failed" }

type AddUserModalProps = {
  open: boolean
  onClose: () => void
  organizationId: number
  /**
   * The organization's departments, loaded by the parent before the modal opens:
   * fetching them on open would render a placeholder first and resize the modal mid-animation.
   */
  departments: DepartmentOption[]
  /** After at least one invite went through; the modal closes itself when they all did. */
  onInvited: (results: InviteResult[]) => void
}

/**
 * Invites people to the organization by email, all with the same roles: someone new gets a
 * link to finish their account, someone who already has one is added right away (the API decides).
 */
export const AddUserModal = ({ open, onClose, organizationId, departments, onInvited }: AddUserModalProps) => {
  const t = useTranslations("addUserModal")
  const tManage = useTranslations("manageUserDrawer")
  const format = useFormatter()
  const { user } = useSession()
  const [emails, setEmails] = useState<string[]>([])
  const [role, setRole] = useState<Role>("MEMBER")
  // department id → role in it, for the checked departments
  const [departmentRoles, setDepartmentRoles] = useState<Map<number, Role>>(new Map())
  // UI only: the invite API has no message yet, so it isn't sent
  const [message, setMessage] = useState("")
  const [showErrors, setShowErrors] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendErrors, setSendErrors] = useState<{ alreadyMember: string[], failed: string[] } | null>(null)

  // Reset the form on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setEmails([])
      setRole("MEMBER")
      setDepartmentRoles(new Map())
      setMessage("")
      setShowErrors(false)
      setSendErrors(null)
    }
  }

  // The organisation has no domain of its own yet: the inviter's email domain stands in.
  const organizationDomain = user ? domainOf(user.email) : null
  const isOutside = (email: string) => organizationDomain !== null && domainOf(email) !== organizationDomain
  const outsideEmails = emails.filter((email) => EMAIL_PATTERN.test(email) && isOutside(email))
  const hasInvalid = emails.some((email) => !EMAIL_PATTERN.test(email))

  const emailsError = showErrors && (emails.length === 0 ? t("errors.emailRequired") : hasInvalid && t("errors.invalidEmails"))
  const outsideWarning = outsideEmails.length > 0 && organizationDomain && (
    <span className="text-orange-700 dark:text-orange-400">
      {t("outsideDomain", { count: outsideEmails.length, email: outsideEmails[0], domain: organizationDomain })}
    </span>
  )

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (emails.length === 0 || hasInvalid) {
      setShowErrors(true)
      return
    }
    setSending(true)
    setSendErrors(null)
    const departmentsBody = [...departmentRoles].map(([departmentId, departmentRole]) => ({ departmentId, role: departmentRole }))
    void Promise.all(
      emails.map((email) =>
        client.organizations
          .inviteOrganizationUser({
            handler: { targetOrganizationId: organizationId },
            // one field for many addresses, so no names: the part before the @ stands in until they set theirs
            name: email.slice(0, email.indexOf("@")).slice(0, 255),
            email,
            role,
            departments: departmentsBody,
          })
          .then(({ status, data }): InviteOutcome =>
            status === 200
              ? { email, result: { status: data.status, email } }
              : { email, error: status === 409 ? "alreadyMember" : "failed" })
          .catch((): InviteOutcome => ({ email, error: "failed" })),
      ),
    )
      .then((outcomes) => {
        const results = outcomes.flatMap((outcome) => ("result" in outcome ? [outcome.result] : []))
        const alreadyMember = outcomes.flatMap((outcome) => ("error" in outcome && outcome.error === "alreadyMember" ? [outcome.email] : []))
        const failed = outcomes.flatMap((outcome) => ("error" in outcome && outcome.error === "failed" ? [outcome.email] : []))
        if (results.length > 0) {
          onInvited(results)
        }
        if (alreadyMember.length === 0 && failed.length === 0) {
          onClose()
          return
        }
        // keep only the addresses that didn't go through, so the admin can fix them and resend
        setEmails([...alreadyMember, ...failed])
        setSendErrors({ alreadyMember, failed })
      })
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
          <p className="mr-auto self-center text-xs text-zinc-500 dark:text-zinc-400">{t("expiry")}</p>
          <Button variant="secondary" onClick={onClose} disabled={sending}>
            {t("cancel")}
          </Button>
          <Button type="submit" form={FORM_ID} icon={Send} loading={sending}>
            {t("send", { count: emails.length })}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
        <EmailListInput
          id="add-user-emails"
          label={t("emails")}
          required
          values={emails}
          onChange={(values) => {
            setEmails(values)
            setSendErrors(null)
          }}
          isWarning={isOutside}
          placeholder={t("emailsPlaceholder")}
          error={emailsError}
          caption={outsideWarning}
        />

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

        <fieldset className="flex flex-col">
          <legend className="mb-1 text-sm font-medium text-black dark:text-zinc-50">{t("departments")}</legend>
          {departments.length === 0 && (
            <p className="text-sm text-zinc-500">{t("noDepartments")}</p>
          )}
          {departments.length > 0 && (
            <ul className="flex flex-col">
              {departments.map((department) => {
                const departmentRole = departmentRoles.get(department.id)
                return (
                  <li
                    key={department.id}
                    className="flex min-h-12 items-center justify-between gap-3 border-b border-black/8 py-2 last:border-0 dark:border-white/[.145]"
                  >
                    <Checkbox
                      id={`add-user-department-${department.id}`}
                      label={department.name}
                      checked={departmentRole !== undefined}
                      onChange={(event) => toggleDepartment(department.id, event.target.checked)}
                    />
                    <div className="w-32">
                      <label htmlFor={`add-user-department-role-${department.id}`} className="sr-only">
                        {t("roleIn", { name: department.name })}
                      </label>
                      <Select
                        id={`add-user-department-role-${department.id}`}
                        size="sm"
                        options={departmentRoleOptions}
                        value={departmentRole ?? "MEMBER"}
                        disabled={departmentRole === undefined}
                        onChange={(value) => setDepartmentRole(department.id, value as Role)}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </fieldset>

        <Textarea
          id="add-user-message"
          label={<>{t("message")} <span className="font-normal text-zinc-500 dark:text-zinc-400">{t("optional")}</span></>}
          rows={2}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />

        {sendErrors && (
          <div role="alert" className="flex flex-col gap-1 text-sm text-red-600 dark:text-red-400">
            {sendErrors.alreadyMember.length > 0 && (
              <p>{t("errors.alreadyMember", { emails: format.list(sendErrors.alreadyMember) })}</p>
            )}
            {sendErrors.failed.length > 0 && (
              <p>{t("errors.failed", { emails: format.list(sendErrors.failed) })}</p>
            )}
          </div>
        )}
      </form>
    </Modal>
  )
}
