"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Avatar } from "@/app/_components/avatar/Avatar"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Checkbox } from "@/app/_components/input/Checkbox"
import { Select } from "@/app/_components/input/Select"
import type { OrganizationUserPublicSchema } from "@/sdk/api"

// stands for "no assignee": the work goes back to Needs triage
const TRIAGE = "triage"

// Mock fixtures until the API can list someone's open work: issue counts by department
// (in the order of the person's departments), plus procedures and sources they hold.
const MOCK_OPEN_ISSUES = [{ open: 7, pastSla: 2 }, { open: 3, pastSla: 0 }, { open: 1, pastSla: 0 }]
const MOCK_PROCEDURES = ["New technician onboarding", "Descaling check"]
const MOCK_SOURCES = ["Call with Caffè Roma, 28 Oct"]

type WorkItem = {
  id: string
  label: string
  detail?: string
  /** How many items moving it counts for. */
  count: number
  /** Issues can go back to triage; procedures and sources need an owner. */
  allowsTriage: boolean
}

type RemovePersonModalProps = {
  open: boolean
  onClose: () => void
  /** Removes the person; moving their work is UI only until the API supports it. */
  onConfirm: () => void
  /** Who is removed; kept while closing, so the content survives the exit animation. */
  person: OrganizationUserPublicSchema | null
  organizationName: string
  /** Who can take over the work, by name. */
  assignees: { id: number, name: string }[]
  loading?: boolean
  error?: boolean
}

/**
 * Asks before removing someone from the organisation, and where their open work goes:
 * the open issues of each of their departments, the procedures they own and the sources
 * waiting for their review.
 */
export const RemovePersonModal = ({
  open,
  onClose,
  onConfirm,
  person,
  organizationName,
  assignees,
  loading = false,
  error = false,
}: RemovePersonModalProps) => {
  const t = useTranslations("removePersonModal")
  // work item id → picked assignee id (or TRIAGE)
  const [targets, setTargets] = useState<Record<string, string>>({})
  const [notify, setNotify] = useState(true)

  // Reset the picks on each opening (the modal stays mounted between openings).
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setTargets({})
      setNotify(true)
    }
  }

  if (!person) {
    return null
  }

  const firstName = person.name.split(/\s+/)[0] || person.name
  const items: WorkItem[] = [
    ...person.departments.flatMap((department, index) => {
      const issues = MOCK_OPEN_ISSUES[index]
      return issues
        ? [{
            id: `department-${department.id}`,
            label: t("issues", { count: issues.open, department: department.name }),
            detail: issues.pastSla > 0 ? t("pastSla", { count: issues.pastSla }) : undefined,
            count: issues.open,
            allowsTriage: true,
          }]
        : []
    }),
    { id: "procedures", label: t("procedures", { count: MOCK_PROCEDURES.length }), detail: MOCK_PROCEDURES.join(" · "), count: MOCK_PROCEDURES.length, allowsTriage: false },
    { id: "sources", label: t("sources", { count: MOCK_SOURCES.length }), detail: MOCK_SOURCES.join(" · "), count: MOCK_SOURCES.length, allowsTriage: false },
  ]
  const total = items.reduce((sum, item) => sum + item.count, 0)
  const defaultTarget = (item: WorkItem) => (assignees[0] ? String(assignees[0].id) : item.allowsTriage ? TRIAGE : "")

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-3">
          <Avatar name={person.name} color={person.avatarColor} size="xl" decorative />
          {t("title", { name: person.name, organization: organizationName })}
        </span>
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {t("cancel")}
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading}>
            {total > 0 ? t("confirmAndMove", { count: total }) : t("confirm")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 text-sm">
        <p className="text-zinc-600 dark:text-zinc-400">{t("body", { name: firstName })}</p>

        {total > 0 && (
          <div className="flex flex-col">
            <p className="pb-1 text-sm font-medium text-black dark:text-zinc-50">{t("moveTo")}</p>
            <ul className="flex flex-col">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 border-b border-black/8 py-2.5 last:border-0 dark:border-white/[.145]"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <label htmlFor={`remove-person-${item.id}`} className="text-black dark:text-zinc-50">{item.label}</label>
                    {item.detail && <span className="text-xs text-zinc-500 dark:text-zinc-400">{item.detail}</span>}
                  </div>
                  <div className="w-52 shrink-0">
                    <Select
                      id={`remove-person-${item.id}`}
                      size="sm"
                      value={targets[item.id] ?? defaultTarget(item)}
                      onChange={(value) => setTargets((current) => ({ ...current, [item.id]: value }))}
                      options={[
                        ...assignees.map((assignee) => ({ value: String(assignee.id), label: assignee.name })),
                        ...(item.allowsTriage ? [{ value: TRIAGE, label: t("triage") }] : []),
                      ]}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {total > 0 && (
          <Checkbox
            id="remove-person-notify"
            label={t("notify")}
            checked={notify}
            onChange={(event) => setNotify(event.target.checked)}
          />
        )}

        {error && <p role="alert" className="text-red-600 dark:text-red-400">{t("error")}</p>}
      </div>
    </Modal>
  )
}
