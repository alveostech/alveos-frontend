"use client"

import { useState } from "react"
import { Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { Input } from "@/app/_components/input/Input"
import client from "@/sdk/client"

type DepartmentDeleteModalProps = {
  open: boolean
  onClose: () => void
  organizationId: number
  /** An archived department: only those can be deleted. */
  department: { id: number, name: string, memberCount: number, issueCounts: { total: number } } | null
  onDeleted: () => void
}

/**
 * Deletes an archived department for good, with its tickets and knowledge: says what's lost and asks for the
 * department's name before it goes. Give it a new `key` per department, so the typed name starts over.
 */
export const DepartmentDeleteModal = ({ open, onClose, organizationId, department, onDeleted }: DepartmentDeleteModalProps) => {
  const t = useTranslations("organization.departments.deleteModal")
  const [typed, setTyped] = useState("")
  const [deleting, setDeleting] = useState(false)
  // the API's reason when it refuses (e.g. the projects it leads), or a generic one
  const [error, setError] = useState<string | null>(null)
  const matches = department !== null && typed.trim() === department.name.trim()

  const confirm = () => {
    if (!department || !matches) {
      return
    }
    setDeleting(true)
    setError(null)
    void client.departments.deleteDepartment({ handler: { targetOrganizationId: organizationId }, departmentId: department.id })
      .then(({ status, data }) => {
        if (status === 200) {
          onDeleted()
          return
        }
        const message = (data as unknown as { message?: string }).message
        setError(status === 409 && message ? t("refused", { reason: message }) : t("error"))
      })
      .catch(() => setError(t("error")))
      .finally(() => setDeleting(false))
  }

  return (
    <ConfirmModal
      open={open}
      onClose={onClose}
      onConfirm={confirm}
      title={t("title", { name: department?.name ?? "" })}
      confirmLabel={t("confirm")}
      confirmIcon={Trash2}
      variant="danger"
      loading={deleting}
      confirmDisabled={!matches}
      error={error}
    >
      <p>{t("body", { tickets: department?.issueCounts.total ?? 0, members: department?.memberCount ?? 0 })}</p>
      <Input
        id="department-delete-name"
        size="sm"
        label={t("typeName", { name: department?.name ?? "" })}
        value={typed}
        autoComplete="off"
        onChange={(event) => setTyped(event.target.value)}
      />
    </ConfirmModal>
  )
}
