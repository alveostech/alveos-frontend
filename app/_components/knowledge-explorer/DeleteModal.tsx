"use client"

import { Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"

export type DeleteTarget = {
  name: string
  /** What a folder contains, all levels included; omitted for an item. */
  contents?: { folders: number, items: number }
}

type DeleteModalProps = {
  open: boolean
  target: DeleteTarget | null
  onClose: () => void
  onConfirm: () => void
}

export const DeleteModal = ({
  open,
  target,
  onClose,
  onConfirm,
}: DeleteModalProps) => {
  const t = useTranslations("knowledgeExplorer.deleteModal")
  const contents = target?.contents
  const hasContents = !!contents && contents.folders + contents.items > 0

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("title", { name: target?.name ?? "" })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button variant="danger" icon={Trash2} onClick={onConfirm}>
            {t("confirm")}
          </Button>
        </>
      }
    >
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        {hasContents ? t("withContents", contents) : t("permanent")}
      </p>
    </Modal>
  )
}
