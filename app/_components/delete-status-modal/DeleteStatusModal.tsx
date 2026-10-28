"use client"

import { useState, type ReactNode } from "react"
import { Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Callout } from "@/app/_components/callout/Callout"
import { ConfirmModal } from "@/app/_components/dialog/ConfirmModal"
import { RadioGroup } from "@/app/_components/input/RadioGroup"
import { STATUS_KIND_COLOR_CLASSES } from "@/app/_components/issue-fields/StatusKindBadge"
import type { IssueStatus, IssueStatusKind } from "@/app/_lib/issues/types"

type DeleteStatusModalProps = {
  open: boolean
  onClose: () => void
  status: IssueStatus
  /** How many issues use the status: they move to the status picked here. */
  issueCount: number
  /** The department's other statuses, in board order. */
  otherStatuses: IssueStatus[]
  /** `moveToId` is set when the status has issues. */
  onConfirm: (moveToId?: number) => void
}

type MoveEffect = "slaResumes" | "slaPauses" | "closes" | "reopens"

// What moving issues between kinds does to them; nothing when the kind stays the same.
const moveEffect = (from: IssueStatusKind, to: IssueStatusKind): MoveEffect | null => {
  if (from === to) {
    return null
  }
  if (to === "DONE") {
    return "closes"
  }
  if (from === "DONE") {
    return "reopens"
  }
  return to === "OPEN" ? "slaResumes" : "slaPauses"
}

const bold = (chunks: ReactNode) => <b className="font-semibold">{chunks}</b>

/**
 * Confirms deleting a department's status. When issues use it, asks where they
 * move first and warns what the move does to them. Give it a new `key` per
 * status, so the pick starts over.
 */
export const DeleteStatusModal = ({
  open,
  onClose,
  status,
  issueCount,
  otherStatuses,
  onConfirm,
}: DeleteStatusModalProps) => {
  const t = useTranslations("deleteStatusModal")
  const tKind = useTranslations("statusKind")
  const inUse = issueCount > 0
  const [moveToId, setMoveToId] = useState(
    () => (otherStatuses.find((other) => other.kind === status.kind) ?? otherStatuses[0])?.id,
  )

  const target = otherStatuses.find((other) => other.id === moveToId)
  const effect = target ? moveEffect(status.kind, target.kind) : null
  // Points out the closing alternative, unless the pick already closes them.
  const doneStatus = otherStatuses.find((other) => other.kind === "DONE")
  const showCloseHint = target !== undefined && target.kind !== "DONE" && status.kind !== "DONE" && doneStatus

  return (
    <ConfirmModal
      open={open}
      onClose={onClose}
      onConfirm={() => onConfirm(inUse ? moveToId : undefined)}
      title={t("title", { name: status.name })}
      confirmLabel={inUse ? t("confirmMove", { count: issueCount }) : t("confirmDelete")}
      confirmIcon={Trash2}
      variant="danger"
    >
      {inUse ? (
        <div className="flex flex-col gap-4">
          <p>{t.rich("inUse", { count: issueCount, b: bold })}</p>
          <RadioGroup
            name="delete-status-move-to"
            label={t("moveTo", { count: issueCount })}
            value={moveToId === undefined ? undefined : String(moveToId)}
            onChange={(value) => setMoveToId(Number(value))}
            items={otherStatuses.map((other) => ({
              value: String(other.id),
              label: (
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${STATUS_KIND_COLOR_CLASSES[other.kind]}`} />
                  {other.name}
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">{tKind(other.kind)}</span>
                </span>
              ),
            }))}
          />
          {target && effect && (
            <Callout tone="warning">
              {t.rich(effect, { count: issueCount, from: tKind(status.kind), to: tKind(target.kind), b: bold })}
              {showCloseHint && <> {t("closeHint", { count: issueCount, status: doneStatus.name })}</>}
            </Callout>
          )}
          <p className="text-xs text-zinc-500 dark:text-zinc-400">{t("activity")}</p>
        </div>
      ) : (
        <p>{t("empty")}</p>
      )}
    </ConfirmModal>
  )
}
