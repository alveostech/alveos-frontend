"use client"

import { useId } from "react"
import {
  DIALOG_BACKDROP_CLASSES,
  DIALOG_PANEL_CLASSES,
  DialogChrome,
  type DialogChromeProps,
} from "./DialogChrome"
import { useDialog } from "./use-dialog"

export type ModalSize = "sm" | "md" | "lg" | "xl" | "full"

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-5xl",
  // the whole viewport but a 1rem margin, e.g. a chat
  full: "max-w-none",
}

type ModalProps = DialogChromeProps & {
  open: boolean
  onClose: () => void
  size?: ModalSize
  /** Extra classes for the panel, e.g. to recolour one dialog. */
  className?: string
}

export const Modal = ({
  open,
  onClose,
  size = "md",
  className,
  ...chrome
}: ModalProps) => {
  const titleId = useId()
  const { ref, ...handlers } = useDialog(open, onClose)

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      {...handlers}
      className={`fixed inset-0 m-auto ${size === "full" ? "h-[calc(100dvh-2rem)] max-h-none" : "h-fit max-h-[85dvh]"} w-[calc(100%-2rem)] rounded-xl border ${SIZE_CLASSES[size]} ${DIALOG_PANEL_CLASSES} ${DIALOG_BACKDROP_CLASSES} scale-95 opacity-0 transition-[opacity,scale,max-width,display,overlay] transition-discrete duration-200 ease-out open:scale-100 open:opacity-100 starting:open:scale-95 starting:open:opacity-0 ${className ?? ""}`}
    >
      <DialogChrome titleId={titleId} onClose={onClose} {...chrome} />
    </dialog>
  )
}
