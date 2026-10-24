"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"
import { Select } from "@/app/_components/input/Select"
import type { IssueStatus } from "@/app/_lib/issues/types"

type MoveStatusModalProps = {
  open: boolean
  onClose: () => void
  issueTitle: string
  /** The issue's home department, whose statuses are offered. */
  departmentName: string
  /** The statuses to choose from, the first picked by default. */
  statuses: IssueStatus[]
  onConfirm: (statusId: number) => void
}

/**
 * Asks which status a dropped issue moves to, when the column it landed on
 * doesn't say (e.g. "Done" on a board grouped by kind): every department has
 * its own statuses. Give it a new `key` per move, so the pick starts over.
 */
export const MoveStatusModal = ({
  open,
  onClose,
  issueTitle,
  departmentName,
  statuses,
  onConfirm,
}: MoveStatusModalProps) => {
  const t = useTranslations("moveStatusModal")
  const tDialog = useTranslations("dialog")
  const [statusId, setStatusId] = useState(statuses[0]?.id)

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("title")}
      description={t("description", { issue: issueTitle, department: departmentName })}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {tDialog("cancel")}
          </Button>
          <Button size="sm" disabled={statusId === undefined} onClick={() => statusId !== undefined && onConfirm(statusId)}>
            {t("confirm")}
          </Button>
        </>
      }
    >
      <Select
        id="move-status-select"
        label={t("status")}
        value={statusId === undefined ? undefined : String(statusId)}
        onChange={(value) => setStatusId(Number(value))}
        options={statuses.map((status) => ({ value: String(status.id), label: status.name }))}
      />
    </Modal>
  )
}
