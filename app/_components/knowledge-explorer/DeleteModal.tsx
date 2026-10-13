"use client"

import { Trash2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "@/app/_components/dialog/Modal"

export type DeleteTarget = {
  name: string
  /**
   * What a folder contains, all levels included (counted by the API):
   * `"loading"` while counting, `"unknown"` if counting failed. Omitted for an item.
   */
  contents?: { folders: number, items: number } | "loading" | "unknown"
}

type DeleteModalProps = {
  open: boolean
  target: DeleteTarget | null
  /** The deletion is in flight: disables both buttons. */
  deleting?: boolean
  /** The deletion failed. */
  error?: boolean
  onClose: () => void
  onConfirm: () => void
}

export const DeleteModal = ({
  open,
  target,
  deleting = false,
  error = false,
  onClose,
  onConfirm,
}: DeleteModalProps) => {
  const t = useTranslations("knowledgeExplorer.deleteModal")
  const contents = target?.contents

  const message =
    contents === "loading"
      ? t("checking")
      : contents === "unknown"
        ? t("withUnknownContents")
        : contents && contents.folders + contents.items > 0
          ? t("withContents", contents)
          : t("permanent")

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={t("title", { name: target?.name ?? "" })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            {t("cancel")}
          </Button>
          <Button
            variant="danger"
            icon={Trash2}
            onClick={onConfirm}
            loading={deleting}
            // don't confirm before knowing what goes with it
            disabled={contents === "loading"}
          >
            {t("confirm")}
          </Button>
        </>
      }
    >
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{message}</p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{t("error")}</p>
      )}
    </Modal>
  )
}
