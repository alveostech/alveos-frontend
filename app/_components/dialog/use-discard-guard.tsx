"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { useUnsavedChanges } from "@/app/_hooks/use-unsaved-changes"
import { ConfirmModal } from "./ConfirmModal"

/**
 * Guards a Modal or Drawer with a form in it: while `dirty`, closing it (Esc, the backdrop, the X, Cancel) asks
 * before dropping what was typed, and so does closing the tab. Pass `requestClose` wherever `onClose` went,
 * and render `discardModal` next to the dialog. Closing after a save still calls `onClose` directly.
 */
export const useDiscardGuard = (dirty: boolean, onClose: () => void) => {
  const t = useTranslations("dialog.discard")
  const [asking, setAsking] = useState(false)

  useUnsavedChanges(dirty)

  const requestClose = () => {
    if (dirty) {
      setAsking(true)
    } else {
      onClose()
    }
  }

  const discardModal = (
    <ConfirmModal
      open={asking}
      onClose={() => setAsking(false)}
      onConfirm={() => {
        setAsking(false)
        onClose()
      }}
      title={t("title")}
      confirmLabel={t("confirm")}
      variant="danger"
    >
      <p>{t("description")}</p>
    </ConfirmModal>
  )

  return { requestClose, discardModal }
}
