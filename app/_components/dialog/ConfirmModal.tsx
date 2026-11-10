"use client"

import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/app/_components/button/Button"
import { Modal } from "./Modal"

type ConfirmModalProps = {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: ReactNode
  /** What confirming does, e.g. what's lost and what stays. */
  children?: ReactNode
  confirmLabel?: string
  confirmIcon?: LucideIcon
  /** `danger` for destructive actions (red confirm button). */
  variant?: "primary" | "danger"
  /** The confirmed action is in flight: disables both buttons. */
  loading?: boolean
  /** Shown above the footer when the confirmed action failed. */
  error?: ReactNode
  /** Keeps the confirm button off, e.g. until the name of what's deleted is typed. */
  confirmDisabled?: boolean
}

/** A small Modal asking to confirm one action — block, remove, delete… */
export const ConfirmModal = ({
  open,
  onClose,
  onConfirm,
  title,
  children,
  confirmLabel,
  confirmIcon,
  variant = "primary",
  loading = false,
  error,
  confirmDisabled = false,
}: ConfirmModalProps) => {
  const t = useTranslations("dialog")

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {t("cancel")}
          </Button>
          <Button variant={variant} icon={confirmIcon} onClick={onConfirm} loading={loading} disabled={confirmDisabled}>
            {confirmLabel ?? t("confirm")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 text-sm text-zinc-600 dark:text-zinc-400">
        {children}
        {error && <p className="text-red-600 dark:text-red-400">{error}</p>}
      </div>
    </Modal>
  )
}
