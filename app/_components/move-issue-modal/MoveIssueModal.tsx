"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Callout } from "@/app/_components/callout/Callout"
import { Modal } from "@/app/_components/dialog/Modal"
import { Select } from "@/app/_components/input/Select"
import type { IssueTransferTargetSchema } from "@/sdk/api"
import client from "@/sdk/client"

type MoveIssueModalProps = {
  open: boolean
  onClose: () => void
  issueId: number
  /** It moved: the old department no longer has it. */
  onMoved: () => void
}

/**
 * Moves an issue to another department of its organization, saying first what
 * the move changes. Give it a new `key` per opening, so the form starts empty.
 */
export const MoveIssueModal = ({ open, onClose, issueId, onMoved }: MoveIssueModalProps) => {
  const t = useTranslations("moveIssueModal")
  const tDialog = useTranslations("dialog")
  const [targets, setTargets] = useState<IssueTransferTargetSchema[] | null>(null)
  const [departmentId, setDepartmentId] = useState<number | null>(null)
  const [typeId, setTypeId] = useState<number | null>(null)
  const [moving, setMoving] = useState(false)
  const [failed, setFailed] = useState(false)
  const handler = { targetIssueId: issueId }

  useEffect(() => {
    if (!open) {
      return
    }
    let cancelled = false

    void client.issues
      .listIssueTransferTargets({ handler: { targetIssueId: issueId }, issueId })
      .then(({ status, data }) => {
        if (!cancelled) {
          setTargets(status === 200 ? data : [])
          setFailed(status !== 200)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTargets([])
          setFailed(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [open, issueId])

  const department = targets?.find((target) => target.id === departmentId)

  const move = async() => {
    if (departmentId === null || typeId === null) {
      return
    }
    setMoving(true)
    setFailed(false)
    try {
      const { status } = await client.issues.transferIssue({ handler, issueId, toDepartmentId: departmentId, typeId })
      if (status === 200) {
        onMoved()
        return
      }
    } catch {
      // handled below, like a refusal
    }
    setFailed(true)
    setMoving(false)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("title")}
      description={t("description")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {tDialog("cancel")}
          </Button>
          <Button disabled={typeId === null} loading={moving} onClick={() => void move()}>
            {t("confirm")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {failed && <Callout tone="warning">{t("error")}</Callout>}
        {targets?.length === 0 && !failed && <Callout tone="accent">{t("noTargets")}</Callout>}
        <Select
          id="move-issue-department"
          label={t("department")}
          placeholder={t("chooseDepartment")}
          options={(targets ?? []).map((target) => ({ value: String(target.id), label: target.name }))}
          value={departmentId === null ? undefined : String(departmentId)}
          onChange={(value) => {
            setDepartmentId(Number(value))
            setTypeId(null)
          }}
        />
        <Select
          id="move-issue-type"
          label={t("type")}
          placeholder={t("chooseType")}
          disabled={!department}
          options={(department?.issueTypes ?? []).map((issueType) => ({ value: String(issueType.id), label: issueType.name }))}
          value={typeId === null ? undefined : String(typeId)}
          onChange={(value) => setTypeId(Number(value))}
        />
        <Callout tone="warning">
          <ul className="list-disc pl-4">
            <li>{t("effects.access")}</li>
            <li>{t("effects.fields")}</li>
            <li>{t("effects.people")}</li>
            <li>{t("effects.key")}</li>
          </ul>
        </Callout>
      </div>
    </Modal>
  )
}
